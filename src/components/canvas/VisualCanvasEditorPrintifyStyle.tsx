import React, { useRef, useEffect, useState } from 'react';
import * as fabric from 'fabric';
import { Canvas, FabricText, FabricImage, Rect, Circle, Triangle, Object as FabricObject } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Move, Smartphone, Save, RotateCcw, RotateCw, AlertCircle, Zap, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

// Import hooks
import { useCanvasStateManager } from '@/hooks/useCanvasStateManager';
import { useResponsiveCanvas } from '@/hooks/useResponsiveCanvas';
import { useMobileGestures } from '@/hooks/useMobileGestures';

// Import new Printify-style components
import { CanvasLeftSidebar } from './CanvasLeftSidebar';
import { VectorShapeTools } from './VectorShapeTools';
import { LayerManager } from './LayerManager';
import { AlignmentTools } from './AlignmentTools';
import { MobileCanvasOptimizer } from './MobileCanvasOptimizer';
import { StockPhotoSearch } from './StockPhotoSearch';
import { AssetLibrary } from './AssetLibrary';

// Import collaboration components
import { CollaborationPanel } from '../collaboration/CollaborationPanel';
import { CollaborationCursors } from '../collaboration/CollaborationCursors';
import { CollaborationService, CollaborationUser } from '@/utils/collaborationService';

interface CanvasEditorProps {
  initialDesignUrl?: string;
  onDesignChange?: (designData: string) => void;
  onExport?: (exportUrl: string) => void;
  designId?: string;
  enableCollaboration?: boolean;
}

type ViewMode = 'front' | 'back' | 'sleeve-left' | 'sleeve-right';
type ActiveTool = 'select' | 'text' | 'shapes' | 'upload' | 'layers' | 'align' | 'grid' | 'photos' | 'graphics';

interface FabricObjectWithId extends FabricObject {
  id?: string;
}

export const VisualCanvasEditorPrintifyStyle: React.FC<CanvasEditorProps> = ({
  initialDesignUrl,
  onDesignChange,
  onExport,
  designId,
  enableCollaboration = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<Canvas | null>(null);
  const [currentView, setCurrentView] = useState<ViewMode>('front');
  const [selectedObject, setSelectedObject] = useState<FabricObject | null>(null);
  const [selectedObjects, setSelectedObjects] = useState<FabricObject[]>([]);
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [textValue, setTextValue] = useState('Your Text Here');
  const [fontSize, setFontSize] = useState([24]);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [textColor, setTextColor] = useState('#000000');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  
  // Collaboration state
  const [collaborationUsers, setCollaborationUsers] = useState<CollaborationUser[]>([]);
  const [isCollaborationVisible, setIsCollaborationVisible] = useState(false);
  const [showCollaborationCursors, setShowCollaborationCursors] = useState(true);

  const { toast } = useToast();
  const { user } = useAuth();

  // Use our new hooks
  const stateManager = useCanvasStateManager(fabricCanvas);
  const responsiveConfig = useResponsiveCanvas(fabricCanvas);
  const mobileGestures = useMobileGestures(fabricCanvas, {
    enablePinchZoom: true,
    enableRotation: false,
    enablePanning: true,
    enableDoubleTap: true,
    enableLongPress: true,
    sensitivity: 1,
    minZoom: 0.5,
    maxZoom: 3
  });

  const CANVAS_WIDTH = 400;
  const CANVAS_HEIGHT = 500;

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new Canvas(canvasRef.current, {
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      backgroundColor: '#f5f5f5'
    });

    // Load t-shirt template
    loadTemplate(canvas, currentView);
    addPrintAreaGuide(canvas, currentView);

    // Load initial design if provided
    if (initialDesignUrl) {
      FabricImage.fromURL(initialDesignUrl).then((img) => {
        const printArea = { x: 100, y: 120, width: 200, height: 240 };
        img.scaleToWidth(printArea.width * 0.8);
        img.set({
          left: printArea.x + printArea.width / 2,
          top: printArea.y + printArea.height / 2,
          originX: 'center',
          originY: 'center'
        });
        canvas.add(img);
        canvas.renderAll();
      });
    }

    // Handle object selection
    canvas.on('selection:created', (e) => {
      const selected = e.selected || [];
      setSelectedObject(selected[0] || null);
      setSelectedObjects(selected);
    });

    canvas.on('selection:updated', (e) => {
      const selected = e.selected || [];
      setSelectedObject(selected[0] || null);
      setSelectedObjects(selected);
    });

    canvas.on('selection:cleared', () => {
      setSelectedObject(null);
      setSelectedObjects([]);
    });

    // Handle canvas changes
    canvas.on('object:modified', () => {
      stateManager.saveToHistory();
      if (onDesignChange) {
        onDesignChange(JSON.stringify(canvas.toJSON()));
      }
    });

    canvas.on('object:added', () => {
      stateManager.saveToHistory();
    });

    canvas.on('object:removed', () => {
      stateManager.saveToHistory();
    });

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, [currentView, initialDesignUrl, onDesignChange]);

  // Check for auto-save on mount
  useEffect(() => {
    if (fabricCanvas && stateManager.hasAutoSave) {
      toast({
        title: "Auto-save Found",
        description: "Would you like to restore your previous work?",
        action: (
          <Button
            onClick={() => {
              stateManager.loadSaved('auto');
              toast({ title: "Work Restored", description: "Your auto-saved design has been restored." });
            }}
            size="sm"
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            Restore
          </Button>
        ),
      });
    }
  }, [fabricCanvas, stateManager.hasAutoSave]);

  const loadTemplate = (canvas: Canvas, view: ViewMode) => {
    const existingTemplate = fabricCanvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'template');
    if (existingTemplate) {
      fabricCanvas.remove(existingTemplate);
    }

    const template = new Rect({
      left: 20,
      top: 60,
      width: 360,
      height: 420,
      fill: '#ffffff',
      stroke: '#e9ecef',
      strokeWidth: 2,
      selectable: false,
      evented: false
    });

    (template as FabricObjectWithId).id = 'template';
    fabricCanvas.add(template);
    fabricCanvas.sendObjectToBack(template);
  };

  const addPrintAreaGuide = (canvas: Canvas, view: ViewMode) => {
    const existingPrintArea = canvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'printArea');
    if (existingPrintArea) {
      canvas.remove(existingPrintArea);
    }

    const printArea = new Rect({
      left: 100,
      top: 120,
      width: 200,
      height: 240,
      fill: 'transparent',
      stroke: '#3b82f6',
      strokeWidth: 2,
      strokeDashArray: [5, 5],
      selectable: false,
      evented: false
    });

    (printArea as FabricObjectWithId).id = 'printArea';
    canvas.add(printArea);
    canvas.renderAll();
  };

  const handleViewChange = (view: ViewMode) => {
    setCurrentView(view);
  };

  const uploadImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file && fabricCanvas) {
        setIsLoading(true);
        setLoadingMessage('Uploading image...');
        
        try {
          const reader = new FileReader();
          reader.onload = async (event) => {
            const imgUrl = event.target?.result as string;
            setLoadingMessage('Processing image...');
            
            const img = await FabricImage.fromURL(imgUrl);
            img.scaleToWidth(150);
            img.set({
              left: 200,
              top: 240,
              originX: 'center',
              originY: 'center'
            });
            fabricCanvas.add(img);
            fabricCanvas.renderAll();
            
            toast({
              title: "Image Uploaded",
              description: "Image successfully added to canvas"
            });
          };
          reader.readAsDataURL(file);
        } catch (error) {
          toast({
            title: "Upload Failed",
            description: "Failed to upload image. Please try again.",
            variant: "destructive"
          });
        } finally {
          setIsLoading(false);
          setLoadingMessage('');
        }
      }
    };
    input.click();
  };

  const addText = () => {
    if (!fabricCanvas || !textValue.trim()) return;

    setIsLoading(true);
    setLoadingMessage('Adding text...');
    
    try {
      const text = new FabricText(textValue, {
        left: 200,
        top: 240,
        fontSize: fontSize[0],
        fontFamily: fontFamily,
        fill: textColor,
        originX: 'center',
        originY: 'center'
      });

      fabricCanvas.add(text);
      fabricCanvas.setActiveObject(text);
      fabricCanvas.renderAll();
      
      toast({
        title: "Text Added",
        description: "Text successfully added to canvas"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add text. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const addShape = (shape: string) => {
    if (!fabricCanvas) return;

    setIsLoading(true);
    setLoadingMessage(`Adding ${shape}...`);
    
    try {
      let shapeObj;
      
      switch (shape) {
        case 'rectangle':
          shapeObj = new Rect({
            left: 200,
            top: 240,
            width: 100,
            height: 60,
            fill: '#3b82f6',
            stroke: '#1e40af',
            strokeWidth: 2,
            originX: 'center',
            originY: 'center'
          });
          break;
        case 'circle':
          shapeObj = new Circle({
            left: 200,
            top: 240,
            radius: 50,
            fill: '#3b82f6',
            stroke: '#1e40af',
            strokeWidth: 2,
            originX: 'center',
            originY: 'center'
          });
          break;
        case 'triangle':
          shapeObj = new Triangle({
            left: 200,
            top: 240,
            width: 100,
            height: 100,
            fill: '#3b82f6',
            stroke: '#1e40af',
            strokeWidth: 2,
            originX: 'center',
            originY: 'center'
          });
          break;
        default:
          return;
      }

      fabricCanvas.add(shapeObj);
      fabricCanvas.setActiveObject(shapeObj);
      fabricCanvas.renderAll();
      
      toast({
        title: "Shape Added",
        description: `${shape.charAt(0).toUpperCase() + shape.slice(1)} successfully added to canvas`
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add shape. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const exportDesign = () => {
    if (!fabricCanvas || !onExport) return;
    
    const printArea = fabricCanvas.getObjects().find(obj => (obj as FabricObjectWithId).id === 'printArea');
    if (printArea) {
      printArea.visible = false;
    }

    const dataURL = fabricCanvas.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 4
    });

    if (printArea) {
      printArea.visible = true;
      fabricCanvas.renderAll();
    }

    onExport(dataURL);
  };

  const handleToolSelect = (tool: string) => {
    setActiveTool(tool as ActiveTool);
  };

  const handleImageInsert = async (imageData: {
    url: string;
    width: number;
    height: number;
    attribution?: string;
  }) => {
    if (!fabricCanvas) return;

    try {
      const img = await FabricImage.fromURL(imageData.url, {
        crossOrigin: 'anonymous'
      });
      
      // Scale image to reasonable size
      const maxWidth = 200;
      const maxHeight = 200;
      const scale = Math.min(maxWidth / imageData.width, maxHeight / imageData.height);
      
      img.scale(scale);
      img.set({
        left: 200,
        top: 240,
        originX: 'center',
        originY: 'center'
      });

      // Add attribution data for stock photos
      if (imageData.attribution) {
        (img as any).attribution = imageData.attribution;
      }

      fabricCanvas.add(img);
      fabricCanvas.setActiveObject(img);
      fabricCanvas.renderAll();
      
      toast({
        title: "Image Added",
        description: "Image has been added to your canvas",
        duration: 3000
      });
    } catch (error) {
      console.error('Error adding image to canvas:', error);
      toast({
        title: "Error",
        description: "Failed to add image to canvas",
        variant: "destructive"
      });
    }
  };

  const handleAssetInsert = async (assetData: {
    url: string;
    type: string;
    dimensions: { width: number; height: number };
    metadata: any;
  }) => {
    if (!fabricCanvas) return;

    try {
      if (assetData.type === 'svg') {
        // Handle SVG assets
        const response = await fetch(assetData.url);
        const svgText = await response.text();
        
        // Load SVG as fabric object
        const objects = await new Promise<FabricObject[]>((resolve) => {
          fabric.loadSVGFromString(svgText, (objects) => {
            resolve(objects);
          });
        });

        if (objects.length > 0) {
          const group = new fabric.Group(objects, {
            left: 200,
            top: 240,
            originX: 'center',
            originY: 'center'
          });
          
          fabricCanvas.add(group);
          fabricCanvas.setActiveObject(group);
          fabricCanvas.renderAll();
        }
      } else {
        // Handle bitmap assets
        const img = await FabricImage.fromURL(assetData.url, {
          crossOrigin: 'anonymous'
        });
        
        // Scale asset to reasonable size
        const maxWidth = 150;
        const maxHeight = 150;
        const scale = Math.min(maxWidth / assetData.dimensions.width, maxHeight / assetData.dimensions.height);
        
        img.scale(scale);
        img.set({
          left: 200,
          top: 240,
          originX: 'center',
          originY: 'center'
        });

        fabricCanvas.add(img);
        fabricCanvas.setActiveObject(img);
        fabricCanvas.renderAll();
      }
      
      toast({
        title: "Asset Added",
        description: "Asset has been added to your canvas",
        duration: 3000
      });
    } catch (error) {
      console.error('Error adding asset to canvas:', error);
      toast({
        title: "Error",
        description: "Failed to add asset to canvas",
        variant: "destructive"
      });
    }
  };

  const renderToolPanel = () => {
    switch (activeTool) {
      case 'shapes':
        return (
          <VectorShapeTools
            canvas={fabricCanvas}
            selectedObject={selectedObject}
            onShapeCreate={() => {}}
          />
        );
      case 'layers':
        return (
          <LayerManager
            canvas={fabricCanvas}
            selectedObject={selectedObject}
            onLayerSelect={setSelectedObject}
          />
        );
      case 'align':
        return (
          <AlignmentTools
            canvas={fabricCanvas}
            selectedObject={selectedObject}
            selectedObjects={selectedObjects}
          />
        );
      case 'photos':
        return (
          <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)] h-[500px]">
            <StockPhotoSearch
              onImageSelect={handleImageInsert}
              canvasColors={[]} // TODO: Extract colors from canvas
              canvasTheme={undefined} // TODO: Detect canvas theme
            />
          </Card>
        );
      case 'graphics':
        return (
          <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)] h-[500px]">
            <AssetLibrary
              onAssetSelect={handleAssetInsert}
              canvasColors={[]} // TODO: Extract colors from canvas
              canvasStyle={undefined} // TODO: Detect canvas style
              usedAssets={[]} // TODO: Track used assets
            />
          </Card>
        );
      default:
        return (
          <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
            <CardContent className="p-4">
              <div className="text-sm text-[var(--color-text-muted)]">
                Select a tool from the sidebar to see options here.
              </div>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Sidebar Tools */}
      <div className="lg:col-span-1 md:hidden lg:block">
        <CanvasLeftSidebar
          onToolSelect={handleToolSelect}
          activeTool={activeTool}
          selectedObject={selectedObject}
          onUploadImage={uploadImage}
          onAddText={addText}
          onAddShape={addShape}
          collapsed={false}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* Canvas Area */}
      <div className="lg:col-span-2">
        <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)]">
          <CardHeader>
            <CardTitle className="text-[var(--color-text-primary)] flex items-center gap-2">
              <Move className="h-5 w-5 text-[var(--color-accent-600)]" />
              Printify-Style Visual Canvas
              {responsiveConfig.isMobile && (
                <Smartphone className="h-4 w-4 text-[var(--color-accent-500)]" />
              )}
              {isLoading && (
                <div className="flex items-center gap-2 text-sm text-blue-600">
                  <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  {loadingMessage}
                </div>
              )}
            </CardTitle>
            
            {/* Status indicators and Quick Actions */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-sm">
                {stateManager.hasUnsavedChanges && (
                  <div className="flex items-center gap-1 text-amber-600">
                    <AlertCircle className="h-3 w-3" />
                    Unsaved changes
                  </div>
                )}
                
                {stateManager.autoSaveInfo && (
                  <div className="text-green-600 text-xs">
                    Auto-saved {stateManager.autoSaveInfo.timeAgo}
                  </div>
                )}

                {responsiveConfig.isMobile && (
                  <div className="text-blue-600 text-xs">
                    Mobile mode (scaled {Math.round(responsiveConfig.canvasScale * 100)}%)
                    {responsiveConfig.performanceStats && responsiveConfig.performanceStats.isNearLimit && (
                      <span className="text-amber-600 ml-2">
                        • {responsiveConfig.performanceStats.objectCount} objects
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2">
                <Button
                  onClick={stateManager.undo}
                  disabled={!stateManager.canUndo}
                  variant="outline"
                  size="sm"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button
                  onClick={stateManager.redo}
                  disabled={!stateManager.canRedo}
                  variant="outline"
                  size="sm"
                >
                  <RotateCw className="h-4 w-4" />
                </Button>
                <Button
                  onClick={stateManager.manualSave}
                  variant="outline"
                  size="sm"
                >
                  <Save className="h-4 w-4" />
                </Button>
                {responsiveConfig.isMobile && (
                  <Button
                    onClick={responsiveConfig.optimizePerformance}
                    variant="outline"
                    size="sm"
                    className="ml-2"
                    title="Optimize mobile performance"
                  >
                    <Zap className="h-4 w-4" />
                  </Button>
                )}
                {enableCollaboration && designId && (
                  <Button
                    onClick={() => setIsCollaborationVisible(!isCollaborationVisible)}
                    variant={isCollaborationVisible ? "default" : "outline"}
                    size="sm"
                    className="ml-2"
                    title="Toggle collaboration panel"
                  >
                    <Users className="h-4 w-4" />
                    {collaborationUsers.length > 0 && (
                      <span className="ml-1 text-xs">{collaborationUsers.length}</span>
                    )}
                  </Button>
                )}
                <Button
                  onClick={exportDesign}
                  variant="default"
                  size="sm"
                  className="ml-2"
                >
                  Export Design
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex justify-center">
            <div className="relative">
              <canvas 
                ref={canvasRef}
                className="border-2 border-[var(--color-accent-200)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] transition-smooth touch-none"
                style={{
                  maxWidth: '100%',
                  height: 'auto',
                  touchAction: 'none'
                }}
              />
              <div className="absolute bottom-2 right-2 text-xs text-[var(--color-text-muted)] bg-[var(--color-background)]/90 px-2 py-1 rounded-[var(--radius-md)] backdrop-blur-sm">
                Print Area Guide (Blue Dashed)
              </div>
              
              {/* Collaboration Cursors Overlay */}
              {enableCollaboration && designId && user && (
                <CollaborationCursors
                  canvas={fabricCanvas}
                  users={collaborationUsers}
                  currentUserId={user.id}
                  showCursors={showCollaborationCursors}
                  showPresence={true}
                  showUsernames={true}
                />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Mobile Tool Sidebar */}
        <div className="mt-4 lg:hidden">
          <div className="bg-[var(--color-surface)] border border-[var(--color-accent-200)] rounded-lg p-3">
            <div className="flex flex-wrap gap-2 mb-3">
              {[
                { id: 'upload', name: 'Upload', icon: '📁', action: uploadImage },
                { id: 'text', name: 'Text', icon: '📝', action: addText },
                { id: 'rectangle', name: 'Rectangle', icon: '⬜', action: () => addShape('rectangle') },
                { id: 'circle', name: 'Circle', icon: '🔵', action: () => addShape('circle') },
                { id: 'triangle', name: 'Triangle', icon: '🔺', action: () => addShape('triangle') },
                { id: 'photos', name: 'Photos', icon: '🖼️', action: () => setActiveTool('photos') },
                { id: 'graphics', name: 'Graphics', icon: '🎨', action: () => setActiveTool('graphics') },
                { id: 'layers', name: 'Layers', icon: '📚', action: () => setActiveTool('layers') },
                { id: 'align', name: 'Align', icon: '⚡', action: () => setActiveTool('align') }
              ].map((tool) => (
                <Button
                  key={tool.id}
                  variant={activeTool === tool.id ? "default" : "outline"}
                  size="sm"
                  className="touch-manipulation min-h-[44px] px-3 text-xs flex flex-col items-center gap-1"
                  onClick={tool.action}
                >
                  <span className="text-sm">{tool.icon}</span>
                  <span>{tool.name}</span>
                </Button>
              ))}
            </div>
          </div>
          {renderToolPanel()}
        </div>

        {/* Mobile Canvas Optimizer */}
        {responsiveConfig.isMobile && (
          <div className="mt-4">
            <MobileCanvasOptimizer
              canvas={fabricCanvas}
              isVisible={true}
              onOptimizationChange={(enabled) => {
                if (enabled) {
                  responsiveConfig.optimizePerformance();
                }
              }}
            />
          </div>
        )}

        {/* Collaboration Panel */}
        {enableCollaboration && designId && isCollaborationVisible && (
          <div className="mt-4">
            <CollaborationPanel
              canvas={fabricCanvas}
              designId={designId}
              onCanvasUpdate={(objects) => {
                // Handle collaborative canvas updates
                if (onDesignChange) {
                  onDesignChange(JSON.stringify({ objects }));
                }
              }}
              isVisible={isCollaborationVisible}
              onVisibilityChange={setIsCollaborationVisible}
            />
          </div>
        )}
      </div>

      {/* Hidden Right Panel for Desktop - Tools go in sidebar instead */}
    </div>
  );
};