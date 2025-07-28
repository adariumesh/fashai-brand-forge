// Template Registry - Centralized management of product templates
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Package, 
  Download, 
  Upload, 
  Eye, 
  FileText, 
  Layers,
  AlertTriangle,
  CheckCircle,
  Plus
} from 'lucide-react';
import { 
  ProductTemplate, 
  TemplateUtils,
  categorizeProductForTemplate,
  useProductTemplate,
  TemplatePreview,
  TemplateInfo
} from './ProductTemplateLoader';

interface TemplateRegistryProps {
  className?: string;
}

interface TemplateStats {
  totalTemplates: number;
  categoriesUsed: string[];
  surfaceTypes: string[];
  avgAspectRatio: number;
}

interface CategoryAnalysis {
  category: string;
  productCount: number;
  surfaceTypes: string[];
  sampleProducts: string[];
}

// Mock catalog analysis data - in real implementation this would come from the enhanced catalog API
const MOCK_CATALOG_ANALYSIS: CategoryAnalysis[] = [
  {
    category: 'tshirts',
    productCount: 245,
    surfaceTypes: ['front', 'back'],
    sampleProducts: ['Unisex Heavy Cotton Tee', 'Bella + Canvas 3001', 'Gildan 18000']
  },
  {
    category: 'mugs',
    productCount: 89,
    surfaceTypes: ['wrap'],
    sampleProducts: ['White Glossy Mug', 'Color Changing Mug', 'Travel Mug']
  },
  {
    category: 'phone-cases',
    productCount: 156,
    surfaceTypes: ['back'],
    sampleProducts: ['iPhone Case', 'Samsung Case', 'Google Pixel Case']
  },
  {
    category: 'hoodies',
    productCount: 78,
    surfaceTypes: ['front', 'back'],
    sampleProducts: ['Unisex Heavy Blend Hoodie', 'Pullover Hoodie', 'Zip Hoodie']
  },
  {
    category: 'bags',
    productCount: 43,
    surfaceTypes: ['front', 'back'],
    sampleProducts: ['Tote Bag', 'Drawstring Bag', 'Backpack']
  },
  {
    category: 'posters',
    productCount: 67,
    surfaceTypes: ['front'],
    sampleProducts: ['Photo Paper Poster', 'Canvas Print', 'Framed Poster']
  }
];

export const TemplateRegistry: React.FC<TemplateRegistryProps> = ({ className = "" }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('generic');
  const [templateStats, setTemplateStats] = useState<TemplateStats | null>(null);
  const [catalogAnalysis] = useState<CategoryAnalysis[]>(MOCK_CATALOG_ANALYSIS);
  
  // Load template for preview
  const mockProduct = { category: selectedCategory, title: `Sample ${selectedCategory}` };
  const { template, svgContent, loading, error } = useProductTemplate(mockProduct);

  useEffect(() => {
    // Calculate template statistics
    const allTemplates = TemplateUtils.getAllTemplates();
    const categories = TemplateUtils.getCategories();
    const allSurfaces = new Set<string>();
    let totalAspectRatio = 0;

    allTemplates.forEach(template => {
      template.surfaces.forEach(surface => allSurfaces.add(surface));
      totalAspectRatio += template.aspectRatio;
    });

    setTemplateStats({
      totalTemplates: allTemplates.length,
      categoriesUsed: categories,
      surfaceTypes: Array.from(allSurfaces),
      avgAspectRatio: totalAspectRatio / allTemplates.length
    });
  }, []);

  const getStatusColor = (hasTemplate: boolean) => {
    return hasTemplate 
      ? 'bg-green-100 text-green-800 border-green-200'
      : 'bg-yellow-100 text-yellow-800 border-yellow-200';
  };

  const getStatusIcon = (hasTemplate: boolean) => {
    return hasTemplate 
      ? <CheckCircle className="h-4 w-4 text-green-600" />
      : <AlertTriangle className="h-4 w-4 text-yellow-600" />;
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Template Registry</h2>
        <p className="text-gray-600">
          Manage product templates and analyze catalog coverage
        </p>
      </div>

      {/* Statistics Overview */}
      {templateStats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">
                {templateStats.totalTemplates}
              </div>
              <div className="text-sm text-gray-600">Total Templates</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">
                {templateStats.categoriesUsed.length}
              </div>
              <div className="text-sm text-gray-600">Categories</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">
                {templateStats.surfaceTypes.length}
              </div>
              <div className="text-sm text-gray-600">Surface Types</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">
                {templateStats.avgAspectRatio.toFixed(2)}
              </div>
              <div className="text-sm text-gray-600">Avg Aspect Ratio</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="templates" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="analysis">Catalog Analysis</TabsTrigger>
          <TabsTrigger value="preview">Template Preview</TabsTrigger>
        </TabsList>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Available Templates
              </CardTitle>
              <CardDescription>
                Current template registry and their configurations
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-3">
                {TemplateUtils.getAllTemplates().map(template => (
                  <div key={template.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center">
                        <Layers className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <div className="font-medium">{template.name}</div>
                        <div className="text-sm text-gray-600">
                          {template.surfaces.join(', ')} • {template.aspectRatio} ratio
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {template.category}
                      </Badge>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelectedCategory(template.category)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Catalog Analysis Tab */}
        <TabsContent value="analysis" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Catalog Coverage Analysis
              </CardTitle>
              <CardDescription>
                Product categories and template coverage status
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              <div className="space-y-4">
                {catalogAnalysis.map(analysis => {
                  const hasTemplate = TemplateUtils.hasTemplate(analysis.category);
                  
                  return (
                    <div key={analysis.category} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div>
                            <div className="font-medium capitalize">{analysis.category.replace('-', ' ')}</div>
                            <div className="text-sm text-gray-600">
                              {analysis.productCount} products • {analysis.surfaceTypes.join(', ')}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {getStatusIcon(hasTemplate)}
                          <Badge className={getStatusColor(hasTemplate)}>
                            {hasTemplate ? 'Template Ready' : 'Needs Template'}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        <strong>Sample Products:</strong> {analysis.sampleProducts.join(', ')}
                      </div>
                      
                      {!hasTemplate && (
                        <div className="mt-2">
                          <Button variant="outline" size="sm" className="text-xs">
                            <Plus className="h-3 w-3 mr-1" />
                            Create Template
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Template Preview Tab */}
        <TabsContent value="preview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Template Preview
              </CardTitle>
              <CardDescription>
                Preview and test individual templates
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Category Selection */}
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Select Category:</label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {TemplateUtils.getCategories().map(category => (
                        <Button
                          key={category}
                          variant={selectedCategory === category ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedCategory(category)}
                          className="justify-start"
                        >
                          {category.replace('-', ' ')}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {template && (
                    <TemplateInfo template={template} className="mt-4" />
                  )}
                </div>

                {/* Template Preview */}
                <div className="space-y-4">
                  {loading && (
                    <div className="flex items-center justify-center h-64 border-2 border-dashed border-gray-300 rounded-lg">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                        <div className="text-sm text-gray-600">Loading template...</div>
                      </div>
                    </div>
                  )}

                  {error && (
                    <Alert className="border-red-200 bg-red-50">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      <AlertDescription className="text-red-800">
                        {error}
                      </AlertDescription>
                    </Alert>
                  )}

                  {template && svgContent && !loading && (
                    <div className="border-2 border-gray-200 rounded-lg p-4 bg-gray-50">
                      <TemplatePreview
                        template={template}
                        svgContent={svgContent}
                        className="mx-auto"
                      />
                      
                      <div className="mt-4 flex gap-2">
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-1" />
                          Download SVG
                        </Button>
                        <Button variant="outline" size="sm">
                          <Upload className="h-4 w-4 mr-1" />
                          Replace Template
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TemplateRegistry;