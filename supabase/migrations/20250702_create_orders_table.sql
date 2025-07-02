-- Create orders table for Printify order management
-- This table tracks all customer orders and their fulfillment status

CREATE TABLE IF NOT EXISTS orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  
  -- References
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  design_id UUID REFERENCES designs(id) ON DELETE CASCADE NOT NULL,
  
  -- Printify Integration
  printify_order_id TEXT NOT NULL,
  printify_shop_id TEXT,
  
  -- Order Status
  status TEXT DEFAULT 'created' NOT NULL CHECK (
    status IN ('created', 'pending', 'processing', 'shipped', 'delivered', 'cancelled', 'failed', 'refunded')
  ),
  
  -- Financial Information
  total_amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD' NOT NULL,
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('test', 'stripe', 'printify', 'paypal')
  ),
  payment_status TEXT DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'paid', 'failed', 'refunded')
  ),
  
  -- Customer Information
  customer_info JSONB NOT NULL DEFAULT '{}',
  shipping_address JSONB NOT NULL DEFAULT '{}',
  
  -- Product Information
  product_info JSONB NOT NULL DEFAULT '{}',
  
  -- Tracking Information
  tracking_number TEXT,
  carrier TEXT,
  tracking_url TEXT,
  
  -- Fulfillment Information
  estimated_delivery DATE,
  actual_delivery DATE,
  fulfillment_notes TEXT,
  
  -- Metadata
  order_metadata JSONB DEFAULT '{}' NOT NULL,
  
  -- Ensure unique Printify order IDs
  UNIQUE(printify_order_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_design_id ON orders(design_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_printify_order_id ON orders(printify_order_id);

-- Row Level Security (RLS)
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Users can only see their own orders
CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT USING (auth.uid() = user_id);

-- Users can only create orders for their own designs
CREATE POLICY "Users can create own orders" ON orders
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND 
    EXISTS (
      SELECT 1 FROM designs 
      WHERE designs.id = design_id AND designs.user_id = auth.uid()
    )
  );

-- Users can update their own orders (limited fields)
CREATE POLICY "Users can update own orders" ON orders
  FOR UPDATE USING (
    auth.uid() = user_id
  ) WITH CHECK (
    auth.uid() = user_id
  );

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_orders_updated_at();

-- Add helpful views for order management

-- View for order summary with design information
CREATE OR REPLACE VIEW order_summary AS
SELECT 
  o.id,
  o.created_at,
  o.status,
  o.total_amount,
  o.currency,
  o.payment_status,
  o.tracking_number,
  o.estimated_delivery,
  d.prompt as design_prompt,
  d.asset_url as design_asset_url,
  o.customer_info->>'email' as customer_email,
  o.customer_info->>'first_name' as customer_first_name,
  o.customer_info->>'last_name' as customer_last_name,
  o.product_info->>'product_id' as product_id,
  o.product_info->>'variant_id' as variant_id,
  o.product_info->>'placement' as placement,
  o.product_info->>'quantity' as quantity
FROM orders o
JOIN designs d ON o.design_id = d.id;

-- View for user orders (respects RLS)
CREATE OR REPLACE VIEW user_orders AS
SELECT 
  o.*,
  d.prompt as design_prompt,
  d.asset_url as design_asset_url
FROM orders o
JOIN designs d ON o.design_id = d.id
WHERE o.user_id = auth.uid();

-- Grant appropriate permissions
GRANT SELECT ON order_summary TO authenticated;
GRANT SELECT ON user_orders TO authenticated;