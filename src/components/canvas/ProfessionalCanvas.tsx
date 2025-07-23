// Optimized Professional Canvas - Maximum Canvas Space
import React, { useState, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  ArrowLeft,
  Undo2,
  Redo2,
  Eye,
  Edit3,
  Save,
  Upload,
  Type,
  Image,
  BookOpen,
  Layout,
  Palette,
  Minus,
  Plus,
  X,
  Info,
  Layers,
  Download
} from 'lucide-react';
import { CanvasSidebar } from './CanvasSidebar';
import { useCanvas } from '@/contexts/CanvasContext';
import { toast } from 'sonner';

interface ProfessionalCanvasProps {
  selectedProduct?: any;
}

export const ProfessionalCanvas = ({ selectedProduct }: ProfessionalCanvasProps) => {
  const { currentDesign, triggerBack, isLoading } = useCanvas();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // UI State
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(14);
  const [currentSide, setCurrentSide] = useState<'front' | 'back'>('front');
  const [showProductInfo, setShowProductInfo] = useState(false);
  const [showVariantsPanel, setShowVariantsPanel] = useState(false);

  // Mock product data similar to reference image
  const mockProduct = {
    name: 'Unisex Ultra Cotton Long Sleeve Tee',
    brand: 'Gildan',
    model: '2400',
    fulfillment: 'Printify Choice',
    stockStatus: '9 of 121 out of stock',
    cost: 'USD 12.58-15.66',
    printArea: '4494 × 5100 px',
    colors: ['White', 'Black', 'Navy', 'Red'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL']
  };

  // Left sidebar tools
  const leftTools = [
    { icon: Upload, label: 'Upload', coming: true },
    { icon: Type, label: 'Add text', coming: true },
    { icon: Image, label: 'Graphics', coming: true },
    { icon: BookOpen, label: 'My library', coming: true },
    { icon: Layout, label: 'My templates', coming: true },
    { icon: Palette, label: 'Elements', coming: true }
  ];

  const handleToolClick = (toolName: string) => {
    toast.info(`${toolName} coming in next update`);
  };

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 5, 100));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 5, 10));
  };

  const handleSaveToGallery = () => {
    toast.success('Design saved to gallery!');
  };

  const handleGenerateMockup = () => {
    toast.info('Generating mockup...');
  };

  const handleProductInfo = () => {
    setShowProductInfo(!showProductInfo);
  };

  const handleVariantsToggle = () => {
    setShowVariantsPanel(!showVariantsPanel);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Optimized Top Navigation Bar */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between">
        {/* Left: Back + Product Info + Undo/Redo */}
        <div className="flex items-center gap-3">
          <Button
            onClick={triggerBack}
            variant="ghost"
            size="sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          
          <Button
            onClick={handleProductInfo}
            variant={showProductInfo ? "default" : "outline"}
            size="sm"
            className="flex items-center gap-2"
          >
            <Info className="w-4 h-4" />
            Product Info
          </Button>
          
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" disabled>
              <Undo2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" disabled>
              <Redo2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        {/* Center: Product Name */}
        <div className="text-sm font-medium text-gray-700">
          {mockProduct.name}
        </div>
        
        {/* Right: Edit/Preview + Variants & Layers + Save to Gallery */}
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <Button
              variant={!isPreviewMode ? "default" : "ghost"}
              size="sm"
              onClick={() => setIsPreviewMode(false)}
              className="text-sm"
            >
              <Edit3 className="w-4 h-4 mr-1" />
              Edit
            </Button>
            <Button
              variant={isPreviewMode ? "default" : "ghost"}
              size="sm"
              onClick={() => setIsPreviewMode(true)}
              className="text-sm"
            >
              <Eye className="w-4 h-4 mr-1" />
              Preview
            </Button>
          </div>
          
          <Button
            onClick={handleVariantsToggle}
            variant={showVariantsPanel ? "default" : "outline"}
            size="sm"
            className="flex items-center gap-2"
          >
            <Layers className="w-4 h-4" />
            Variants & Layers
          </Button>
          
          <Button
            onClick={handleSaveToGallery}
            size="sm"
            variant="outline"
            disabled={isLoading}
          >
            <Save className="w-4 h-4 mr-2" />
            Save to Gallery
          </Button>
        </div>
      </div>

      {/* Product Info Overlay */}
      {showProductInfo && (
        <div className="absolute top-16 left-4 z-50 bg-white rounded-lg shadow-lg border p-4 w-80">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Product Information</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowProductInfo(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex gap-3">
            <div className="w-16 h-16 bg-gray-100 rounded border flex-shrink-0">
              <svg viewBox="0 0 64 64" className="w-full h-full p-2">
                <path
                  d="M12 18 C12 15, 16 12, 22 12 L42 12 C48 12, 52 15, 52 18 L52 22 C55 22, 58 25, 58 28 L58 35 C58 38, 55 41, 52 41 L52 55 C52 58, 49 61, 46 61 L18 61 C15 61, 12 58, 12 55 L12 41 C9 41, 6 38, 6 35 L6 28 C6 25, 9 22, 12 22 Z"
                  fill="#e5e7eb"
                />
              </svg>
            </div>
            <div>
              <h4 className="font-medium text-gray-900">{mockProduct.name}</h4>
              <p className="text-sm text-gray-600">{mockProduct.brand} • {mockProduct.model}</p>
              <p className="text-sm text-gray-600">Fulfilled by {mockProduct.fulfillment}</p>
              <p className="text-sm text-red-600">{mockProduct.stockStatus}</p>
              <div className="mt-2 space-y-1">
                <p className="text-sm"><strong>Cost:</strong> {mockProduct.cost}</p>
                <p className="text-sm"><strong>Print area:</strong> {mockProduct.printArea}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Tools Sidebar */}
        <div className="w-16 bg-white border-r flex flex-col items-center py-4 gap-4">
          {leftTools.map((tool, index) => (
            <Button
              key={index}
              variant="ghost"
              size="sm"
              className="w-12 h-12 p-0 flex flex-col items-center justify-center hover:bg-gray-100"
              onClick={() => handleToolClick(tool.label)}
            >
              <tool.icon className="w-5 h-5" />
            </Button>
          ))}
        </div>

        {/* Center Canvas Area - Full Width When Right Panel Hidden */}
        <div className={`flex-1 flex flex-col bg-gray-100 ${showVariantsPanel ? 'mr-80' : ''}`}>
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="relative">
              {/* Enhanced T-shirt Mockup */}
              <div className="bg-white rounded-lg shadow-lg p-8" style={{ width: '500px', height: '600px' }}>
                <svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 500 600"
                  className="border rounded"
                >
                  {/* T-shirt outline - Enhanced */}
                  <path
                    d="M100 150 C100 125, 150 100, 200 100 L300 100 C350 100, 400 125, 400 150 L400 175 C425 175, 450 200, 450 225 L450 275 C450 300, 425 325, 400 325 L400 525 C400 562, 362 600, 325 600 L175 600 C138 600, 100 562, 100 525 L100 325 C75 325, 50 300, 50 275 L50 225 C50 200, 75 175, 100 175 Z"
                    fill="white"
                    stroke="#e5e7eb"
                    strokeWidth="2"
                  />
                  
                  {/* Print area guidelines */}
                  <rect
                    x="200"
                    y="200"
                    width="100"
                    height="125"
                    fill="none"
                    stroke="#6b7280"
                    strokeWidth="1"
                    strokeDasharray="5,5"
                  />
                  
                  {/* Design placeholder */}
                  {currentDesign?.imageUrl && (
                    <image
                      href={currentDesign.imageUrl}
                      x="200"
                      y="200"
                      width="100"
                      height="125"
                      preserveAspectRatio="xMidYMid meet"
                    />
                  )}
                </svg>
              </div>
            </div>
          </div>
          
          {/* Enhanced Bottom Controls */}
          <div className="bg-white border-t px-4 py-3 flex items-center justify-between">
            {/* Left: Zoom Controls */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomOut}
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium min-w-[3rem] text-center">
                {zoomLevel}%
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleZoomIn}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            
            {/* Center: Front/Back Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <Button
                variant={currentSide === 'front' ? "default" : "ghost"}
                size="sm"
                onClick={() => setCurrentSide('front')}
                className="text-sm"
              >
                Front side
              </Button>
              <Button
                variant={currentSide === 'back' ? "default" : "ghost"}
                size="sm"
                onClick={() => setCurrentSide('back')}
                className="text-sm"
              >
                Back side
              </Button>
            </div>
            
            {/* Right: Generate Mockup */}
            <Button
              onClick={handleGenerateMockup}
              size="sm"
              className="gold-gradient text-promptheos-charcoal font-semibold"
              disabled={isLoading}
            >
              <Download className="w-4 h-4 mr-2" />
              Generate Mockup
            </Button>
          </div>
        </div>

        {/* Toggleable Right Variants & Layers Panel */}
        {showVariantsPanel && (
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-white border-l flex flex-col shadow-lg">
            <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Variants and layers</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowVariantsPanel(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="flex-1 p-4 space-y-6">
              {/* Variants Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium">Variants</span>
                  <Button variant="link" className="p-0 h-auto text-sm text-blue-600">
                    Select variants
                  </Button>
                </div>
                
                {/* Colors */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium mb-2">Colors</h4>
                  <div className="flex gap-2">
                    {mockProduct.colors.map((color, index) => (
                      <div 
                        key={index}
                        className="w-8 h-8 rounded-full border-2 border-gray-300 cursor-pointer hover:border-blue-500"
                        style={{ 
                          backgroundColor: color === 'White' ? '#ffffff' : 
                                          color === 'Black' ? '#000000' : 
                                          color === 'Navy' ? '#1f2937' : 
                                          color === 'Red' ? '#dc2626' : '#6b7280'
                        }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
                
                {/* Sizes */}
                <div>
                  <h4 className="text-sm font-medium mb-2">Sizes</h4>
                  <div className="grid grid-cols-3 gap-2">
                    {mockProduct.sizes.map((size) => (
                      <Button
                        key={size}
                        variant="outline"
                        size="sm"
                        className="text-xs"
                      >
                        {size}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Layers Section */}
              <div>
                <h4 className="text-sm font-medium mb-3">Layers</h4>
                <div className="space-y-2">
                  {currentDesign?.imageUrl ? (
                    <div className="flex items-center gap-2 p-2 bg-gray-50 rounded border">
                      <Image className="w-4 h-4 text-gray-400" />
                      <span className="text-sm flex-1">Design Asset</span>
                      <Button variant="ghost" size="sm" className="w-6 h-6 p-0">
                        <Eye className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center text-gray-500 py-4">
                      <Layers className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">No layers yet</p>
                      <p className="text-xs text-gray-400">Add designs to see layers</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};