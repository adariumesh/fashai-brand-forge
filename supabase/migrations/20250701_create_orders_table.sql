-- Create orders table for POD fulfillment
CREATE TABLE IF NOT EXISTS orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  design_id UUID REFERENCES designs(id) ON DELETE SET NULL,
  
  -- Printify integration fields
  printify_order_id TEXT UNIQUE,
  printify_product_id TEXT,
  
  -- Customer information
  customer_info JSONB NOT NULL,
  shipping_address JSONB NOT NULL,
  
  -- Order details
  order_details JSONB NOT NULL, -- Contains product variants, pricing, etc.
  
  -- Order status tracking
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  tracking_number TEXT,
  estimated_delivery TIMESTAMP WITH TIME ZONE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders(user_id);
CREATE INDEX IF NOT EXISTS orders_design_id_idx ON orders(design_id);
CREATE INDEX IF NOT EXISTS orders_printify_order_id_idx ON orders(printify_order_id);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders(created_at);

-- Enable Row Level Security
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own orders"
  ON orders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own orders"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own orders"
  ON orders FOR UPDATE
  USING (auth.uid() = user_id);

-- Create trigger for updated_at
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

-- Add helpful comments
COMMENT ON TABLE orders IS 'Customer orders for POD fulfillment through Printify';
COMMENT ON COLUMN orders.printify_order_id IS 'Order ID from Printify for tracking fulfillment';
COMMENT ON COLUMN orders.customer_info IS 'Customer contact information (name, email, phone)';
COMMENT ON COLUMN orders.shipping_address IS 'Shipping address for order delivery';
COMMENT ON COLUMN orders.order_details IS 'Product variants, pricing, payment method, etc.';