-- Add asset approval workflow columns to designs table
-- This migration enables the new Design -> Review -> Catalog -> Placement flow

-- Add new columns for asset approval workflow
ALTER TABLE designs 
ADD COLUMN IF NOT EXISTS asset_status TEXT DEFAULT 'draft' CHECK (
  asset_status IN ('draft', 'pending_review', 'approved', 'rejected')
),
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS review_notes TEXT;

-- Create index for asset_status for performance
CREATE INDEX IF NOT EXISTS idx_designs_asset_status ON designs(asset_status);
CREATE INDEX IF NOT EXISTS idx_designs_approved_at ON designs(approved_at);

-- Update existing designs to be 'approved' if they have mockups (completed flow)
UPDATE designs 
SET asset_status = 'approved', approved_at = NOW() 
WHERE status = 'completed' AND asset_status = 'draft';

-- Create view for approved designs ready for catalog/placement
CREATE OR REPLACE VIEW approved_designs AS
SELECT 
  d.*,
  u.email as user_email
FROM designs d
JOIN auth.users u ON d.user_id = u.id
WHERE d.asset_status = 'approved';

-- Grant access to approved designs view
GRANT SELECT ON approved_designs TO authenticated;

-- Add RLS policy for asset approval workflow
CREATE POLICY "Users can approve their own designs" ON designs
  FOR UPDATE USING (
    auth.uid() = user_id AND 
    asset_status IN ('draft', 'pending_review')
  ) WITH CHECK (
    auth.uid() = user_id
  );