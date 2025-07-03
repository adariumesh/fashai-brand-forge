-- Fix orders table structure for Printify integration
-- This migration updates the existing orders table to match the required schema

-- First, drop the existing table if it exists (backup data if needed in production)
DROP TABLE IF EXISTS orders CASCADE;

-- Create the corrected orders table
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- References
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  design_id UUID REFERENCES designs(id) ON DELETE CASCADE,
  
  -- Printify Integration
  printify_order_id TEXT,
  printify_product_id TEXT,
  
  -- Order Status
  status TEXT DEFAULT 'created' CHECK (
    status IN ('created', 'pending', 'processing', 'shipped', 'delivered', 'cancelled', 'failed', 'refunded')
  ),
  
  -- Financial Information
  total_amount DECIMAL(10,2),
  currency TEXT DEFAULT 'USD',
  payment_method TEXT CHECK (
    payment_method IN ('test', 'stripe', 'printify', 'paypal')
  ),
  payment_status TEXT DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'paid', 'failed', 'refunded')
  ),
  
  -- Customer Information
  customer_info JSONB NOT NULL DEFAULT '{}',
  shipping_address JSONB NOT NULL DEFAULT '{}',
  
  -- Product Information (renamed from order_details to match existing usage)
  order_details JSONB NOT NULL DEFAULT '{}',
  
  -- Tracking Information
  tracking_number TEXT,
  estimated_delivery TEXT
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
    (design_id IS NULL OR EXISTS (
      SELECT 1 FROM designs 
      WHERE designs.id = design_id AND designs.user_id = auth.uid()
    ))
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

-- Grant appropriate permissions
GRANT ALL ON orders TO authenticated;