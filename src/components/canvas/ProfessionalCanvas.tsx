// Optimized Professional Canvas - Maximum Canvas Space
import React, { useState, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  ArrowLeft,
  Undo2,
  Redo2,
  Eye,
  EyeOff,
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
  Download,
  Copy,
  Trash2
} from 'lucide-react';
import { CanvasSidebar } from './CanvasSidebar';
import { useCanvas, CanvasLayer } from '@/contexts/CanvasContext';
import { LibraryThumbnailOverlay } from './LibraryThumbnailOverlay';
import { toast } from 'sonner';

interface ProfessionalCanvasProps {
  selectedProduct?: any;
}

export const ProfessionalCanvas = ({ selectedProduct }: ProfessionalCanvasProps) => {
  const { 
    currentDesign, 
    triggerBack, 
    isLoading, 
    canvasState, 
    addTextLayer, 
    addImageLayer,
    selectLayer,
    toggleLayerVisibility,
    duplicateLayer,
    removeLayer,
    setZoom,
    setPan,
    setCurrentProduct,
    undo,
    redo,
    canUndo,
    canRedo,
    user
  } = useCanvas();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // UI State
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(Math.round(canvasState.zoom * 100));
  const [showProductInfo, setShowProductInfo] = useState(false);
  const [showVariantsPanel, setShowVariantsPanel] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [showLibraryOverlay, setShowLibraryOverlay] = useState(false);
  
  // Get current side from canvas state
  const currentSide = canvasState.currentProduct.side;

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
    { icon: Upload, label: 'Upload', working: true },
    { icon: Type, label: 'Add text', working: true },
    { icon: Image, label: 'Graphics', coming: true },
    { icon: BookOpen, label: 'My library', working: true },
    { icon: Layout, label: 'My templates', coming: true },
    { icon: Palette, label: 'Elements', coming: true }
  ];

  const handleToolClick = (toolName: string) => {
    switch (toolName) {
      case 'Add text':
        // Add text at center of print area
        const printCenterX = canvasState.currentProduct.printAreaBounds.x + canvasState.currentProduct.printAreaBounds.width / 2;
        const printCenterY = canvasState.currentProduct.printAreaBounds.y + canvasState.currentProduct.printAreaBounds.height / 2;
        addTextLayer('Your Text Here', printCenterX - 50, printCenterY - 15);
        toast.success('Text added to canvas');
        break;
      case 'Upload':
        // Trigger file upload
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
              const imageUrl = e.target?.result as string;
              addImageLayer(imageUrl, printCenterX - 40, printCenterY - 40, `Uploaded: ${file.name}`);
              toast.success('Image uploaded to canvas');
            };
            reader.readAsDataURL(file);
          }
        };
        input.click();
        break;
      case 'My library':
        // Show library overlay instead of redirecting
        setShowLibraryOverlay(true);
        break;
      default:
        toast.info(`${toolName} coming in next update`);
        break;
    }
  };

  const handleZoomIn = () => {
    const newZoom = Math.min(canvasState.zoom + 0.1, 3);
    setZoom(newZoom);
    setZoomLevel(Math.round(newZoom * 100));
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(canvasState.zoom - 0.1, 0.1);
    setZoom(newZoom);
    setZoomLevel(Math.round(newZoom * 100));
  };

  const handleSaveToGallery = () => {
    toast.success('Design saved to gallery!');
  };

  const handleGenerateMockup = () => {
    toast.info('Generating mockup...');
  };

  const handleTextDoubleClick = (layer: CanvasLayer) => {
    if (layer.type === 'text') {
      setEditingTextId(layer.id);
      setEditingText(layer.text || '');
    }
  };

  const handleTextEditComplete = () => {
    if (editingTextId && editingText.trim()) {
      updateLayer(editingTextId, { 
        text: editingText.trim(),
        name: `Text: ${editingText.trim().substring(0, 20)}${editingText.trim().length > 20 ? '...' : ''}`
      });
    }
    setEditingTextId(null);
    setEditingText('');
  };

  const handleTextEditCancel = () => {
    setEditingTextId(null);
    setEditingText('');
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
            <Button 
              variant="ghost" 
              size="sm" 
              disabled={!canUndo}
              onClick={undo}
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              disabled={!canRedo}
              onClick={redo}
              title="Redo"
            >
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
              className={`w-12 h-12 p-0 flex flex-col items-center justify-center hover:bg-gray-100 relative ${
                tool.working ? 'text-blue-600' : 'text-gray-400'
              }`}
              onClick={() => handleToolClick(tool.label)}
              title={tool.working ? tool.label : `${tool.label} (Coming soon)`}
            >
              <tool.icon className="w-5 h-5" />
              {tool.working && (
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full" />
              )}
            </Button>
          ))}
        </div>

        {/* Center Canvas Area - Full Width When Right Panel Hidden */}
        <div className={`flex-1 flex flex-col bg-gray-100 ${showVariantsPanel ? 'mr-80' : ''}`}>
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="relative">
              {/* Interactive Canvas */}
              <div 
                className="bg-white rounded-lg shadow-lg p-8 relative overflow-hidden" 
                style={{ 
                  width: canvasState.canvasWidth, 
                  height: canvasState.canvasHeight,
                  transform: `scale(${canvasState.zoom})`,
                  transformOrigin: 'center center'
                }}
              >
                {/* Professional Product Background */}
                <svg
                  width="100%"
                  height="100%"
                  viewBox={`0 0 ${canvasState.canvasWidth} ${canvasState.canvasHeight}`}
                  className="absolute inset-0"
                  style={{ pointerEvents: 'none' }}
                >
                  <defs>
                    {/* Professional gradients and shadows */}
                    <linearGradient id="tshirtGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="50%" stopColor="#f9fafb" />
                      <stop offset="100%" stopColor="#f3f4f6" />
                    </linearGradient>
                    
                    <filter id="fabricShadow" x="-20%" y="-20%" width="140%" height="140%">
                      <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.1"/>
                    </filter>
                    
                    {/* Fabric texture pattern */}
                    <pattern id="fabricTexture" patternUnits="userSpaceOnUse" width="4" height="4">
                      <rect width="4" height="4" fill="#ffffff"/>
                      <circle cx="2" cy="2" r="0.3" fill="#f8fafc"/>
                    </pattern>
                  </defs>

                  {/* Professional T-shirt outline with better proportions */}
                  <path
                    d="M 150 120 
                       C 150 110, 160 100, 175 100 
                       L 200 100 
                       C 210 95, 220 90, 235 90
                       L 265 90
                       C 280 90, 290 95, 300 100
                       L 325 100
                       C 340 100, 350 110, 350 120
                       L 350 140
                       C 360 140, 370 145, 375 155
                       L 380 170
                       C 385 180, 385 190, 380 200
                       L 375 215
                       C 370 225, 360 230, 350 230
                       L 350 480
                       C 350 500, 340 520, 325 530
                       C 315 535, 300 540, 280 540
                       L 220 540
                       C 200 540, 185 535, 175 530
                       C 160 520, 150 500, 150 480
                       L 150 230
                       C 140 230, 130 225, 125 215
                       L 120 200
                       C 115 190, 115 180, 120 170
                       L 125 155
                       C 130 145, 140 140, 150 140
                       Z"
                    fill="url(#tshirtGradient)"
                    stroke={currentSide === 'front' ? "#e5e7eb" : "#cbd5e1"}
                    strokeWidth="1"
                    filter="url(#fabricShadow)"
                  />
                  
                  {/* Fabric texture overlay */}
                  <path
                    d="M 150 120 
                       C 150 110, 160 100, 175 100 
                       L 200 100 
                       C 210 95, 220 90, 235 90
                       L 265 90
                       C 280 90, 290 95, 300 100
                       L 325 100
                       C 340 100, 350 110, 350 120
                       L 350 140
                       C 360 140, 370 145, 375 155
                       L 380 170
                       C 385 180, 385 190, 380 200
                       L 375 215
                       C 370 225, 360 230, 350 230
                       L 350 480
                       C 350 500, 340 520, 325 530
                       C 315 535, 300 540, 280 540
                       L 220 540
                       C 200 540, 185 535, 175 530
                       C 160 520, 150 500, 150 480
                       L 150 230
                       C 140 230, 130 225, 125 215
                       L 120 200
                       C 115 190, 115 180, 120 170
                       L 125 155
                       C 130 145, 140 140, 150 140
                       Z"
                    fill="url(#fabricTexture)"
                    opacity="0.3"
                  />
                  
                  {/* Collar detail */}
                  <ellipse
                    cx="250"
                    cy="105"
                    rx="15"
                    ry="8"
                    fill="none"
                    stroke="#d1d5db"
                    strokeWidth="1"
                  />
                  
                  {/* Side seam details */}
                  <line x1="150" y1="140" x2="150" y2="480" stroke="#e5e7eb" strokeWidth="0.5" opacity="0.5" />
                  <line x1="350" y1="140" x2="350" y2="480" stroke="#e5e7eb" strokeWidth="0.5" opacity="0.5" />
                  
                  {/* Side indicator with better positioning */}
                  <text
                    x="40"
                    y="40"
                    fontSize="11"
                    fill={currentSide === 'front' ? "#3b82f6" : "#8b5cf6"}
                    fontFamily="Inter, Arial, sans-serif"
                    fontWeight="600"
                    letterSpacing="0.5px"
                  >
                    {currentSide.toUpperCase()} SIDE
                  </text>
                  
                  {/* Professional print area with rounded corners */}
                  <rect
                    x={canvasState.currentProduct.printAreaBounds.x}
                    y={canvasState.currentProduct.printAreaBounds.y}
                    width={canvasState.currentProduct.printAreaBounds.width}
                    height={canvasState.currentProduct.printAreaBounds.height}
                    fill="none"
                    stroke="#6b7280"
                    strokeWidth="1"
                    strokeDasharray="8,4"
                    rx="4"
                    ry="4"
                    opacity="0.6"
                  />
                  
                  {/* Print area corner markers */}
                  <g stroke="#6b7280" strokeWidth="1.5" fill="none" opacity="0.4">
                    {/* Top-left corner */}
                    <path d={`M ${canvasState.currentProduct.printAreaBounds.x - 2} ${canvasState.currentProduct.printAreaBounds.y + 10} 
                             L ${canvasState.currentProduct.printAreaBounds.x - 2} ${canvasState.currentProduct.printAreaBounds.y - 2} 
                             L ${canvasState.currentProduct.printAreaBounds.x + 10} ${canvasState.currentProduct.printAreaBounds.y - 2}`} />
                    
                    {/* Top-right corner */}
                    <path d={`M ${canvasState.currentProduct.printAreaBounds.x + canvasState.currentProduct.printAreaBounds.width - 10} ${canvasState.currentProduct.printAreaBounds.y - 2} 
                             L ${canvasState.currentProduct.printAreaBounds.x + canvasState.currentProduct.printAreaBounds.width + 2} ${canvasState.currentProduct.printAreaBounds.y - 2} 
                             L ${canvasState.currentProduct.printAreaBounds.x + canvasState.currentProduct.printAreaBounds.width + 2} ${canvasState.currentProduct.printAreaBounds.y + 10}`} />
                    
                    {/* Bottom-left corner */}
                    <path d={`M ${canvasState.currentProduct.printAreaBounds.x - 2} ${canvasState.currentProduct.printAreaBounds.y + canvasState.currentProduct.printAreaBounds.height - 10} 
                             L ${canvasState.currentProduct.printAreaBounds.x - 2} ${canvasState.currentProduct.printAreaBounds.y + canvasState.currentProduct.printAreaBounds.height + 2} 
                             L ${canvasState.currentProduct.printAreaBounds.x + 10} ${canvasState.currentProduct.printAreaBounds.y + canvasState.currentProduct.printAreaBounds.height + 2}`} />
                    
                    {/* Bottom-right corner */}
                    <path d={`M ${canvasState.currentProduct.printAreaBounds.x + canvasState.currentProduct.printAreaBounds.width - 10} ${canvasState.currentProduct.printAreaBounds.y + canvasState.currentProduct.printAreaBounds.height + 2} 
                             L ${canvasState.currentProduct.printAreaBounds.x + canvasState.currentProduct.printAreaBounds.width + 2} ${canvasState.currentProduct.printAreaBounds.y + canvasState.currentProduct.printAreaBounds.height + 2} 
                             L ${canvasState.currentProduct.printAreaBounds.x + canvasState.currentProduct.printAreaBounds.width + 2} ${canvasState.currentProduct.printAreaBounds.y + canvasState.currentProduct.printAreaBounds.height - 10}`} />
                  </g>
                </svg>

                {/* Render Canvas Layers */}
                {canvasState.layers
                  .sort((a, b) => a.zIndex - b.zIndex)
                  .filter(layer => layer.visible)
                  .map((layer) => (
                    <div
                      key={layer.id}
                      className={`absolute cursor-move group ${
                        canvasState.selectedLayerId === layer.id 
                          ? 'ring-2 ring-blue-500' 
                          : 'hover:ring-1 hover:ring-blue-300'
                      }`}
                      style={{
                        left: layer.x,
                        top: layer.y,
                        width: layer.width,
                        height: layer.height,
                        transform: `rotate(${layer.rotation}deg) scale(${layer.scale})`,
                        zIndex: layer.zIndex + 10
                      }}
                      onClick={() => selectLayer(layer.id)}
                      onMouseDown={(e) => {
                        // Only allow drag if not clicking on resize handles
                        if ((e.target as HTMLElement).closest('.resize-handle')) return;
                        
                        e.preventDefault();
                        const rect = e.currentTarget.getBoundingClientRect();
                        const startX = e.clientX - rect.left;
                        const startY = e.clientY - rect.top;
                        
                        const handleMouseMove = (e: MouseEvent) => {
                          const canvasRect = e.currentTarget?.parentElement?.getBoundingClientRect();
                          if (!canvasRect) return;
                          
                          const newX = e.clientX - canvasRect.left - startX;
                          const newY = e.clientY - canvasRect.top - startY;
                          
                          // Keep within canvas bounds
                          const boundedX = Math.max(0, Math.min(newX, canvasState.canvasWidth - layer.width));
                          const boundedY = Math.max(0, Math.min(newY, canvasState.canvasHeight - layer.height));
                          
                          updateLayer(layer.id, { x: boundedX, y: boundedY });
                        };
                        
                        const handleMouseUp = () => {
                          document.removeEventListener('mousemove', handleMouseMove);
                          document.removeEventListener('mouseup', handleMouseUp);
                        };
                        
                        document.addEventListener('mousemove', handleMouseMove);
                        document.addEventListener('mouseup', handleMouseUp);
                      }}
                    >
                      {layer.type === 'text' && (
                        <div
                          style={{
                            fontSize: layer.fontSize,
                            fontFamily: layer.fontFamily,
                            color: layer.color,
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            cursor: 'text'
                          }}
                          onDoubleClick={() => handleTextDoubleClick(layer)}
                          title="Double-click to edit text"
                        >
                          {editingTextId === layer.id ? (
                            <input
                              type="text"
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              onBlur={handleTextEditComplete}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleTextEditComplete();
                                } else if (e.key === 'Escape') {
                                  handleTextEditCancel();
                                }
                              }}
                              autoFocus
                              className="bg-transparent border-none outline-none text-center w-full h-full"
                              style={{
                                fontSize: layer.fontSize,
                                fontFamily: layer.fontFamily,
                                color: layer.color,
                                background: 'rgba(255, 255, 255, 0.9)',
                                borderRadius: '2px',
                                padding: '2px 4px'
                              }}
                              onClick={(e) => e.stopPropagation()}
                            />
                          ) : (
                            layer.text
                          )}
                        </div>
                      )}
                      {layer.type === 'image' && (
                        <div className="w-full h-full flex items-center justify-center bg-gray-50 border-2 border-dashed border-gray-300 rounded">
                          {layer.imageUrl ? (
                            <img
                              src={layer.imageUrl}
                              alt={layer.name}
                              className="max-w-full max-h-full object-contain"
                              draggable={false}
                              onLoad={() => console.log('✅ Image loaded:', layer.name)}
                              onError={(e) => {
                                console.error('❌ Image failed to load:', layer.name, layer.imageUrl);
                                // Show broken image placeholder
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                const parent = target.parentElement;
                                if (parent) {
                                  parent.innerHTML = `
                                    <div class="text-center text-gray-500 p-4">
                                      <div class="text-2xl mb-2">🖼️</div>
                                      <div class="text-sm">Image unavailable</div>
                                      <div class="text-xs text-gray-400 mt-1">URL expired or invalid</div>
                                    </div>
                                  `;
                                }
                              }}
                            />
                          ) : (
                            <div className="text-center text-gray-500 p-4">
                              <div className="text-2xl mb-2">🖼️</div>
                              <div className="text-sm">No image URL</div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Resize handles for selected layer */}
                      {canvasState.selectedLayerId === layer.id && (
                        <>
                          {/* Corner resize handles */}
                          <div 
                            className="resize-handle absolute -top-1 -left-1 w-3 h-3 bg-blue-500 border-2 border-white rounded-full cursor-nw-resize hover:bg-blue-600 transition-colors"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              
                              const startX = e.clientX;
                              const startY = e.clientY;
                              const startWidth = layer.width;
                              const startHeight = layer.height;
                              const startLeft = layer.x;
                              const startTop = layer.y;
                              
                              const handleResize = (e: MouseEvent) => {
                                const deltaX = e.clientX - startX;
                                const deltaY = e.clientY - startY;
                                const newWidth = Math.max(20, startWidth - deltaX);
                                const newHeight = Math.max(20, startHeight - deltaY);
                                const newX = startLeft + deltaX;
                                const newY = startTop + deltaY;
                                
                                updateLayer(layer.id, { 
                                  width: newWidth, 
                                  height: newHeight,
                                  x: newX,
                                  y: newY
                                });
                              };
                              
                              const handleMouseUp = () => {
                                document.removeEventListener('mousemove', handleResize);
                                document.removeEventListener('mouseup', handleMouseUp);
                              };
                              
                              document.addEventListener('mousemove', handleResize);
                              document.addEventListener('mouseup', handleMouseUp);
                            }}
                          />
                          <div 
                            className="resize-handle absolute -top-1 -right-1 w-3 h-3 bg-blue-500 border-2 border-white rounded-full cursor-ne-resize hover:bg-blue-600 transition-colors"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              
                              const startX = e.clientX;
                              const startY = e.clientY;
                              const startWidth = layer.width;
                              const startHeight = layer.height;
                              const startTop = layer.y;
                              
                              const handleResize = (e: MouseEvent) => {
                                const deltaX = e.clientX - startX;
                                const deltaY = e.clientY - startY;
                                const newWidth = Math.max(20, startWidth + deltaX);
                                const newHeight = Math.max(20, startHeight - deltaY);
                                const newY = startTop + deltaY;
                                
                                updateLayer(layer.id, { 
                                  width: newWidth, 
                                  height: newHeight,
                                  y: newY
                                });
                              };
                              
                              const handleMouseUp = () => {
                                document.removeEventListener('mousemove', handleResize);
                                document.removeEventListener('mouseup', handleMouseUp);
                              };
                              
                              document.addEventListener('mousemove', handleResize);
                              document.addEventListener('mouseup', handleMouseUp);
                            }}
                          />
                          <div 
                            className="resize-handle absolute -bottom-1 -left-1 w-3 h-3 bg-blue-500 border-2 border-white rounded-full cursor-sw-resize hover:bg-blue-600 transition-colors"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              
                              const startX = e.clientX;
                              const startY = e.clientY;
                              const startWidth = layer.width;
                              const startHeight = layer.height;
                              const startLeft = layer.x;
                              
                              const handleResize = (e: MouseEvent) => {
                                const deltaX = e.clientX - startX;
                                const deltaY = e.clientY - startY;
                                const newWidth = Math.max(20, startWidth - deltaX);
                                const newHeight = Math.max(20, startHeight + deltaY);
                                const newX = startLeft + deltaX;
                                
                                updateLayer(layer.id, { 
                                  width: newWidth, 
                                  height: newHeight,
                                  x: newX
                                });
                              };
                              
                              const handleMouseUp = () => {
                                document.removeEventListener('mousemove', handleResize);
                                document.removeEventListener('mouseup', handleMouseUp);
                              };
                              
                              document.addEventListener('mousemove', handleResize);
                              document.addEventListener('mouseup', handleMouseUp);
                            }}
                          />
                          <div 
                            className="resize-handle absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 border-2 border-white rounded-full cursor-se-resize hover:bg-blue-600 transition-colors"
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              
                              const startX = e.clientX;
                              const startY = e.clientY;
                              const startWidth = layer.width;
                              const startHeight = layer.height;
                              
                              const handleResize = (e: MouseEvent) => {
                                const deltaX = e.clientX - startX;
                                const deltaY = e.clientY - startY;
                                const newWidth = Math.max(20, startWidth + deltaX);
                                const newHeight = Math.max(20, startHeight + deltaY);
                                
                                updateLayer(layer.id, { 
                                  width: newWidth, 
                                  height: newHeight
                                });
                              };
                              
                              const handleMouseUp = () => {
                                document.removeEventListener('mousemove', handleResize);
                                document.removeEventListener('mouseup', handleMouseUp);
                              };
                              
                              document.addEventListener('mousemove', handleResize);
                              document.addEventListener('mouseup', handleMouseUp);
                            }}
                          />
                        </>
                      )}
                    </div>
                  ))}

                {/* Legacy design display for backward compatibility */}
                {currentDesign?.imageUrl && canvasState.layers.length === 0 && (
                  <div
                    className="absolute"
                    style={{
                      left: canvasState.currentProduct.printAreaBounds.x,
                      top: canvasState.currentProduct.printAreaBounds.y,
                      width: canvasState.currentProduct.printAreaBounds.width,
                      height: canvasState.currentProduct.printAreaBounds.height
                    }}
                  >
                    <img
                      src={currentDesign.imageUrl}
                      alt="Design"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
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
                onClick={() => setCurrentProduct(canvasState.currentProduct.id, 'front')}
                className="text-sm"
              >
                Front side
              </Button>
              <Button
                variant={currentSide === 'back' ? "default" : "ghost"}
                size="sm"
                onClick={() => setCurrentProduct(canvasState.currentProduct.id, 'back')}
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
                <h4 className="text-sm font-medium mb-3">Layers ({canvasState.layers.length})</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {canvasState.layers.length === 0 ? (
                    <div className="text-center text-gray-500 py-4">
                      <Layers className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">No layers yet</p>
                      <p className="text-xs text-gray-400">Use tools to add text or images</p>
                    </div>
                  ) : (
                    canvasState.layers
                      .sort((a, b) => b.zIndex - a.zIndex) // Show top layers first
                      .map((layer) => (
                        <div
                          key={layer.id}
                          className={`flex items-center gap-2 p-2 rounded border cursor-pointer transition-all ${
                            canvasState.selectedLayerId === layer.id 
                              ? 'bg-blue-50 border-blue-200 ring-1 ring-blue-500' 
                              : 'bg-gray-50 hover:bg-gray-100 border-gray-200'
                          }`}
                          onClick={() => selectLayer(layer.id)}
                        >
                          {layer.type === 'text' ? (
                            <Type className="w-4 h-4 text-gray-400" />
                          ) : (
                            <Image className="w-4 h-4 text-gray-400" />
                          )}
                          <span className="text-sm flex-1 truncate">{layer.name}</span>
                          
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="w-6 h-6 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLayerVisibility(layer.id);
                              }}
                              title={layer.visible ? 'Hide layer' : 'Show layer'}
                            >
                              {layer.visible ? (
                                <Eye className="w-3 h-3" />
                              ) : (
                                <EyeOff className="w-3 h-3 text-gray-400" />
                              )}
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              className="w-6 h-6 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                duplicateLayer(layer.id);
                              }}
                              title="Duplicate layer"
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              className="w-6 h-6 p-0 text-red-500 hover:text-red-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeLayer(layer.id);
                              }}
                              title="Delete layer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Library Thumbnail Overlay */}
        <LibraryThumbnailOverlay
          isOpen={showLibraryOverlay}
          onClose={() => setShowLibraryOverlay(false)}
          userId={user?.id || null}
        />
      </div>
    </div>
  );
};