import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { PrintifyAPI, PrintifyProduct } from '@/utils/printifyAPI';
import { 
  Play, 
  Package, 
  Tags, 
  ShoppingBag,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

interface TestResult {
  success: boolean;
  productCount: number;
  categories: string[];
  products: PrintifyProduct[];
  error?: string;
  timestamp: number;
}

export const PrintifyAPIDiagnostic: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const { toast } = useToast();

  const runDiagnostic = async () => {
    setTesting(true);
    setResult(null);

    try {
      toast({
        title: "Testing Printify API",
        description: "Fetching complete product catalog..."
      });

      // Get complete catalog
      const products = await PrintifyAPI.getCompleteCatalog();
      const categories = PrintifyAPI.getProductCategories(products);
      
      const testResult: TestResult = {
        success: true,
        productCount: products.length,
        categories,
        products,
        timestamp: Date.now()
      };

      setResult(testResult);

      toast({
        title: "Printify API Test Complete! 🎉",
        description: `Found ${products.length} products in ${categories.length} categories`
      });

    } catch (error) {
      const errorResult: TestResult = {
        success: false,
        productCount: 0,
        categories: [],
        products: [],
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now()
      };

      setResult(errorResult);

      toast({
        title: "Printify API Test Failed",
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  const getFilteredProducts = () => {
    if (!result?.products) return [];
    return PrintifyAPI.filterByCategory(result.products, selectedCategory);
  };

  const getProductTypeCount = (products: PrintifyProduct[]) => {
    const typeCounts: Record<string, number> = {};
    
    products.forEach(product => {
      product.tags.forEach(tag => {
        const normalizedTag = tag.toLowerCase().replace(/[^a-z0-9]/g, '');
        typeCounts[normalizedTag] = (typeCounts[normalizedTag] || 0) + 1;
      });
    });

    return Object.entries(typeCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10); // Top 10 product types
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" />
            Printify API Diagnostic
          </CardTitle>
          <p className="text-sm text-gray-600">
            Test Printify API and get the complete product catalog count
          </p>
        </CardHeader>
        
        <CardContent>
          <div className="flex gap-4">
            <Button 
              onClick={runDiagnostic} 
              disabled={testing}
              className="flex-1"
            >
              {testing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Fetching Complete Catalog...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Test Printify API
                </>
              )}
            </Button>

            <Button 
              variant="outline"
              onClick={() => window.open('https://developers.printify.com/#catalog', '_blank')}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              API Docs
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <>
          {/* Results Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {result.success ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600" />
                )}
                Test Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              {result.success ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                      <div className="text-2xl font-bold text-green-600">{result.productCount}</div>
                      <div className="text-sm text-green-800">Total Products</div>
                    </div>
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                      <div className="text-2xl font-bold text-blue-600">{result.categories.length}</div>
                      <div className="text-sm text-blue-800">Categories</div>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                      <div className="text-2xl font-bold text-purple-600">
                        {new Date(result.timestamp).toLocaleTimeString()}
                      </div>
                      <div className="text-sm text-purple-800">Last Updated</div>
                    </div>
                  </div>

                  <Alert>
                    <Package className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Success!</strong> Retrieved complete Printify catalog with {result.productCount} products. 
                      This is the actual count from Printify's API, not an assumption.
                    </AlertDescription>
                  </Alert>
                </div>
              ) : (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>API Test Failed:</strong> {result.error}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Product Categories */}
          {result.success && result.categories.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tags className="w-5 h-5" />
                  Product Categories
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Badge 
                      variant={selectedCategory === 'all' ? 'default' : 'outline'}
                      className="cursor-pointer"
                      onClick={() => setSelectedCategory('all')}
                    >
                      All ({result.productCount})
                    </Badge>
                    {result.categories.map(category => {
                      const filteredCount = PrintifyAPI.filterByCategory(result.products, category).length;
                      return (
                        <Badge 
                          key={category}
                          variant={selectedCategory === category ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => setSelectedCategory(category)}
                        >
                          {category} ({filteredCount})
                        </Badge>
                      );
                    })}
                  </div>

                  <div className="text-sm text-gray-600">
                    Click a category to filter products
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Product Type Breakdown */}
          {result.success && result.products.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Product Type Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {getProductTypeCount(getFilteredProducts()).map(([type, count]) => (
                    <div key={type} className="bg-gray-50 p-3 rounded-lg text-center">
                      <div className="text-lg font-bold text-gray-800">{count}</div>
                      <div className="text-xs text-gray-600 capitalize">{type}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Sample Products */}
          {result.success && result.products.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>
                  Sample Products 
                  {selectedCategory !== 'all' && ` - ${selectedCategory}`}
                </CardTitle>
                <p className="text-sm text-gray-600">
                  Showing first 12 products {selectedCategory !== 'all' && `in category "${selectedCategory}"`}
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {getFilteredProducts().slice(0, 12).map(product => (
                    <div key={product.id} className="border border-gray-200 rounded-lg p-3">
                      <div className="aspect-square bg-gray-100 rounded mb-2 overflow-hidden">
                        <img 
                          src={product.images[0]?.src || 'https://via.placeholder.com/150x150?text=Product'}
                          alt={product.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/150x150?text=Product';
                          }}
                        />
                      </div>
                      <h4 className="font-medium text-sm mb-1 line-clamp-2">{product.title}</h4>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {product.tags.slice(0, 2).map(tag => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <div className="text-xs text-gray-500">
                        ID: {product.id} | Variants: {product.variants.length}
                      </div>
                    </div>
                  ))}
                </div>
                
                {getFilteredProducts().length > 12 && (
                  <div className="mt-4 text-center text-sm text-gray-600">
                    ... and {getFilteredProducts().length - 12} more products
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Alert>
        <Package className="h-4 w-4" />
        <AlertDescription>
          <strong>Purpose:</strong> This diagnostic fetches the complete Printify catalog to determine exactly 
          how many products are available. The current system is showing only 2 products, but Printify likely 
          has 100+ products across multiple categories.
        </AlertDescription>
      </Alert>
    </div>
  );
};