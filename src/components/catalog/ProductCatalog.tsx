
import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Loader2 } from 'lucide-react';

interface Product {
  id: string;
  printify_id: number;
  title: string;
  description: string;
  base_price: number;
  images: Array<{ src: string; alt: string }>;
  variants: Array<{
    id: number;
    title: string;
    price: number;
    options: { size?: string; color?: string };
  }>;
  tags: string[];
}

interface ProductCatalogProps {
  onProductSelect: (product: Product) => void;
  selectedProduct?: Product | null;
}

export const ProductCatalog = ({ onProductSelect, selectedProduct }: ProductCatalogProps) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('printify_product_cache')
        .select('*')
        .eq('is_available', true)
        .order('popularity_score', { ascending: false })
        .limit(6);

      if (error) throw error;
      
      // Transform database data to match Product interface
      const transformedProducts: Product[] = (data || []).map(item => ({
        id: item.id,
        printify_id: item.printify_id,
        title: item.title,
        description: item.description || '',
        base_price: Number(item.base_price || 19.99),
        images: Array.isArray(item.images) ? item.images as Array<{ src: string; alt: string }> : [],
        variants: Array.isArray(item.variants) ? item.variants as Array<{
          id: number;
          title: string;
          price: number;
          options: { size?: string; color?: string };
        }> : [],
        tags: Array.isArray(item.tags) ? item.tags : []
      }));
      
      setProducts(transformedProducts);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-promptheos-gold" />
        <span className="ml-2">Loading products...</span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {products.map((product) => (
        <Card 
          key={product.id}
          className={`cursor-pointer transition-all hover:shadow-lg ${
            selectedProduct?.id === product.id 
              ? 'ring-2 ring-promptheos-gold border-promptheos-gold' 
              : 'border-promptheos-gold/20'
          }`}
          onClick={() => onProductSelect(product)}
        >
          <CardContent className="p-4">
            <div className="aspect-square mb-4 bg-gray-100 rounded-lg overflow-hidden">
              <img 
                src={product.images[0]?.src || 'https://via.placeholder.com/300x300?text=Product'}
                alt={product.images[0]?.alt || product.title}
                className="w-full h-full object-cover"
              />
            </div>
            
            <h3 className="font-semibold text-promptheos-charcoal mb-2 line-clamp-2">
              {product.title}
            </h3>
            
            <p className="text-sm text-promptheos-muted-blue mb-3 line-clamp-2">
              {product.description}
            </p>
            
            <div className="flex justify-between items-center mb-3">
              <span className="text-lg font-bold text-promptheos-gold">
                From ${product.base_price}
              </span>
              <Badge variant="outline" className="text-xs">
                {product.variants.length} options
              </Badge>
            </div>

            <div className="flex flex-wrap gap-1 mb-3">
              {product.tags.slice(0, 3).map((tag, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>

            <Button 
              size="sm"
              className={`w-full ${
                selectedProduct?.id === product.id
                  ? 'gold-gradient text-promptheos-charcoal font-semibold'
                  : 'border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10'
              }`}
              variant={selectedProduct?.id === product.id ? 'default' : 'outline'}
            >
              {selectedProduct?.id === product.id ? 'Selected' : 'Select Product'}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
