import React, { useState } from 'react';
import { FabricObject } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { 
  Menu, 
  Type, 
  Square, 
  Circle, 
  Triangle,
  Upload,
  Layers,
  AlignCenter,
  Image,
  Palette,
  Download,
  Undo,
  Redo,
  Move,
  RotateCw
} from 'lucide-react';

// Import unified canvas context
import { useCanvasState, useCanvasActions, useCanvasHistory, useCanvasResponsive } from '@/contexts/CanvasContext';

interface UnifiedMobileCanvasProps {
  selectedObject: FabricObject | null;
  activeTool: string;
  onToolSelect: (tool: string) => void;
  onObjectAdd: (object: FabricObject) => void;
  onExport: () => void;
  printArea: {
    x: number;
    y: number;
    width: number;
    height: number;
    dpi: number;
  };
  productId?: string;
}

type MobileTool = 'select' | 'text' | 'shapes' | 'upload' | 'layers' | 'align' | 'photos' | 'graphics';

export const UnifiedMobileCanvas: React.FC<UnifiedMobileCanvasProps> = ({
  selectedObject,
  activeTool,
  onToolSelect,
  onObjectAdd,
  onExport,
  printArea,
  productId = '1'
}) => {
  const state = useCanvasState();
  const actions = useCanvasActions();
  const history = useCanvasHistory();
  const responsive = useCanvasResponsive();
  
  const [activeSheet, setActiveSheet] = useState<MobileTool | null>(null);

  const toolsConfig = [
    { id: 'select', label: 'Select', icon: Move, description: 'Select and move objects' },
    { id: 'text', label: 'Text', icon: Type, description: 'Add text to design' },
    { id: 'shapes', label: 'Shapes', icon: Square, description: 'Add geometric shapes' },
    { id: 'upload', label: 'Upload', icon: Upload, description: 'Upload your images' },
    { id: 'photos', label: 'Photos', icon: Image, description: 'Add stock photos' },
    { id: 'graphics', label: 'Graphics', icon: Palette, description: 'Add graphics' },
    { id: 'layers', label: 'Layers', icon: Layers, description: 'Manage layers' },
    { id: 'align', label: 'Align', icon: AlignCenter, description: 'Align objects' }
  ];

  const handleToolSelect = (toolId: string) => {
    onToolSelect(toolId);
    setActiveSheet(toolId as MobileTool);
  };

  const renderToolSheet = (tool: MobileTool) => {
    switch (tool) {
      case 'text':
        return (
          <div className="space-y-4">
            <Button 
              onClick={() => {
                // Add text logic here
                setActiveSheet(null);
              }}
              className="w-full"
            >
              Add Text
            </Button>
          </div>
        );
      
      case 'shapes':
        return (
          <div className="grid grid-cols-3 gap-4">
            <Button 
              variant="outline" 
              className="aspect-square flex flex-col items-center justify-center gap-2"
              onClick={() => {
                // Add rectangle logic here
                setActiveSheet(null);
              }}
            >
              <Square className="w-6 h-6" />
              <span className="text-xs">Square</span>
            </Button>
            <Button 
              variant="outline" 
              className="aspect-square flex flex-col items-center justify-center gap-2"
              onClick={() => {
                // Add circle logic here
                setActiveSheet(null);
              }}
            >
              <Circle className="w-6 h-6" />
              <span className="text-xs">Circle</span>
            </Button>
            <Button 
              variant="outline" 
              className="aspect-square flex flex-col items-center justify-center gap-2"
              onClick={() => {
                // Add triangle logic here
                setActiveSheet(null);
              }}
            >
              <Triangle className="w-6 h-6" />
              <span className="text-xs">Triangle</span>
            </Button>
          </div>
        );
      
      case 'upload':
        return (
          <div className="space-y-4">
            <Button 
              onClick={() => {
                // File upload logic here
                setActiveSheet(null);
              }}
              className="w-full"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload Image
            </Button>
          </div>
        );
      
      case 'layers':
        return (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">Manage your design layers</p>
            {state.canvas?.getObjects().map((obj, index) => (
              <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="text-sm">Layer {index + 1}</span>
                <Button size="sm" variant="ghost">
                  <Move className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        );
      
      default:
        return (
          <div className="text-center py-8">
            <p className="text-gray-500">Tool options will appear here</p>
          </div>
        );
    }
  };

  if (!responsive.isMobile) {
    return null; // Don't render on desktop
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Mobile Header */}
      <div className="bg-white border-b p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold">Design Studio</h1>
          <Badge variant="outline">Mobile</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={history.undo}
            disabled={!history.canUndo}
          >
            <Undo className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={history.redo}
            disabled={!history.canRedo}
          >
            <Redo className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            onClick={onExport}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Download className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-sm bg-white shadow-lg">
          <CardContent className="p-4">
            <div 
              className="relative bg-gray-100 rounded-lg"
              style={{
                width: responsive.containerWidth,
                height: responsive.containerHeight,
                transform: `scale(${responsive.canvasScale})`
              }}
            >
              {/* Canvas will be rendered here */}
              <div className="absolute inset-0 flex items-center justify-center">
                <canvas
                  className="border border-gray-200 rounded"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%'
                  }}
                />
              </div>
              
              {/* Performance indicator */}
              {responsive.performanceMode === 'low' && (
                <div className="absolute top-2 right-2">
                  <Badge variant="outline" className="bg-yellow-50 text-yellow-600 border-yellow-200">
                    Performance Mode
                  </Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mobile Tools Bar */}
      <div className="bg-white border-t p-4">
        <div className="grid grid-cols-4 gap-2">
          {toolsConfig.slice(0, 8).map((tool) => {
            const Icon = tool.icon;
            const isActive = activeTool === tool.id;
            
            return (
              <Sheet key={tool.id} open={activeSheet === tool.id} onOpenChange={(open) => {
                if (!open) setActiveSheet(null);
              }}>
                <SheetTrigger asChild>
                  <Button
                    variant={isActive ? "default" : "outline"}
                    size="sm"
                    className="flex flex-col items-center gap-1 h-auto py-2"
                    onClick={() => handleToolSelect(tool.id)}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-xs">{tool.label}</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="bottom" className="h-[60vh]">
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2">
                      <Icon className="w-5 h-5" />
                      {tool.label}
                    </SheetTitle>
                  </SheetHeader>
                  <div className="mt-6">
                    {renderToolSheet(tool.id as MobileTool)}
                  </div>
                </SheetContent>
              </Sheet>
            );
          })}
        </div>
      </div>

      {/* Selection Info */}
      {selectedObject && (
        <div className="bg-blue-50 border-t border-blue-200 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-sm font-medium text-blue-700">
                Object Selected
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (selectedObject) {
                    actions.removeObject(selectedObject);
                  }
                }}
              >
                Delete
              </Button>
              <Button
                size="sm"
                variant="ghost"
              >
                <RotateCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UnifiedMobileCanvas;