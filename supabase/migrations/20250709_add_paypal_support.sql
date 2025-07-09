-- Add PayPal support to orders table
-- This migration adds PayPal-specific columns to support payment processing

-- Add PayPal columns to orders table
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS paypal_order_id TEXT,
ADD COLUMN IF NOT EXISTS paypal_payment_id TEXT,
ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending' CHECK (
  payment_status IN ('pending', 'paid', 'failed', 'refunded', 'cancelled')
),
ADD COLUMN IF NOT EXISTS payment_completed_at TIMESTAMP WITH TIME ZONE;

-- Add indexes for PayPal order lookups
CREATE INDEX IF NOT EXISTS idx_orders_paypal_order_id ON orders(paypal_order_id);
CREATE INDEX IF NOT EXISTS idx_orders_paypal_payment_id ON orders(paypal_payment_id);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);

-- Create creator payouts table for PayPal Mass Payments
CREATE TABLE IF NOT EXISTS creator_payouts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- References
  creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  order_id TEXT REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
  design_id UUID REFERENCES designs(id) ON DELETE CASCADE NOT NULL,
  
  -- Payout details
  amount INTEGER NOT NULL, -- in cents
  currency TEXT DEFAULT 'USD' NOT NULL,
  platform_fee INTEGER NOT NULL DEFAULT 0, -- in cents
  
  -- PayPal details
  payout_email TEXT NOT NULL,
  paypal_batch_id TEXT,
  paypal_payout_id TEXT,
  
  -- Status tracking
  status TEXT DEFAULT 'pending' NOT NULL CHECK (
    status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')
  ),
  
  -- Timestamps
  processed_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for creator payouts
CREATE INDEX IF NOT EXISTS idx_creator_payouts_creator_id ON creator_payouts(creator_id);
CREATE INDEX IF NOT EXISTS idx_creator_payouts_order_id ON creator_payouts(order_id);
CREATE INDEX IF NOT EXISTS idx_creator_payouts_status ON creator_payouts(status);
CREATE INDEX IF NOT EXISTS idx_creator_payouts_created_at ON creator_payouts(created_at);

-- Add PayPal email to profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS paypal_email TEXT;

-- Row Level Security for creator payouts
ALTER TABLE creator_payouts ENABLE ROW LEVEL SECURITY;

-- Creators can view their own payouts
CREATE POLICY "Creators can view own payouts" ON creator_payouts
  FOR SELECT USING (auth.uid() = creator_id);

-- Only system can insert payouts (handled by backend)
CREATE POLICY "System can insert payouts" ON creator_payouts
  FOR INSERT WITH CHECK (true);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_creator_payouts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER creator_payouts_updated_at
  BEFORE UPDATE ON creator_payouts
  FOR EACH ROW
  EXECUTE FUNCTION update_creator_payouts_updated_at();

-- Add payment webhook events table for debugging
CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- Webhook details
  event_type TEXT NOT NULL,
  event_id TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  
  -- Processing status
  processed BOOLEAN DEFAULT false,
  processing_error TEXT,
  
  -- Raw webhook data
  webhook_data JSONB NOT NULL
);

-- Index for webhook event lookups
CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_event_type ON payment_webhook_events(event_type);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_event_id ON payment_webhook_events(event_id);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_processed ON payment_webhook_events(processed);

-- Insert some example environment setup instructions
INSERT INTO system_settings (key, value, description) VALUES
('paypal_setup_instructions', 
'{"steps": [
  "1. Create PayPal developer account at https://developer.paypal.com",
  "2. Create new application and get Client ID and Client Secret",
  "3. Add VITE_PAYPAL_CLIENT_ID to environment variables",
  "4. Add VITE_PAYPAL_CLIENT_SECRET to environment variables",
  "5. Set VITE_PAYPAL_ENVIRONMENT to sandbox or production",
  "6. Configure webhook endpoint for payment notifications"
]}',
'PayPal integration setup instructions')
ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  updated_at = NOW();

-- Add payment analytics views
CREATE OR REPLACE VIEW payment_analytics AS
SELECT 
  COUNT(*) as total_orders,
  COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) as successful_payments,
  COUNT(CASE WHEN paypal_order_id IS NOT NULL THEN 1 END) as paypal_transactions,
  COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as total_revenue,
  COALESCE(AVG(CASE WHEN payment_status = 'paid' THEN total_amount END), 0) as avg_order_value,
  ROUND(
    COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) * 100.0 / 
    NULLIF(COUNT(*), 0), 
    2
  ) as success_rate_percent
FROM orders
WHERE created_at >= NOW() - INTERVAL '30 days';

-- Add creator earnings view
CREATE OR REPLACE VIEW creator_earnings AS
SELECT 
  creator_id,
  p.full_name as creator_name,
  p.email as creator_email,
  COUNT(*) as total_payouts,
  SUM(amount) as total_earnings_cents,
  SUM(platform_fee) as total_platform_fees_cents,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_payouts,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_payouts,
  MAX(created_at) as last_payout_date
FROM creator_payouts cp
JOIN profiles p ON cp.creator_id = p.id
GROUP BY creator_id, p.full_name, p.email;

-- Refresh materialized views function (for performance)
CREATE OR REPLACE FUNCTION refresh_payment_analytics()
RETURNS void AS $$
BEGIN
  -- This function can be called periodically to update analytics
  -- For now, the views are dynamic, but we can optimize later
  PERFORM 1;
END;
$$ LANGUAGE plpgsql;

-- Add comment for future reference
COMMENT ON TABLE creator_payouts IS 'Stores creator payout records for PayPal Mass Payments';
COMMENT ON TABLE payment_webhook_events IS 'Logs PayPal webhook events for debugging and processing';
COMMENT ON VIEW payment_analytics IS 'Provides real-time payment analytics for the last 30 days';
COMMENT ON VIEW creator_earnings IS 'Aggregates creator earnings and payout statistics';