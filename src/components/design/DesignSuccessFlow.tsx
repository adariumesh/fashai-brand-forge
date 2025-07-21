
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Sparkles, 
  Download, 
  Share2, 
  ShoppingCart,
  RefreshCw,
  Edit,
  Palette,
  Zap
} from 'lucide-react';
import { DesignShowcase } from './DesignShowcase';
import { toast } from 'sonner';

interface DesignData {
  prompt: string;
  enhancedPrompt: string;
  imageUrl: string;
  style: string;
  confidence: number;
  marketingTags: string[];
  id?: string;
}

interface DesignSuccessFlowProps {
  design: DesignData;
  onRetry: () => void;
  showProductRecommendations?: boolean;
}

export const DesignSuccessFlow = ({ 
  design, 
  onRetry, 
  showProductRecommendations = true 
}: DesignSuccessFlowProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  // Animation steps
  const steps = [
    'Design Created',
    'Quality Analyzed', 
    'Market Tags Generated',
    'Ready for Production'
  ];

  // Auto-advance through steps
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentStep(prev => {
        if (prev < steps.length - 1) {
          return prev + 1;
        }
        clearInterval(timer);
        return prev;
      });
    }, 800);

    return () => clearInterval(timer);
  }, [steps.length]);

  // Handle next steps
  const handlePlaceOnProduct = () => {
    const params = new URLSearchParams({
      prompt: design.prompt,
      imageUrl: design.imageUrl
    });
    window.location.href = `/place?${params.toString()}`;
  };

  const handleEditDesign = () => {
    const params = new URLSearchParams({
      prompt: design.prompt,
      edit: 'true'
    });
    window.location.href = `/design?${params.toString()}`;
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Check out my AI design: ${design.prompt}`,
          text: `I created this amazing design with Promptheos AI`,
          url: window.location.href
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Design link copied to clipboard!');
      }
    } catch (error) {
      console.error('Share failed:', error);
      toast.error('Failed to share design');
    }
  };

  const handleDownload = async () => {
    try {
      const link = document.createElement('a');
      link.href = design.imageUrl;
      link.download = `promptheos-design-${Date.now()}.png`;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Design downloaded!');
    } catch (error) {
      console.error('Download failed:', error);
      toast.error('Failed to download design');
    }
  };

  // Quality score color
  const getQualityColor = (score: number) => {
    if (score >= 0.9) return 'text-green-600';
    if (score >= 0.7) return 'text-yellow-600';
    return 'text-orange-600';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Success Header */}
      <Card className="p-6 text-center bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
        <div className="space-y-4">
          <div className="flex justify-center">
            <CheckCircle className="w-16 h-16 text-green-500" />
          </div>
          
          <div>
            <h1 className="text-2xl font-bold text-green-800 mb-2">
              🎉 Your Design is Ready!
            </h1>
            <p className="text-green-700">
              AI has created a beautiful, commercial-quality design from your prompt
            </p>
          </div>

          {/* Progress Steps */}
          <div className="flex justify-center space-x-4 mt-6">
            {steps.map((step, index) => (
              <div 
                key={step}
                className={`flex items-center space-x-2 transition-all duration-500 ${
                  index <= currentStep ? 'opacity-100' : 'opacity-30'
                }`}
              >
                {index <= currentStep ? (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                ) : (
                  <div className="w-5 h-5 rounded-full border-2 border-gray-300" />
                )}
                <span className="text-sm font-medium">{step}</span>
                {index < steps.length - 1 && (
                  <div className="w-8 h-0.5 bg-gray-300 ml-2" />
                )}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Design Preview & Stats */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Main Design Preview */}
        <div className="md:col-span-2">
          <DesignShowcase 
            design={{
              id: design.id || `temp-${Date.now()}`,
              prompt: design.prompt,
              enhancedPrompt: design.enhancedPrompt,
              imageUrl: design.imageUrl,
              style: design.style,
              confidence: design.confidence,
              marketingTags: design.marketingTags,
              createdAt: new Date().toISOString()
            }}
            showStats={false}
            showActions={false}
          />
        </div>

        {/* Design Analytics */}
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-500" />
              Quality Analysis
            </h3>
            
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Overall Quality</span>
                <span className={`text-sm font-semibold ${getQualityColor(design.confidence || 0)}`}>
                  {Math.round((design.confidence || 0) * 100)}%
                </span>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-yellow-400 to-green-500 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${(design.confidence || 0) * 100}%` }}
                />
              </div>

              <div className="text-xs text-gray-600">
                {design.confidence && design.confidence > 0.8 ? (
                  '✨ Excellent quality for commercial use'
                ) : design.confidence && design.confidence > 0.6 ? (
                  '👍 Good quality with minor enhancements possible'
                ) : (
                  '⚠️ Consider regenerating for better quality'
                )}
              </div>
            </div>
          </Card>

          {/* Marketing Tags */}
          {design.marketingTags && design.marketingTags.length > 0 && (
            <Card className="p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Palette className="w-5 h-5 text-purple-500" />
                Market Appeal
              </h3>
              
              <div className="flex flex-wrap gap-2">
                {design.marketingTags.map((tag, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
              
              <p className="text-xs text-gray-600 mt-2">
                These keywords will help your design reach the right audience
              </p>
            </Card>
          )}

          {/* Enhancement Details */}
          <Card className="p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-500" />
              AI Enhancement
            </h3>
            
            <div className="space-y-2 text-xs">
              <div>
                <span className="font-medium">Original:</span>
                <p className="text-gray-600 mt-1">{design.prompt}</p>
              </div>
              
              <div>
                <span className="font-medium">Enhanced:</span>
                <p className="text-gray-600 mt-1">
                  {design.enhancedPrompt ? design.enhancedPrompt.substring(0, 100) + '...' : 'Professional enhancement applied'}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Action Buttons */}
      <Card className="p-6">
        <div className="grid md:grid-cols-2 gap-4">
          {/* Primary Actions */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">What's Next?</h3>
            
            <Button 
              onClick={handlePlaceOnProduct}
              size="lg" 
              className="w-full gold-gradient text-promptheos-charcoal font-semibold"
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              Place on Product & Order
            </Button>
            
            <div className="grid grid-cols-2 gap-2">
              <Button 
                onClick={handleEditDesign}
                variant="outline" 
                size="sm"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit Design
              </Button>
              
              <Button 
                onClick={onRetry}
                variant="outline" 
                size="sm"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          </div>

          {/* Secondary Actions */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg">Share Your Creation</h3>
            
            <div className="grid grid-cols-2 gap-2">
              <Button 
                onClick={handleShare}
                variant="outline" 
                size="sm"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              
              <Button 
                onClick={handleDownload}
                variant="outline" 
                size="sm"
              >
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
            
            <p className="text-xs text-gray-600">
              Share your design with friends or download the high-resolution file
            </p>
          </div>
        </div>

        {/* Advanced Options Toggle */}
        <div className="mt-6 pt-4 border-t">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
            className="text-gray-600"
          >
            {showAdvancedOptions ? 'Hide' : 'Show'} Advanced Options
          </Button>
          
          {showAdvancedOptions && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                <Button variant="ghost" size="sm">Add to Library</Button>
                <Button variant="ghost" size="sm">Create Variations</Button>
                <Button variant="ghost" size="sm">Export SVG</Button>
                <Button variant="ghost" size="sm">Commercial License</Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Product Recommendations */}
      {showProductRecommendations && (
        <Card className="p-6">
          <h3 className="font-semibold text-lg mb-4">Recommended Products for Your Design</h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { name: 'Classic T-Shirt', price: '$19.99', image: '/api/placeholder/150/150' },
              { name: 'Premium Hoodie', price: '$39.99', image: '/api/placeholder/150/150' },
              { name: 'Canvas Tote Bag', price: '$14.99', image: '/api/placeholder/150/150' },
              { name: 'Coffee Mug', price: '$12.99', image: '/api/placeholder/150/150' }
            ].map((product, index) => (
              <Card key={index} className="p-3 hover:shadow-md transition-shadow cursor-pointer">
                <div className="aspect-square bg-gray-100 rounded mb-2" />
                <h4 className="font-medium text-sm">{product.name}</h4>
                <p className="text-sm text-gray-600">{product.price}</p>
              </Card>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
