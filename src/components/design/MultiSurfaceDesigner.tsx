import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  Layers, 
  Copy, 
  Eye, 
  EyeOff, 
  RotateCw, 
  FlipHorizontal, 
  FlipVertical, 
  Move, 
  ZoomIn, 
  ZoomOut,
  Grid,
  Palette,
  Type,
  Image,
  Square,
  Circle,
  Settings,
  Save,
  Download,
  Share2,
  Undo,
  Redo,
  Lock,
  Unlock,
  Trash2,
  Plus,
  Minus
} from 'lucide-react';

interface DesignElement {
  id: string;
  type: 'text' | 'image' | 'shape';
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  style: Record<string, unknown>;
}

interface Surface {
  id: string;
  name: string;
  displayName: string;
  elements: DesignElement[];
  dimensions: {
    width: number;
    height: number;
    printAreaX: number;
    printAreaY: number;
    printAreaWidth: number;
    printAreaHeight: number;
  };
  previewImage: string;
  isVisible: boolean;
}

interface MultiSurfaceDesignerProps {
  productId: string;
  productType: 'tshirt' | 'hoodie' | 'mug' | 'poster' | 'sticker' | 'hat';
  onDesignChange?: (surfaces: Surface[]) => void;
  onSave?: (designData: Record<string, unknown>) => void;
  initialDesign?: Record<string, unknown>;
}

export const MultiSurfaceDesigner: React.FC<MultiSurfaceDesignerProps> = ({
  productId,
  productType,
  onDesignChange,
  onSave,
  initialDesign
}) => {
  const { toast } = useToast();

  // State management
  const [surfaces, setSurfaces] = useState<Surface[]>([]);
  const [activeSurface, setActiveSurface] = useState<string>('front');
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [history, setHistory] = useState<Surface[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showLayersPanel, setShowLayersPanel] = useState(true);

  // Initialize surfaces based on product type
  useEffect(() => {
    const initializeSurfaces = () => {
      const defaultSurfaces: Surface[] = [];

      // Common surfaces for most products
      if (['tshirt', 'hoodie'].includes(productType)) {
        defaultSurfaces.push(
          {
            id: 'front',
            name: 'front',
            displayName: 'Front',
            elements: [],
            dimensions: {
              width: 400,
              height: 500,
              printAreaX: 50,
              printAreaY: 100,
              printAreaWidth: 300,
              printAreaHeight: 350
            },
            previewImage: '/mockups/tshirt-front-template.png',
            isVisible: true
          },
          {
            id: 'back',
            name: 'back', 
            displayName: 'Back',
            elements: [],
            dimensions: {
              width: 400,
              height: 500,
              printAreaX: 50,
              printAreaY: 100,
              printAreaWidth: 300,
              printAreaHeight: 350
            },
            previewImage: '/mockups/tshirt-back-template.png',
            isVisible: true
          }
        );
      }

      if (productType === 'mug') {
        defaultSurfaces.push(
          {
            id: 'wrap',
            name: 'wrap',
            displayName: 'Wrap Around',
            elements: [],
            dimensions: {
              width: 600,
              height: 300,
              printAreaX: 50,
              printAreaY: 50,
              printAreaWidth: 500,
              printAreaHeight: 200
            },
            previewImage: '/mockups/mug-wrap-template.png',
            isVisible: true
          }
        );
      }

      if (productType === 'hat') {
        defaultSurfaces.push(
          {
            id: 'front',
            name: 'front',
            displayName: 'Front',
            elements: [],
            dimensions: {
              width: 300,
              height: 200,
              printAreaX: 50,
              printAreaY: 50,
              printAreaWidth: 200,
              printAreaHeight: 100
            },
            previewImage: '/mockups/hat-front-template.png',
            isVisible: true
          },
          {
            id: 'side',
            name: 'side',
            displayName: 'Side',
            elements: [],
            dimensions: {
              width: 200,
              height: 200,
              printAreaX: 25,
              printAreaY: 50,
              printAreaWidth: 150,
              printAreaHeight: 100
            },
            previewImage: '/mockups/hat-side-template.png',
            isVisible: true
          }
        );
      }

      // Add tags/labels for applicable products
      if (['tshirt', 'hoodie'].includes(productType)) {
        defaultSurfaces.push({
          id: 'tag',
          name: 'tag',
          displayName: 'Tag/Label',
          elements: [],
          dimensions: {
            width: 150,
            height: 50,
            printAreaX: 10,
            printAreaY: 10,
            printAreaWidth: 130,
            printAreaHeight: 30
          },
          previewImage: '/mockups/tag-template.png',
          isVisible: true
        });
      }

      setSurfaces(defaultSurfaces);
      if (defaultSurfaces.length > 0) {
        setActiveSurface(defaultSurfaces[0].id);
      }

      // Initialize history
      setHistory([defaultSurfaces]);
      setHistoryIndex(0);
    };

    initializeSurfaces();
  }, [productType]);

  // Load initial design if provided
  useEffect(() => {
    if (initialDesign && initialDesign.surfaces) {
      setSurfaces(initialDesign.surfaces as Surface[]);
      if ((initialDesign.surfaces as Surface[]).length > 0) {
        setActiveSurface((initialDesign.surfaces as Surface[])[0].id);
      }
    }
  }, [initialDesign]);

  // Save to history when surfaces change
  const saveToHistory = (newSurfaces: Surface[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push([...newSurfaces]);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    
    // Limit history to 50 states
    if (newHistory.length > 50) {
      newHistory.shift();
      setHistoryIndex(newHistory.length - 1);
    }
  };

  const getCurrentSurface = () => {
    return surfaces.find(s => s.id === activeSurface);
  };

  const updateCurrentSurface = (updater: (surface: Surface) => Surface) => {
    const newSurfaces = surfaces.map(surface => 
      surface.id === activeSurface ? updater(surface) : surface
    );
    setSurfaces(newSurfaces);
    saveToHistory(newSurfaces);
    
    if (onDesignChange) {
      onDesignChange(newSurfaces);
    }
  };

  const addElement = (type: 'text' | 'image' | 'shape', content: string = '') => {
    const newElement: DesignElement = {
      id: `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      content: content || (type === 'text' ? 'Your text here' : type === 'shape' ? 'rectangle' : ''),
      x: 50,
      y: 50,
      width: type === 'text' ? 200 : 100,
      height: type === 'text' ? 40 : 100,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: Date.now(),
      style: {
        fontSize: type === 'text' ? 24 : undefined,
        fontFamily: type === 'text' ? 'Arial' : undefined,
        fill: type === 'text' ? '#000000' : type === 'shape' ? '#ff0000' : undefined,
        stroke: type === 'shape' ? '#000000' : undefined,
        strokeWidth: type === 'shape' ? 2 : undefined
      }
    };

    updateCurrentSurface(surface => ({
      ...surface,
      elements: [...surface.elements, newElement]
    }));

    setSelectedElement(newElement.id);
    
    toast({
      title: "Element Added",
      description: `${type.charAt(0).toUpperCase() + type.slice(1)} element added to ${activeSurface} surface`,
      duration: 2000
    });
  };

  const deleteElement = (elementId: string) => {
    updateCurrentSurface(surface => ({
      ...surface,
      elements: surface.elements.filter(el => el.id !== elementId)
    }));
    
    if (selectedElement === elementId) {
      setSelectedElement(null);
    }
  };

  const duplicateElement = (elementId: string) => {
    const currentSurface = getCurrentSurface();
    const element = currentSurface?.elements.find(el => el.id === elementId);
    
    if (element) {
      const newElement: DesignElement = {
        ...element,
        id: `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        x: element.x + 20,
        y: element.y + 20,
        zIndex: Date.now()
      };
      
      updateCurrentSurface(surface => ({
        ...surface,
        elements: [...surface.elements, newElement]
      }));
      
      setSelectedElement(newElement.id);
    }
  };

  const toggleElementVisibility = (elementId: string) => {
    updateCurrentSurface(surface => ({
      ...surface,
      elements: surface.elements.map(el => 
        el.id === elementId ? { ...el, visible: !el.visible } : el
      )
    }));
  };

  const toggleElementLock = (elementId: string) => {
    updateCurrentSurface(surface => ({
      ...surface,
      elements: surface.elements.map(el => 
        el.id === elementId ? { ...el, locked: !el.locked } : el
      )
    }));
  };

  const copyElementToSurface = (elementId: string, targetSurfaceId: string) => {
    const currentSurface = getCurrentSurface();
    const element = currentSurface?.elements.find(el => el.id === elementId);
    
    if (element) {
      const newElement: DesignElement = {
        ...element,
        id: `element-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        zIndex: Date.now()
      };
      
      const newSurfaces = surfaces.map(surface => 
        surface.id === targetSurfaceId 
          ? { ...surface, elements: [...surface.elements, newElement] }
          : surface
      );
      
      setSurfaces(newSurfaces);
      saveToHistory(newSurfaces);
      
      toast({
        title: "Element Copied",
        description: `Element copied to ${targetSurfaceId} surface`,
        duration: 2000
      });
    }
  };

  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setSurfaces(history[historyIndex - 1]);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setSurfaces(history[historyIndex + 1]);
    }
  };

  const handleSave = () => {
    const designData = {
      surfaces,
      productId,
      productType,
      createdAt: new Date().toISOString(),
      version: '1.0'
    };
    
    if (onSave) {
      onSave(designData);
    }
    
    toast({
      title: "Design Saved",
      description: "Your multi-surface design has been saved successfully",
      duration: 3000
    });
  };

  const currentSurface = getCurrentSurface();

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Sidebar - Tools */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Layers className="w-5 h-5" />
            Multi-Surface Designer
          </h2>
          <p className="text-sm text-gray-600">{productType} design</p>
        </div>

        {/* Surface Tabs */}
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-sm font-medium mb-3">Surfaces</h3>
          <div className="space-y-2">
            {surfaces.map((surface) => (
              <button
                key={surface.id}
                onClick={() => setActiveSurface(surface.id)}
                className={`w-full text-left p-2 rounded-lg transition-colors ${
                  activeSurface === surface.id
                    ? 'bg-blue-100 text-blue-900 border border-blue-200'
                    : 'hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{surface.displayName}</span>
                  <Badge variant="outline" className="text-xs">
                    {surface.elements.length}
                  </Badge>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Quick Tools */}
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-sm font-medium mb-3">Add Elements</h3>
          <div className="grid grid-cols-3 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => addElement('text')}
              className="flex flex-col items-center gap-1 h-auto py-2"
            >
              <Type className="w-4 h-4" />
              <span className="text-xs">Text</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => addElement('image')}
              className="flex flex-col items-center gap-1 h-auto py-2"
            >
              <Image className="w-4 h-4" />
              <span className="text-xs">Image</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => addElement('shape', 'rectangle')}
              className="flex flex-col items-center gap-1 h-auto py-2"
            >
              <Square className="w-4 h-4" />
              <span className="text-xs">Shape</span>
            </Button>
          </div>
        </div>

        {/* Layers Panel */}
        {showLayersPanel && (
          <div className="flex-1 p-4 overflow-y-auto">
            <h3 className="text-sm font-medium mb-3">Layers</h3>
            <div className="space-y-1">
              {currentSurface?.elements
                .sort((a, b) => b.zIndex - a.zIndex)
                .map((element) => (
                <div
                  key={element.id}
                  className={`p-2 rounded border text-sm ${
                    selectedElement === element.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedElement(element.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {element.type === 'text' && <Type className="w-3 h-3" />}
                      {element.type === 'image' && <Image className="w-3 h-3" />}
                      {element.type === 'shape' && <Square className="w-3 h-3" />}
                      <span className="font-medium truncate">
                        {element.type === 'text' 
                          ? element.content.slice(0, 15) + (element.content.length > 15 ? '...' : '')
                          : `${element.type} ${element.id.slice(-4)}`
                        }
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleElementVisibility(element.id);
                        }}
                        className="p-1 hover:bg-gray-200 rounded"
                      >
                        {element.visible ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3 text-gray-400" />
                        )}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleElementLock(element.id);
                        }}
                        className="p-1 hover:bg-gray-200 rounded"
                      >
                        {element.locked ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Unlock className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {(!currentSurface?.elements || currentSurface.elements.length === 0) && (
                <div className="text-center text-gray-500 py-8">
                  <Layers className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No elements on this surface</p>
                  <p className="text-xs">Add text, images, or shapes to get started</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Toolbar */}
        <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={undo}
              disabled={historyIndex <= 0}
            >
              <Undo className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={redo}
              disabled={historyIndex >= history.length - 1}
            >
              <Redo className="w-4 h-4" />
            </Button>
            
            <div className="w-px h-6 bg-gray-300 mx-2" />
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoom(Math.max(25, zoom - 25))}
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium min-w-[60px] text-center">
              {zoom}%
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoom(Math.min(200, zoom + 25))}
            >
              <ZoomIn className="w-4 h-4" />
            </Button>
            
            <div className="w-px h-6 bg-gray-300 mx-2" />
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowGrid(!showGrid)}
              className={showGrid ? 'bg-blue-50 text-blue-700' : ''}
            >
              <Grid className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPreviewMode(!isPreviewMode)}
            >
              <Eye className="w-4 h-4 mr-2" />
              {isPreviewMode ? 'Edit Mode' : 'Preview'}
            </Button>
            
            <Button variant="outline" size="sm" onClick={handleSave}>
              <Save className="w-4 h-4 mr-2" />
              Save
            </Button>
            
            <Button size="sm">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Canvas Container */}
        <div className="flex-1 overflow-auto bg-gray-100 p-8">
          <div className="flex items-center justify-center min-h-full">
            {currentSurface && (
              <div
                className="relative bg-white shadow-lg rounded-lg overflow-hidden"
                style={{
                  width: currentSurface.dimensions.width * (zoom / 100),
                  height: currentSurface.dimensions.height * (zoom / 100),
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: 'center'
                }}
              >
                {/* Background Template */}
                <img
                  src={currentSurface.previewImage}
                  alt={`${currentSurface.displayName} template`}
                  className="absolute inset-0 w-full h-full object-cover opacity-30"
                />
                
                {/* Print Area Outline */}
                <div
                  className="absolute border-2 border-dashed border-blue-400 bg-blue-50 bg-opacity-20"
                  style={{
                    left: currentSurface.dimensions.printAreaX,
                    top: currentSurface.dimensions.printAreaY,
                    width: currentSurface.dimensions.printAreaWidth,
                    height: currentSurface.dimensions.printAreaHeight
                  }}
                />
                
                {/* Grid Overlay */}
                {showGrid && (
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage: `
                        linear-gradient(to right, #000 1px, transparent 1px),
                        linear-gradient(to bottom, #000 1px, transparent 1px)
                      `,
                      backgroundSize: '20px 20px'
                    }}
                  />
                )}

                {/* Design Elements */}
                {currentSurface.elements.map((element) => (
                  <div
                    key={element.id}
                    className={`absolute cursor-pointer border ${
                      selectedElement === element.id
                        ? 'border-blue-500 border-2'
                        : 'border-transparent hover:border-gray-300'
                    } ${!element.visible ? 'opacity-30' : ''}`}
                    style={{
                      left: element.x,
                      top: element.y,
                      width: element.width,
                      height: element.height,
                      transform: `rotate(${element.rotation}deg) scale(${element.scaleX}, ${element.scaleY})`,
                      opacity: element.opacity,
                      zIndex: element.zIndex
                    }}
                    onClick={() => !element.locked && setSelectedElement(element.id)}
                  >
                    {element.type === 'text' && (
                      <div
                        className="w-full h-full flex items-center justify-center"
                        style={{
                          fontSize: (element.style.fontSize as number) || 24,
                          fontFamily: (element.style.fontFamily as string) || 'Arial',
                          color: (element.style.fill as string) || '#000000',
                          textAlign: 'center'
                        }}
                      >
                        {element.content}
                      </div>
                    )}
                    
                    {element.type === 'shape' && (
                      <div
                        className="w-full h-full"
                        style={{
                          backgroundColor: (element.style.fill as string) || '#ff0000',
                          border: `${(element.style.strokeWidth as number) || 2}px solid ${(element.style.stroke as string) || '#000000'}`,
                          borderRadius: element.content === 'circle' ? '50%' : '0'
                        }}
                      />
                    )}
                    
                    {element.type === 'image' && (
                      <img
                        src={element.content}
                        alt="Design element"
                        className="w-full h-full object-cover"
                      />
                    )}

                    {/* Element Actions */}
                    {selectedElement === element.id && !isPreviewMode && (
                      <div className="absolute -top-8 left-0 flex gap-1 bg-white border border-gray-200 rounded p-1 shadow-lg">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateElement(element.id);
                          }}
                          className="p-1 hover:bg-gray-100 rounded"
                          title="Duplicate"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteElement(element.id);
                          }}
                          className="p-1 hover:bg-gray-100 rounded text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Sidebar - Properties */}
      {selectedElement && !isPreviewMode && (
        <div className="w-80 bg-white border-l border-gray-200 p-4 overflow-y-auto">
          <h3 className="text-lg font-semibold mb-4">Element Properties</h3>
          
          {/* Element Actions */}
          <div className="mb-6">
            <h4 className="text-sm font-medium mb-2">Actions</h4>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => duplicateElement(selectedElement)}
              >
                <Copy className="w-4 h-4 mr-1" />
                Duplicate
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => deleteElement(selectedElement)}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Delete
              </Button>
            </div>
          </div>

          {/* Copy to Other Surfaces */}
          <div className="mb-6">
            <h4 className="text-sm font-medium mb-2">Copy to Surface</h4>
            <div className="space-y-2">
              {surfaces
                .filter(s => s.id !== activeSurface)
                .map((surface) => (
                <Button
                  key={surface.id}
                  variant="outline"
                  size="sm"
                  onClick={() => copyElementToSurface(selectedElement, surface.id)}
                  className="w-full justify-start"
                >
                  <Layers className="w-4 h-4 mr-2" />
                  {surface.displayName}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};