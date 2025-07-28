// Apparel Design Guide Component
// Provides category-specific design guidance and tips

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Info, 
  Ruler, 
  Palette, 
  Eye, 
  Target,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { ApparelTemplate, getTemplateByCategory } from './ApparelTemplates';

interface ApparelDesignGuideProps {
  productCategory: string;
  currentSurface: 'front' | 'back' | 'sleeve_left' | 'sleeve_right';
  isVisible: boolean;
  onToggle: () => void;
}

export const ApparelDesignGuide = ({ 
  productCategory, 
  currentSurface, 
  isVisible, 
  onToggle 
}: ApparelDesignGuideProps) => {
  const [activeTab, setActiveTab] = useState<'guidelines' | 'sizing' | 'tips'>('guidelines');
  
  const template = getTemplateByCategory(productCategory);
  const currentPrintArea = template?.printAreas.find(area => area.position === currentSurface);
  
  if (!template) return null;

  const formatProductName = (category: string) => {
    return category
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getSurfaceGuidance = (surface: string) => {
    const guidance = {
      front: {
        title: 'Front Design',
        description: 'Most visible area - perfect for logos, main graphics, and bold statements',
        tips: [
          'Center your design in the chest area',
          'Keep important elements above the fold line',
          'Consider pocket placement on certain styles',
          'This is your primary branding opportunity'
        ]
      },
      back: {
        title: 'Back Design', 
        description: 'Large canvas area - ideal for detailed artwork and full designs',
        tips: [
          'You have more space to work with',
          'Great for detailed illustrations or text',
          'Consider shoulder seam placement',
          'Back designs can be larger and more intricate'
        ]
      },
      sleeve_left: {
        title: 'Left Sleeve',
        description: 'Small accent area - perfect for subtle branding or small graphics',
        tips: [
          'Keep designs simple and small',
          'Great for logos or icons',
          'Consider arm movement and stretch',
          'High visibility when arms are raised'
        ]
      },
      sleeve_right: {
        title: 'Right Sleeve',
        description: 'Small accent area - ideal for contact info or secondary branding',
        tips: [
          'Perfect for phone numbers or social handles',
          'Mirror left sleeve design for balance',
          'Consider dominant hand usage',
          'Great for small text elements'
        ]
      }
    };
    
    return guidance[surface] || guidance.front;
  };

  const surfaceGuidance = getSurfaceGuidance(currentSurface);

  return (
    <div className="fixed bottom-4 right-4 z-40">
      <Card className={`transition-all duration-300 ${isVisible ? 'w-80' : 'w-auto'}`}>
        {/* Header - Always Visible */}
        <div className="p-3 border-b bg-blue-50 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-900">
                Design Guide
              </span>
              <Badge variant="outline" className="text-xs">
                {formatProductName(productCategory)}
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggle}
              className="h-6 w-6 p-0"
            >
              {isVisible ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {/* Expandable Content */}
        {isVisible && (
          <div className="max-h-96 overflow-y-auto">
            {/* Tab Navigation */}
            <div className="flex border-b">
              {[
                { id: 'guidelines', label: 'Guidelines', icon: Info },
                { id: 'sizing', label: 'Sizing', icon: Ruler },
                { id: 'tips', label: 'Tips', icon: Lightbulb }
              ].map((tab) => (
                <Button
                  key={tab.id}
                  variant={activeTab === tab.id ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setActiveTab(tab.id as any)}
                  className="flex-1 rounded-none h-10"
                >
                  <tab.icon className="w-4 h-4 mr-1" />
                  {tab.label}
                </Button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="p-4">
              {activeTab === 'guidelines' && (
                <div className="space-y-4">
                  {/* Current Surface Info */}
                  <div className="bg-gray-50 rounded-lg p-3">
                    <h4 className="font-medium text-gray-900 flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      {surfaceGuidance.title}
                    </h4>
                    <p className="text-sm text-gray-600 mt-1">
                      {surfaceGuidance.description}
                    </p>
                  </div>

                  {/* Print Area Info */}
                  {currentPrintArea && (
                    <div>
                      <h5 className="text-sm font-medium text-gray-900 mb-2">Print Area</h5>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-white rounded border p-2">
                          <div className="text-gray-500">Optimal Size</div>
                          <div className="font-medium">
                            {currentPrintArea.coordinates.width} × {currentPrintArea.coordinates.height}px
                          </div>
                        </div>
                        <div className="bg-white rounded border p-2">
                          <div className="text-gray-500">Safe Margin</div>
                          <div className="font-medium">
                            {currentPrintArea.safeZone.margin}px
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Surface-Specific Tips */}
                  <div>
                    <h5 className="text-sm font-medium text-gray-900 mb-2">Best Practices</h5>
                    <ul className="space-y-1">
                      {surfaceGuidance.tips.map((tip, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                          <CheckCircle className="w-3 h-3 text-green-500 mt-0.5 flex-shrink-0" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'sizing' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Design Dimensions</h4>
                    
                    <div className="space-y-3">
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm font-medium text-green-800">Recommended</span>
                        </div>
                        <div className="text-lg font-semibold text-green-900">
                          {template.designGuidelines.optimalSize.width} × {template.designGuidelines.optimalSize.height}px
                        </div>
                        <div className="text-xs text-green-700">
                          At {template.designGuidelines.dpi} DPI
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-gray-50 border rounded-lg p-2">
                          <div className="text-xs text-gray-500">Minimum Size</div>
                          <div className="font-medium text-sm">
                            {template.designGuidelines.minSize.width} × {template.designGuidelines.minSize.height}px
                          </div>
                        </div>
                        <div className="bg-gray-50 border rounded-lg p-2">
                          <div className="text-xs text-gray-500">Maximum Size</div>
                          <div className="font-medium text-sm">
                            {template.designGuidelines.maxSize.width} × {template.designGuidelines.maxSize.height}px
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-800">Color Profile</span>
                      </div>
                      <div className="text-sm text-blue-700 mt-1">
                        Use {template.designGuidelines.colorProfile} for best print results
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'tips' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Design Tips</h4>
                    <ul className="space-y-3">
                      {template.designGuidelines.designTips.map((tip, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <Lightbulb className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Category-Specific Warnings */}
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span className="text-sm font-medium text-amber-800">Important Notes</span>
                    </div>
                    <ul className="text-xs text-amber-700 space-y-1">
                      {productCategory.includes('hoodie') && (
                        <li>• Account for hood and pocket placement</li>
                      )}
                      {productCategory.includes('tank') && (
                        <li>• Consider large armholes when placing designs</li>
                      )}
                      {productCategory.includes('phone') && (
                        <li>• Leave space for camera cutouts and buttons</li>
                      )}
                      {productCategory.includes('women') && (
                        <li>• Consider fitted silhouette and curves</li>
                      )}
                      <li>• Always preview your design on different garment colors</li>
                      <li>• Test readability at actual print size</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default ApparelDesignGuide;