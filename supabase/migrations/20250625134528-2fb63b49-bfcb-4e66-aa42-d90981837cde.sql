
-- Create a table for storing user designs
CREATE TABLE public.designs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  prompt TEXT NOT NULL,
  asset_url TEXT NOT NULL,
  placements TEXT[] NOT NULL DEFAULT '{}',
  mockups JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add Row Level Security (RLS) to ensure users can only see their own designs
ALTER TABLE public.designs ENABLE ROW LEVEL SECURITY;

-- Create policy that allows users to SELECT their own designs
CREATE POLICY "Users can view their own designs" 
  ON public.designs 
  FOR SELECT 
  USING (auth.uid() = user_id);

-- Create policy that allows users to INSERT their own designs
CREATE POLICY "Users can create their own designs" 
  ON public.designs 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Create policy that allows users to UPDATE their own designs
CREATE POLICY "Users can update their own designs" 
  ON public.designs 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create policy that allows users to DELETE their own designs
CREATE POLICY "Users can delete their own designs" 
  ON public.designs 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create an index for better query performance
CREATE INDEX idx_designs_user_id_created_at ON public.designs(user_id, created_at DESC);
