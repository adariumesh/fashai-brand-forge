// Design Success Flow - Complete experience after AI generation
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Sparkles, 
  CheckCircle, 
  ArrowRight, 
  ShoppingBag,
  Palette,
  Users,
  TrendingUp,
  Star
} from 'lucide-react';
import { DesignShowcase } from './DesignShowcase';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

interface DesignSuccessFlowProps {
  design: {
    prompt: string;
    enhancedPrompt: string;
    imageUrl: string;
    style: string;
    confidence: number;
    marketingTags: string[];
    id?: string; // Optional design ID if already saved
  };
  onNext?: () => void;
  onRetry?: () => void;
  showProductRecommendations?: boolean;
}

export const DesignSuccessFlow: React.FC<DesignSuccessFlowProps> = ({
  design,
  onNext,
  onRetry,
  showProductRecommendations = true
}) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [celebrationComplete, setCelebrationComplete] = useState(false);

  const steps = [
    {
      title: "Design Created!",
      subtitle: "Your AI-powered design is ready",
      icon: <CheckCircle className="w-8 h-8 text-green-500" />,
      color: "green"
    },
    {
      title: "Quality Analysis",
      subtitle: `${Math.round(design.confidence * 100)}% commercial viability`,
      icon: <Star className="w-8 h-8 text-yellow-500" />,
      color: "yellow"
    },
    {
      title: "Ready for Products",
      subtitle: "Perfect for t-shirts, hoodies & more",
      icon: <ShoppingBag className="w-8 h-8 text-blue-500" />,
      color: "blue"
    }
  ];

  useEffect(() => {
    // Animated progression through success steps
    const timer = setTimeout(() => {
      if (currentStep < steps.length - 1) {
        setCurrentStep(currentStep + 1);
      } else {
        setCelebrationComplete(true);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [currentStep, steps.length]);

  const handleSaveToLibrary = () => {
    if (design.id) {
      toast.success('Design already saved to your library!');
    } else {
      toast.info('Design will be auto-saved when created');
    }
  };

  const handleShopProducts = () => {
    // TODO: Navigate to product selection with design
    navigate('/catalog', { 
      state: { 
        design: design,
        source: 'design-success'
      }
    });
  };

  const handleCreateVariation = () => {
    navigate('/design', {
      state: {
        variationOf: design.prompt,
        baseStyle: design.style
      }
    });
  };

  const handleRegenerate = () => {
    if (onRetry) {
      onRetry();
    }
  };

  const productRecommendations = [
    {
      name: "Premium T-Shirt",
      price: "$24.99",
      image: "/api/placeholder/200/200",
      bestseller: true
    },
    {
      name: "Cozy Hoodie", 
      price: "$44.99",
      image: "/api/placeholder/200/200",
      trending: true
    },
    {
      name: "Canvas Tote",
      price: "$19.99", 
      image: "/api/placeholder/200/200",
      new: true
    }
  ];

  return (
    <div className="space-y-8">
      {/* Success Animation */}
      {!celebrationComplete && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-8"
        >
          <Card className="bg-gradient-to-br from-green-50 to-blue-50 border-2 border-green-200">
            <CardContent className="p-8">
              <div className="space-y-6">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="flex justify-center">
                    {steps[currentStep].icon}
                  </div>
                  <h2 className="text-2xl font-bold text-promptheos-charcoal">
                    {steps[currentStep].title}
                  </h2>
                  <p className="text-promptheos-muted-blue">
                    {steps[currentStep].subtitle}
                  </p>
                </motion.div>

                <div className="space-y-2">
                  <Progress value={(currentStep + 1) / steps.length * 100} className="w-full" />
                  <p className="text-xs text-gray-500">
                    Step {currentStep + 1} of {steps.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Design Showcase */}
      <AnimatePresence>
        {celebrationComplete && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <DesignShowcase
              design={design}
              onRegenerate={handleRegenerate}
              onSaveToLibrary={handleSaveToLibrary}
              onShopProducts={handleShopProducts}
              onCreateVariation={handleCreateVariation}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product Recommendations */}
      {celebrationComplete && showProductRecommendations && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-promptheos-charcoal">
                  Perfect Products for Your Design
                </h3>
                <Button
                  variant="outline"
                  onClick={handleShopProducts}
                  className="border-promptheos-gold text-promptheos-gold hover:bg-promptheos-gold/10"
                >
                  View All Products
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {productRecommendations.map((product, index) => (
                  <Card key={index} className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group">
                    <CardContent className="p-0">
                      <div className="relative">
                        <div className="aspect-square bg-gray-100 flex items-center justify-center">
                          <img
                            src={design.imageUrl}
                            alt={product.name}
                            className="w-24 h-24 object-cover rounded opacity-80 group-hover:opacity-100 transition-opacity"
                          />
                        </div>
                        
                        {/* Product Badges */}
                        <div className="absolute top-2 left-2 space-y-1">
                          {product.bestseller && (
                            <Badge className="bg-orange-500 text-white text-xs">
                              <TrendingUp className="w-3 h-3 mr-1" />
                              Bestseller
                            </Badge>
                          )}
                          {product.trending && (
                            <Badge className="bg-purple-500 text-white text-xs">
                              <Sparkles className="w-3 h-3 mr-1" />
                              Trending
                            </Badge>
                          )}
                          {product.new && (
                            <Badge className="bg-green-500 text-white text-xs">
                              New
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="p-4">
                        <h4 className="font-medium text-promptheos-charcoal">
                          {product.name}
                        </h4>
                        <p className="text-promptheos-gold font-semibold">
                          {product.price}
                        </p>
                        <Button
                          size="sm"
                          className="w-full mt-2 bg-promptheos-gold hover:bg-promptheos-gold/90"
                          onClick={() => handleShopProducts()}
                        >
                          Add to Cart
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Social Proof & Engagement */}
      {celebrationComplete && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-200">
            <CardContent className="p-6">
              <div className="text-center space-y-4">
                <div className="flex justify-center items-center space-x-2">
                  <Users className="w-5 h-5 text-purple-500" />
                  <span className="text-sm text-purple-700">
                    Join 10,000+ designers creating amazing art
                  </span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-purple-600">2.5M+</div>
                    <div className="text-sm text-purple-500">Designs Created</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-600">98%</div>
                    <div className="text-sm text-purple-500">Satisfaction Rate</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-600">24/7</div>
                    <div className="text-sm text-purple-500">AI Available</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-purple-700 font-medium">
                    Love your design? Share it with the world!
                  </p>
                  <div className="flex justify-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/famous-designs')}
                      className="border-purple-300 text-purple-600 hover:bg-purple-50"
                    >
                      <Palette className="w-4 h-4 mr-2" />
                      Explore Gallery
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => navigate('/design')}
                      className="bg-purple-500 hover:bg-purple-600 text-white"
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      Create Another
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
};