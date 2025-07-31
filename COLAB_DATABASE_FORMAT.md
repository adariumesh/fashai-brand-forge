# Google Colab Database Insert Format

## Database Table: `printify_product_cache`

### Target Product Categories:

**Men's & Women's Apparel:**
- T-Shirts (short sleeve)
- Long Sleeve Tees  
- Hoodies
- Sweatshirts
- Tank Tops
- Bottoms (shorts, sweatpants)

**Accessories:**
- Phone Cases
- Socks

### Required Format Example:

```sql
INSERT INTO printify_product_cache (
  printify_id,
  blueprint_id,
  title,
  brand,
  model,
  description,
  variants,
  print_areas,
  images,
  tags,
  base_price,
  cached_at,
  is_available,
  category
) VALUES (
  123,                    -- Printify product ID
  123,                    -- Blueprint ID (same as product ID)
  'Unisex Heavy Cotton Tee', -- Product title
  'Gildan',               -- Brand/provider
  '18000',                -- Model
  'Classic fit cotton t-shirt', -- Description
  '[{"id": 1, "title": "S / Black", "price": 19.99}]'::jsonb, -- Variants as JSONB
  '[{"name": "front", "x": 190, "y": 145, "width": 220, "height": 260}, {"name": "back", "x": 190, "y": 145, "width": 220, "height": 260}]'::jsonb, -- Print areas with coordinates
  '[{"src": "https://...", "alt": "Black t-shirt"}]'::jsonb, -- Images
  ARRAY['unisex', 'cotton', 'tshirt'], -- Tags as array
  19.99,                  -- Base price
  NOW(),                  -- Cache timestamp
  true,                   -- Is available
  'T-Shirts'              -- Category
);
```

### Print Area Coordinates by Product Type:

**T-Shirts/Long Sleeves/Tank Tops:**
```json
[
  {"name": "front", "x": 190, "y": 145, "width": 220, "height": 260},
  {"name": "back", "x": 190, "y": 145, "width": 220, "height": 260}
]
```

**Hoodies/Sweatshirts:**
```json
[
  {"name": "front", "x": 190, "y": 180, "width": 220, "height": 230},
  {"name": "back", "x": 190, "y": 180, "width": 220, "height": 230}
]
```

**Phone Cases:**
```json
[
  {"name": "front", "x": 150, "y": 120, "width": 200, "height": 240}
]
```

**Socks:**
```json
[
  {"name": "front", "x": 100, "y": 50, "width": 80, "height": 120}
]
```

### Key Requirements:

1. **`print_areas` MUST be JSONB array of coordinate objects**
2. **NOT string arrays like:** `["front", "back"]` ❌
3. **Focus on curated apparel + accessories** (not random products)
4. **Canvas expects these exact coordinates** - no complex nested objects

### Google Colab Script Should:
1. Get apparel categories (men's/women's t-shirts, hoodies, etc.)
2. Get phone cases and socks  
3. Extract real print area coordinates from Printify API
4. Insert using this format