-- Update product categories in the database for better organization
-- This script will categorize the 242 products into proper sections

-- Phone Cases
UPDATE printify_product_cache 
SET category = 'Phone Cases'
WHERE (
  LOWER(title) LIKE '%iphone%case%' OR
  LOWER(title) LIKE '%samsung%case%' OR
  LOWER(title) LIKE '%phone%case%' OR
  LOWER(title) LIKE '%case%' AND (LOWER(title) LIKE '%iphone%' OR LOWER(title) LIKE '%samsung%')
);

-- Socks
UPDATE printify_product_cache 
SET category = 'Socks'
WHERE LOWER(title) LIKE '%sock%';

-- Men's T-Shirts
UPDATE printify_product_cache 
SET category = 'Men''s T-Shirts'
WHERE (
  (LOWER(title) LIKE '%t-shirt%' OR LOWER(title) LIKE '%tee%' OR LOWER(title) LIKE '%t shirt%') AND
  (LOWER(title) LIKE '%men%' OR LOWER(title) LIKE '%unisex%' OR LOWER(title) LIKE '%male%') AND
  LOWER(title) NOT LIKE '%long%sleeve%' AND
  LOWER(title) NOT LIKE '%tank%'
);

-- Women's T-Shirts
UPDATE printify_product_cache 
SET category = 'Women''s T-Shirts'
WHERE (
  (LOWER(title) LIKE '%t-shirt%' OR LOWER(title) LIKE '%tee%' OR LOWER(title) LIKE '%t shirt%') AND
  (LOWER(title) LIKE '%women%' OR LOWER(title) LIKE '%female%' OR LOWER(title) LIKE '%ladies%') AND
  LOWER(title) NOT LIKE '%long%sleeve%' AND
  LOWER(title) NOT LIKE '%tank%'
);

-- Generic T-Shirts (no gender specified)
UPDATE printify_product_cache 
SET category = 'T-Shirts'
WHERE (
  (LOWER(title) LIKE '%t-shirt%' OR LOWER(title) LIKE '%tee%' OR LOWER(title) LIKE '%t shirt%') AND
  LOWER(title) NOT LIKE '%men%' AND
  LOWER(title) NOT LIKE '%women%' AND
  LOWER(title) NOT LIKE '%unisex%' AND
  LOWER(title) NOT LIKE '%male%' AND
  LOWER(title) NOT LIKE '%female%' AND
  LOWER(title) NOT LIKE '%ladies%' AND
  LOWER(title) NOT LIKE '%long%sleeve%' AND
  LOWER(title) NOT LIKE '%tank%' AND
  category NOT IN ('Phone Cases', 'Socks')
);

-- Men's Long Sleeves
UPDATE printify_product_cache 
SET category = 'Men''s Long Sleeves'
WHERE (
  (LOWER(title) LIKE '%long%sleeve%' OR LOWER(title) LIKE '%long-sleeve%') AND
  (LOWER(title) LIKE '%men%' OR LOWER(title) LIKE '%unisex%' OR LOWER(title) LIKE '%male%')
);

-- Women's Long Sleeves
UPDATE printify_product_cache 
SET category = 'Women''s Long Sleeves'
WHERE (
  (LOWER(title) LIKE '%long%sleeve%' OR LOWER(title) LIKE '%long-sleeve%') AND
  (LOWER(title) LIKE '%women%' OR LOWER(title) LIKE '%female%' OR LOWER(title) LIKE '%ladies%')
);

-- Generic Long Sleeves
UPDATE printify_product_cache 
SET category = 'Long Sleeves'
WHERE (
  (LOWER(title) LIKE '%long%sleeve%' OR LOWER(title) LIKE '%long-sleeve%') AND
  LOWER(title) NOT LIKE '%men%' AND
  LOWER(title) NOT LIKE '%women%' AND
  LOWER(title) NOT LIKE '%unisex%' AND
  LOWER(title) NOT LIKE '%male%' AND
  LOWER(title) NOT LIKE '%female%' AND
  LOWER(title) NOT LIKE '%ladies%' AND
  category NOT IN ('Phone Cases', 'Socks')
);

-- Men's Hoodies
UPDATE printify_product_cache 
SET category = 'Men''s Hoodies'
WHERE (
  (LOWER(title) LIKE '%hoodie%' OR LOWER(title) LIKE '%hooded%') AND
  (LOWER(title) LIKE '%men%' OR LOWER(title) LIKE '%unisex%' OR LOWER(title) LIKE '%male%')
);

-- Women's Hoodies
UPDATE printify_product_cache 
SET category = 'Women''s Hoodies'
WHERE (
  (LOWER(title) LIKE '%hoodie%' OR LOWER(title) LIKE '%hooded%') AND
  (LOWER(title) LIKE '%women%' OR LOWER(title) LIKE '%female%' OR LOWER(title) LIKE '%ladies%')
);

-- Generic Hoodies
UPDATE printify_product_cache 
SET category = 'Hoodies'
WHERE (
  (LOWER(title) LIKE '%hoodie%' OR LOWER(title) LIKE '%hooded%') AND
  LOWER(title) NOT LIKE '%men%' AND
  LOWER(title) NOT LIKE '%women%' AND
  LOWER(title) NOT LIKE '%unisex%' AND
  LOWER(title) NOT LIKE '%male%' AND
  LOWER(title) NOT LIKE '%female%' AND
  LOWER(title) NOT LIKE '%ladies%' AND
  category NOT IN ('Phone Cases', 'Socks')
);

-- Men's Sweatshirts
UPDATE printify_product_cache 
SET category = 'Men''s Sweatshirts'
WHERE (
  (LOWER(title) LIKE '%sweatshirt%' OR LOWER(title) LIKE '%pullover%') AND
  (LOWER(title) LIKE '%men%' OR LOWER(title) LIKE '%unisex%' OR LOWER(title) LIKE '%male%') AND
  LOWER(title) NOT LIKE '%hoodie%'
);

-- Women's Sweatshirts
UPDATE printify_product_cache 
SET category = 'Women''s Sweatshirts'
WHERE (
  (LOWER(title) LIKE '%sweatshirt%' OR LOWER(title) LIKE '%pullover%') AND
  (LOWER(title) LIKE '%women%' OR LOWER(title) LIKE '%female%' OR LOWER(title) LIKE '%ladies%') AND
  LOWER(title) NOT LIKE '%hoodie%'
);

-- Generic Sweatshirts
UPDATE printify_product_cache 
SET category = 'Sweatshirts'
WHERE (
  (LOWER(title) LIKE '%sweatshirt%' OR LOWER(title) LIKE '%pullover%') AND
  LOWER(title) NOT LIKE '%men%' AND
  LOWER(title) NOT LIKE '%women%' AND
  LOWER(title) NOT LIKE '%unisex%' AND
  LOWER(title) NOT LIKE '%male%' AND
  LOWER(title) NOT LIKE '%female%' AND
  LOWER(title) NOT LIKE '%ladies%' AND
  LOWER(title) NOT LIKE '%hoodie%' AND
  category NOT IN ('Phone Cases', 'Socks')
);

-- Men's Tank Tops
UPDATE printify_product_cache 
SET category = 'Men''s Tank Tops'
WHERE (
  LOWER(title) LIKE '%tank%' AND
  (LOWER(title) LIKE '%men%' OR LOWER(title) LIKE '%unisex%' OR LOWER(title) LIKE '%male%')
);

-- Women's Tank Tops
UPDATE printify_product_cache 
SET category = 'Women''s Tank Tops'
WHERE (
  LOWER(title) LIKE '%tank%' AND
  (LOWER(title) LIKE '%women%' OR LOWER(title) LIKE '%female%' OR LOWER(title) LIKE '%ladies%')
);

-- Generic Tank Tops
UPDATE printify_product_cache 
SET category = 'Tank Tops'
WHERE (
  LOWER(title) LIKE '%tank%' AND
  LOWER(title) NOT LIKE '%men%' AND
  LOWER(title) NOT LIKE '%women%' AND
  LOWER(title) NOT LIKE '%unisex%' AND
  LOWER(title) NOT LIKE '%male%' AND
  LOWER(title) NOT LIKE '%female%' AND
  LOWER(title) NOT LIKE '%ladies%' AND
  category NOT IN ('Phone Cases', 'Socks')
);

-- Men's Bottoms
UPDATE printify_product_cache 
SET category = 'Men''s Bottoms'
WHERE (
  (LOWER(title) LIKE '%short%' OR LOWER(title) LIKE '%sweatpant%' OR LOWER(title) LIKE '%jogger%') AND
  (LOWER(title) LIKE '%men%' OR LOWER(title) LIKE '%unisex%' OR LOWER(title) LIKE '%male%')
);

-- Women's Bottoms
UPDATE printify_product_cache 
SET category = 'Women''s Bottoms'
WHERE (
  (LOWER(title) LIKE '%short%' OR LOWER(title) LIKE '%sweatpant%' OR LOWER(title) LIKE '%jogger%') AND
  (LOWER(title) LIKE '%women%' OR LOWER(title) LIKE '%female%' OR LOWER(title) LIKE '%ladies%')
);

-- Generic Bottoms
UPDATE printify_product_cache 
SET category = 'Bottoms'
WHERE (
  (LOWER(title) LIKE '%short%' OR LOWER(title) LIKE '%sweatpant%' OR LOWER(title) LIKE '%jogger%') AND
  LOWER(title) NOT LIKE '%men%' AND
  LOWER(title) NOT LIKE '%women%' AND
  LOWER(title) NOT LIKE '%unisex%' AND
  LOWER(title) NOT LIKE '%male%' AND
  LOWER(title) NOT LIKE '%female%' AND
  LOWER(title) NOT LIKE '%ladies%' AND
  category NOT IN ('Phone Cases', 'Socks')
);

-- Catch-all: Mark remaining uncategorized items as "Others"
UPDATE printify_product_cache 
SET category = 'Others'
WHERE category NOT IN (
  'Phone Cases', 'Socks',
  'Men''s T-Shirts', 'Women''s T-Shirts', 'T-Shirts',
  'Men''s Long Sleeves', 'Women''s Long Sleeves', 'Long Sleeves',
  'Men''s Hoodies', 'Women''s Hoodies', 'Hoodies',
  'Men''s Sweatshirts', 'Women''s Sweatshirts', 'Sweatshirts',
  'Men''s Tank Tops', 'Women''s Tank Tops', 'Tank Tops',
  'Men''s Bottoms', 'Women''s Bottoms', 'Bottoms'
);

-- Show results summary
SELECT 
  category,
  COUNT(*) as product_count
FROM printify_product_cache 
GROUP BY category 
ORDER BY product_count DESC;