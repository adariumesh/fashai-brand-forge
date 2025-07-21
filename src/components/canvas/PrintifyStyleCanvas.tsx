// Printify-Style Canvas - Phase 1 Integration
// Features: Product templates, print areas, AI image placement

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { PrintifyAPI, type PrintifyProduct } from '@/utils/printifyAPI';
import { optimizedEnhancementService } from '@/lib/optimizedEnhancementService';
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Upload,
  Type,
  Sparkles,
  Palette,
  Layers,
  Download,
  ArrowLeft,
  Settings,
  RefreshCw,
  Image as ImageIcon
} from 'lucide-react';

interface PrintifyStyleCanvasProps {
  aiImageUrl?: string;
  onExport: (exportUrl: string) => void;
  onBack: () => void;
}

interface DesignLayer {
  id: string;
  type: 'image' | 'text';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  visible: boolean;
  zIndex: number;
  imageUrl?: string;
  text?: string;
  fontSize?: number;
  fontColor?: string;
  fontFamily?: string;
}

// Phase 1: Simple product data (t-shirt only)
const PHASE1_PRODUCT = {
  id: 'tshirt-basic',
  name: 'Unisex Ultra Cotton T-Shirt',
  type: 'T-Shirt',
  printArea: {
    x: 120,
    y: 80,
    width: 160,
    height: 200
  },
  colors: [
    { name: 'White', hex: '#FFFFFF' },
    { name: 'Black', hex: '#000000' },
    { name: 'Navy', hex: '#1F2937' },
    { name: 'Red', hex: '#DC2626' }
  ],
  defaultZoomLevel: 100,
  availableSides: ['front', 'back'] as const
};

export const PrintifyStyleCanvas: React.FC<PrintifyStyleCanvasProps> = ({
  aiImageUrl,
  onExport,
  onBack
}) => {
  const [selectedSide, setSelectedSide] = useState<'front' | 'back'>('front');
  const [selectedColor, setSelectedColor] = useState('#FFFFFF');
  const [zoom, setZoom] = useState(100);
  const [layers, setLayers] = useState<DesignLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [showLayers, setShowLayers] = useState(true);
  const [activeTool, setActiveTool] = useState<'upload' | 'ai' | 'text' | 'graphics' | 'gallery'>('ai');
  const [userDesigns, setUserDesigns] = useState<any[]>([]);
  const [isLoadingGallery, setIsLoadingGallery] = useState(false);
  const [availableProducts, setAvailableProducts] = useState<PrintifyProduct[]>([]);
  const [currentProduct, setCurrentProduct] = useState<PrintifyProduct | null>(null);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhancementProgress, setEnhancementProgress] = useState(0);

  // Phase 1: Auto-add AI generated image when provided
  useEffect(() => {
    if (aiImageUrl && layers.length === 0) {
      const aiLayer: DesignLayer = {
        id: `ai-image-${Date.now()}`,
        type: 'image',
        x: PHASE1_PRODUCT.printArea.x + 40,
        y: PHASE1_PRODUCT.printArea.y + 60,
        width: 80,
        height: 80,
        rotation: 0,
        visible: true,
        zIndex: 0,
        imageUrl: aiImageUrl
      };
      setLayers([aiLayer]);
      setSelectedLayerId(aiLayer.id);
    }
  }, [aiImageUrl, layers.length]);

  // Load user designs when gallery tool is selected
  const loadUserDesigns = async () => {
    if (activeTool !== 'gallery') return;
    
    setIsLoadingGallery(true);
    try {
      const { data, error } = await supabase
        .from('designs')
        .select('id, prompt, asset_url, created_at')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error loading user designs:', error);
        return;
      }

      setUserDesigns(data || []);
    } catch (error) {
      console.error('Error loading gallery:', error);
    } finally {
      setIsLoadingGallery(false);
    }
  };

  // Load designs when gallery tool is activated
  useEffect(() => {
    if (activeTool === 'gallery') {
      loadUserDesigns();
    }
  }, [activeTool]);

  // Load products from Printify API on component mount
  const loadProducts = async () => {
    setIsLoadingProducts(true);
    try {
      const allProducts = await PrintifyAPI.getCompleteCatalog();
      
      // Filter to get our MVP 3 products: T-shirt, Hoodie, Mug
      const mvpProducts = allProducts.filter(product => {
        const title = product.title.toLowerCase();
        return (
          (title.includes('t-shirt') || title.includes('tee')) && title.includes('unisex') ||
          title.includes('hoodie') && title.includes('unisex') ||
          title.includes('mug') && title.includes('white')
        );
      }).slice(0, 3); // Limit to 3 products for MVP

      setAvailableProducts(mvpProducts);
      if (mvpProducts.length > 0) {
        setCurrentProduct(mvpProducts[0]); // Default to first product
      }
    } catch (error) {
      console.error('Error loading products:', error);
      // Keep using fallback product if API fails
    } finally {
      setIsLoadingProducts(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Add design from gallery to canvas
  const addDesignFromGallery = (design: any) => {
    const newLayer: DesignLayer = {
      id: `gallery-image-${Date.now()}`,
      type: 'image',
      x: PHASE1_PRODUCT.printArea.x + 40,
      y: PHASE1_PRODUCT.printArea.y + 60,
      width: 80,
      height: 80,
      rotation: 0,
      visible: true,
      zIndex: layers.length,
      imageUrl: design.asset_url
    };
    
    setLayers(prevLayers => [...prevLayers, newLayer]);
    setSelectedLayerId(newLayer.id);
  };

  const handleZoomIn = () => setZoom(Math.min(zoom + 10, 200));
  const handleZoomOut = () => setZoom(Math.max(zoom - 10, 50));
  const handleResetZoom = () => setZoom(100);

  const handleExport = async () => {
    // Phase 1: High-resolution export with 4K enhancement
    try {
      setIsEnhancing(true);
      setEnhancementProgress(0);

      // Get the SVG element
      const svgElement = document.querySelector('svg[viewBox="0 0 400 400"]') as SVGSVGElement;
      if (!svgElement) return;

      // Create a new canvas for initial export
      const canvas = document.createElement('canvas');
      canvas.width = 2000;  // Higher initial resolution
      canvas.height = 2000;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) return;
      
      setEnhancementProgress(20);
      
      // Set white background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Scale factor for high-res export
      const scale = canvas.width / 400;

      // Draw product outline (simplified)
      ctx.fillStyle = selectedColor;
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 4;
      
      // Simple t-shirt shape (rectangular approximation for MVP)
      const shirtX = 120 * scale;
      const shirtY = 40 * scale;
      const shirtWidth = 160 * scale;
      const shirtHeight = 320 * scale;
      
      ctx.fillRect(shirtX, shirtY, shirtWidth, shirtHeight);
      ctx.strokeRect(shirtX, shirtY, shirtWidth, shirtHeight);

      setEnhancementProgress(40);

      // Draw each visible layer
      for (const layer of layers) {
        if (!layer.visible || layer.type !== 'image' || !layer.imageUrl) continue;
        
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Failed to load image'));
            img.src = layer.imageUrl!;
          });
          
          // Draw the image with layer positioning and scaling
          ctx.drawImage(
            img,
            layer.x * scale,
            layer.y * scale,
            layer.width * scale,
            layer.height * scale
          );
        } catch (imageError) {
          console.warn('Failed to load layer image:', layer.imageUrl, imageError);
        }
      }
      
      setEnhancementProgress(60);
      
      // Convert to initial export URL
      const initialExportUrl = canvas.toDataURL('image/png', 1.0);
      
      // Phase 1: 4K Enhancement Pipeline
      console.log('🚀 Starting 4K enhancement pipeline...');
      
      const enhancementResult = await optimizedEnhancementService.enhance4K(
        initialExportUrl,
        {
          quality: 'high',
          scaleFactor: 4,
          userId: 'anonymous'
        },
        (progress) => {
          setEnhancementProgress(60 + (progress.progress * 0.3)); // 60-90%
        },
        90000 // 90 second timeout
      );
      
      setEnhancementProgress(90);
      
      // Use enhanced image if available, otherwise fall back to original
      const finalExportUrl = enhancementResult.success && enhancementResult.enhancedImageUrl
        ? enhancementResult.enhancedImageUrl
        : initialExportUrl;
      
      // Log Phase 1 performance metrics
      if (enhancementResult.success) {
        console.log(`✅ 4K Enhancement completed in ${enhancementResult.processingTime}ms`);
        console.log(`🎯 Phase 1 Status: ${enhancementResult.processingTime < 90000 ? 'SUCCESS' : 'WARNING - Exceeds 90s'}`);
      } else {
        console.warn('⚠️ 4K Enhancement failed, using fallback:', enhancementResult.error);
      }
      
      setEnhancementProgress(100);
      
      // Create download link
      const link = document.createElement('a');
      link.download = `design-4k-${Date.now()}.png`;
      link.href = finalExportUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Also call the callback
      onExport(finalExportUrl);
      
      // Show success message with enhancement info
      if (enhancementResult.success) {
        alert(`Export complete! 4K enhanced in ${(enhancementResult.processingTime / 1000).toFixed(1)}s`);
      } else {
        alert('Export complete! (4K enhancement unavailable, using high-res fallback)');
      }
      
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setIsEnhancing(false);
      setEnhancementProgress(0);
    }
  };

  const updateLayer = (layerId: string, updates: Partial<DesignLayer>) => {
    setLayers(layers.map(layer => 
      layer.id === layerId ? { ...layer, ...updates } : layer
    ));
  };

  const deleteSelectedLayer = () => {
    if (selectedLayerId) {
      setLayers(layers.filter(layer => layer.id !== selectedLayerId));
      setSelectedLayerId(null);
    }
  };

  // Handle mouse down for dragging
  const handleMouseDown = (e: React.MouseEvent, layerId: string) => {
    e.stopPropagation();
    setSelectedLayerId(layerId);
    setIsDragging(true);
    
    const svg = e.currentTarget.closest('svg') as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const scaleX = 400 / rect.width * (zoom / 100);
    const scaleY = 400 / rect.height * (zoom / 100);
    
    setDragStart({
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    });
  };

  // Handle mouse move for dragging
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !selectedLayerId) return;
    
    const svg = e.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const scaleX = 400 / rect.width * (zoom / 100);
    const scaleY = 400 / rect.height * (zoom / 100);
    
    const currentX = (e.clientX - rect.left) * scaleX;
    const currentY = (e.clientY - rect.top) * scaleY;
    
    const deltaX = currentX - dragStart.x;
    const deltaY = currentY - dragStart.y;
    
    const layer = layers.find(l => l.id === selectedLayerId);
    if (layer) {
      updateLayer(selectedLayerId, {
        x: Math.max(0, Math.min(400 - layer.width, layer.x + deltaX)),
        y: Math.max(0, Math.min(400 - layer.height, layer.y + deltaY))
      });
    }
    
    setDragStart({ x: currentX, y: currentY });
  };

  // Handle mouse up
  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
  };

  // Handle resize corner drag
  const handleResizeMouseDown = (e: React.MouseEvent, layerId: string) => {
    e.stopPropagation();
    setSelectedLayerId(layerId);
    setIsResizing(true);
    
    const layer = layers.find(l => l.id === layerId);
    if (layer) {
      setResizeStart({
        x: e.clientX,
        y: e.clientY,
        width: layer.width,
        height: layer.height
      });
    }
  };

  // Handle resize mouse move
  const handleResizeMove = (e: React.MouseEvent) => {
    if (!isResizing || !selectedLayerId) return;
    
    const deltaX = e.clientX - resizeStart.x;
    const deltaY = e.clientY - resizeStart.y;
    
    const newWidth = Math.max(20, Math.min(200, resizeStart.width + deltaX / 2));
    const newHeight = Math.max(20, Math.min(200, resizeStart.height + deltaY / 2));
    
    updateLayer(selectedLayerId, {
      width: newWidth,
      height: newHeight
    });
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Top Navigation */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button onClick={onBack} variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h1 className="text-lg font-semibold">Canvas Editor</h1>
          <Badge variant="outline">Phase 1</Badge>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button onClick={() => setShowLayers(!showLayers)} variant="outline" size="sm">
            <Layers className="w-4 h-4 mr-2" />
            Layers
          </Button>
          <Button 
            onClick={handleExport} 
            size="sm" 
            disabled={isEnhancing}
            className={isEnhancing ? 'cursor-not-allowed opacity-75' : ''}
          >
            {isEnhancing ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Enhancing {enhancementProgress.toFixed(0)}%
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Export 4K
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4 space-y-4">
          <button 
            onClick={() => setActiveTool('upload')}
            className={`p-3 rounded-lg transition-colors ${
              activeTool === 'upload' ? 'bg-blue-50 text-blue-600' : 'hover:bg-gray-100 text-gray-600'
            }`} 
            title="Upload"
          >
            <Upload className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setActiveTool('ai')}
            className={`p-3 rounded-lg transition-colors ${
              activeTool === 'ai' ? 'bg-blue-50 text-blue-600' : 'hover:bg-gray-100 text-gray-600'
            }`} 
            title="AI Generated"
          >
            <Sparkles className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setActiveTool('text')}
            className={`p-3 rounded-lg transition-colors ${
              activeTool === 'text' ? 'bg-blue-50 text-blue-600' : 'hover:bg-gray-100 text-gray-600'
            }`} 
            title="Add Text"
          >
            <Type className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setActiveTool('graphics')}
            className={`p-3 rounded-lg transition-colors ${
              activeTool === 'graphics' ? 'bg-blue-50 text-blue-600' : 'hover:bg-gray-100 text-gray-600'
            }`} 
            title="Graphics"
          >
            <Palette className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setActiveTool('gallery')}
            className={`p-3 rounded-lg transition-colors ${
              activeTool === 'gallery' ? 'bg-blue-50 text-blue-600' : 'hover:bg-gray-100 text-gray-600'
            }`} 
            title="My Designs Gallery"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Product Information Panel */}
        <div className="w-80 bg-white border-r border-gray-200 p-4 overflow-y-auto">
          <div className="space-y-4">
            {/* Product Selector */}
            {availableProducts.length > 1 && (
              <div>
                <h3 className="text-sm font-medium text-gray-900 mb-2">Select Product</h3>
                <div className="space-y-2">
                  {availableProducts.map((product) => (
                    <button
                      key={product.id}
                      onClick={() => setCurrentProduct(product)}
                      className={`w-full p-2 text-left rounded-lg border transition-colors ${
                        currentProduct?.id === product.id 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="text-sm font-medium truncate">{product.title}</div>
                      <div className="text-xs text-gray-500">
                        {product.tags.slice(0, 2).join(', ')}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Current Product Information */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-2">Product Information</h3>
              {isLoadingProducts ? (
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="animate-pulse">
                    <div className="h-4 bg-gray-300 rounded mb-2"></div>
                    <div className="h-3 bg-gray-300 rounded mb-1"></div>
                    <div className="h-3 bg-gray-300 rounded"></div>
                  </div>
                </div>
              ) : currentProduct ? (
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center text-lg">
                      {currentProduct.title.toLowerCase().includes('mug') ? '☕' : 
                       currentProduct.title.toLowerCase().includes('hoodie') ? '👕' : '👔'}
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">{currentProduct.title}</h4>
                      <p className="text-xs text-gray-500">Printify Product ID: {currentProduct.id}</p>
                    </div>
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="text-xs text-gray-600">
                      <div>Available variants: {currentProduct.variants.length}</div>
                      <div>Print areas: {currentProduct.print_areas.length}</div>
                      {currentProduct.print_areas.length > 0 && (
                        <div>Print size: {currentProduct.print_areas[0].placeholders[0]?.width || 'N/A'} × {currentProduct.print_areas[0].placeholders[0]?.height || 'N/A'} px</div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                      👕
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">{PHASE1_PRODUCT.name}</h4>
                      <p className="text-xs text-gray-500">Fallback Product</p>
                    </div>
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="text-xs text-gray-600">
                      <div>Production cost: USD 12.58-15.66</div>
                      <div>Print area size: 4494 × 5100 px</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Colors */}
            <div>
              <h3 className="text-sm font-medium text-gray-900 mb-2">Colors</h3>
              <div className="flex space-x-2 flex-wrap gap-2">
                {currentProduct && PrintifyAPI.getAvailableColors(currentProduct).length > 0 ? (
                  PrintifyAPI.getAvailableColors(currentProduct).slice(0, 8).map((colorName, index) => {
                    // Simple color mapping for common color names
                    const colorHex = colorName.toLowerCase().includes('white') ? '#FFFFFF' :
                                   colorName.toLowerCase().includes('black') ? '#000000' :
                                   colorName.toLowerCase().includes('navy') ? '#1F2937' :
                                   colorName.toLowerCase().includes('red') ? '#DC2626' :
                                   colorName.toLowerCase().includes('blue') ? '#2563EB' :
                                   colorName.toLowerCase().includes('gray') ? '#6B7280' :
                                   '#9CA3AF';
                    
                    return (
                      <button
                        key={`${colorName}-${index}`}
                        onClick={() => setSelectedColor(colorHex)}
                        className={`w-8 h-8 rounded-full border-2 ${
                          selectedColor === colorHex ? 'border-blue-500' : 'border-gray-300'
                        }`}
                        style={{ backgroundColor: colorHex }}
                        title={colorName}
                      />
                    );
                  })
                ) : (
                  // Fallback colors
                  PHASE1_PRODUCT.colors.map((color) => (
                    <button
                      key={color.hex}
                      onClick={() => setSelectedColor(color.hex)}
                      className={`w-8 h-8 rounded-full border-2 ${
                        selectedColor === color.hex ? 'border-blue-500' : 'border-gray-300'
                      }`}
                      style={{ backgroundColor: color.hex }}
                      title={color.name}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Canvas Area */}
        <div className="flex-1 bg-gray-50 relative overflow-hidden flex items-center justify-center">
          <div className="relative" style={{ transform: `scale(${zoom / 100})` }}>
            <svg
              width="400"
              height="400"
              viewBox="0 0 400 400"
              className="border border-gray-300 bg-white rounded-lg shadow-lg"
              onMouseMove={isDragging ? handleMouseMove : isResizing ? handleResizeMove : undefined}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              {/* Product Template (T-Shirt Outline) */}
              <defs>
                <style>
                  {`.product-outline { fill: none; stroke: #374151; stroke-width: 1; }
                   .print-area { fill: none; stroke: #9CA3AF; stroke-width: 1; stroke-dasharray: 4,4; }`}
                </style>
              </defs>
              
              {/* T-Shirt SVG Path */}
              <path
                d="M120 60 L120 40 Q120 20 140 20 L160 20 Q160 10 180 10 L220 10 Q240 10 240 20 L260 20 Q280 20 280 40 L280 60 L300 80 L300 120 L280 120 L280 360 Q280 380 260 380 L140 380 Q120 380 120 360 L120 120 L100 120 L100 80 L120 60 Z"
                className="product-outline"
                fill={selectedColor}
                stroke="#374151"
                strokeWidth="2"
              />
              
              {/* Print Area */}
              <rect
                x={currentProduct && currentProduct.print_areas.length > 0 ? 
                   (currentProduct.print_areas[0].placeholders[0]?.width || PHASE1_PRODUCT.printArea.width) / 20 : 
                   PHASE1_PRODUCT.printArea.x}
                y={currentProduct && currentProduct.print_areas.length > 0 ? 
                   (currentProduct.print_areas[0].placeholders[0]?.height || PHASE1_PRODUCT.printArea.height) / 25 : 
                   PHASE1_PRODUCT.printArea.y}
                width={currentProduct && currentProduct.print_areas.length > 0 ? 
                       Math.min((currentProduct.print_areas[0].placeholders[0]?.width || 3000) / 20, 160) : 
                       PHASE1_PRODUCT.printArea.width}
                height={currentProduct && currentProduct.print_areas.length > 0 ? 
                        Math.min((currentProduct.print_areas[0].placeholders[0]?.height || 3000) / 20, 200) : 
                        PHASE1_PRODUCT.printArea.height}
                className="print-area"
              />
              
              {/* Render Layers */}
              {layers.map((layer) => {
                if (!layer.visible) return null;
                
                const isSelected = selectedLayerId === layer.id;
                
                if (layer.type === 'image' && layer.imageUrl) {
                  return (
                    <g key={layer.id}>
                      <image
                        href={layer.imageUrl}
                        x={layer.x}
                        y={layer.y}
                        width={layer.width}
                        height={layer.height}
                        transform={`rotate(${layer.rotation} ${layer.x + layer.width/2} ${layer.y + layer.height/2})`}
                        className="cursor-move"
                        onMouseDown={(e) => handleMouseDown(e, layer.id)}
                      />
                      {isSelected && (
                        <>
                          {/* Selection border */}
                          <rect
                            x={layer.x - 2}
                            y={layer.y - 2}
                            width={layer.width + 4}
                            height={layer.height + 4}
                            fill="none"
                            stroke="#3B82F6"
                            strokeWidth="2"
                            strokeDasharray="5,5"
                          />
                          
                          {/* Resize handles */}
                          <circle
                            cx={layer.x + layer.width}
                            cy={layer.y + layer.height}
                            r="4"
                            fill="#3B82F6"
                            className="cursor-nw-resize"
                            onMouseDown={(e) => handleResizeMouseDown(e, layer.id)}
                          />
                          
                          {/* Delete button */}
                          <circle
                            cx={layer.x + layer.width}
                            cy={layer.y - 8}
                            r="8"
                            fill="#EF4444"
                            className="cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSelectedLayer();
                            }}
                          />
                          <text
                            x={layer.x + layer.width}
                            y={layer.y - 8}
                            textAnchor="middle"
                            dy=".3em"
                            fontSize="10"
                            fill="white"
                            className="cursor-pointer pointer-events-none"
                          >
                            ×
                          </text>
                        </>
                      )}
                    </g>
                  );
                }
                
                return null;
              })}
            </svg>
          </div>

          {/* Zoom Controls */}
          <div className="absolute bottom-4 left-4 flex space-x-2">
            <Button size="sm" variant="outline" onClick={handleZoomOut}>
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={handleResetZoom}>
              {zoom}%
            </Button>
            <Button size="sm" variant="outline" onClick={handleZoomIn}>
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>

          {/* Side Toggle */}
          <div className="absolute bottom-4 right-4 flex space-x-2">
            <Button
              size="sm"
              variant={selectedSide === 'front' ? 'default' : 'outline'}
              onClick={() => setSelectedSide('front')}
            >
              Front side
            </Button>
            <Button
              size="sm"
              variant={selectedSide === 'back' ? 'default' : 'outline'}
              onClick={() => setSelectedSide('back')}
            >
              Back side
            </Button>
          </div>
        </div>

        {/* Right Sidebar - Layers Panel or Gallery Panel */}
        {showLayers && (
          <div className="w-80 bg-white border-l border-gray-200 p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-gray-900">
                {activeTool === 'gallery' ? 'My Designs Gallery' : 'Variants and Layers'}
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setShowLayers(false)}>
                ×
              </Button>
            </div>
            
            {activeTool === 'gallery' ? (
              // Gallery Panel
              <div className="space-y-3">
                <div className="text-xs text-gray-500 mb-2">Click any design to add it to canvas</div>
                
                {isLoadingGallery ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="text-sm text-gray-500 mt-2">Loading your designs...</p>
                  </div>
                ) : userDesigns.length === 0 ? (
                  <div className="text-xs text-gray-500 text-center py-8">
                    No saved designs yet.<br />
                    Generate some designs first!
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {userDesigns.map((design) => (
                      <div
                        key={design.id}
                        className="cursor-pointer group"
                        onClick={() => addDesignFromGallery(design)}
                      >
                        <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden border-2 border-transparent group-hover:border-blue-500 transition-colors">
                          <img
                            src={design.asset_url}
                            alt={design.prompt}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              // Fallback for broken images
                              e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2Y3ZjdmNyIvPjx0ZXh0IHg9IjUwIiB5PSI1MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMiIgZmlsbD0iIzk5OTk5OSI+SW1hZ2U8L3RleHQ+PC9zdmc+';
                            }}
                          />
                        </div>
                        <p className="text-xs text-gray-600 mt-1 truncate" title={design.prompt}>
                          {design.prompt}
                        </p>
                        <p className="text-xs text-gray-400">
                          {new Date(design.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              // Layers Panel (default)
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-gray-700">Layers</h4>
                
                {layers.length === 0 ? (
                  <div className="text-xs text-gray-500 text-center py-8">
                    No layers yet
                  </div>
                ) : (
                  <div className="space-y-2">
                    {layers.map((layer) => (
                      <div
                        key={layer.id}
                        className={`p-2 rounded border cursor-pointer ${
                          selectedLayerId === layer.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                        }`}
                        onClick={() => setSelectedLayerId(layer.id)}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm">
                            {layer.type === 'image' ? '🖼️ Design Image' : '📝 Text Layer'}
                          </span>
                          <button
                            onClick={deleteSelectedLayer}
                            className="text-red-500 hover:text-red-700"
                            title="Delete layer"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};