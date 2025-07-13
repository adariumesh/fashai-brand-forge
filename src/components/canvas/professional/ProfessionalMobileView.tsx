import React, { useState } from 'react';
import { Canvas, Object as FabricObject } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { 
  Menu, 
  Type, 
  Square, 
  Circle, 
  Upload, 
  Download, 
  RotateCcw, 
  RotateCw,
  Smartphone,
  Settings,
  Image,
  Layers,
  Move
} from 'lucide-react';
import { PrecisionCanvas } from './PrecisionCanvas';
import { PropertiesPanel } from './PropertiesPanel';

interface ProfessionalMobileViewProps {
  canvas: Canvas | null;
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
  productId: string;
}

export const ProfessionalMobileView: React.FC<ProfessionalMobileViewProps> = ({
  canvas,
  selectedObject,
  activeTool,
  onToolSelect,
  onObjectAdd,
  onExport,
  printArea,
  productId
}) => {
  const [showPropertiesSheet, setShowPropertiesSheet] = useState(false);
  const [showToolsSheet, setShowToolsSheet] = useState(false);

  const mobileTools = [
    { id: 'upload', name: 'Upload', icon: Upload, action: () => {/* TODO: Upload action */} },
    { id: 'text', name: 'Add Text', icon: Type, action: () => {/* TODO: Text action */} },
    { id: 'rectangle', name: 'Rectangle', icon: Square, action: () => {/* TODO: Rectangle action */} },
    { id: 'circle', name: 'Circle', icon: Circle, action: () => {/* TODO: Circle action */} },
    { id: 'photos', name: 'Photos', icon: Image, action: () => onToolSelect('photos') },
    { id: 'layers', name: 'Layers', icon: Layers, action: () => onToolSelect('layers') }
  ];

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Mobile Header */}
      <Card className="rounded-none border-b">
        <CardHeader className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-blue-600" />
              <div>
                <CardTitle className="text-sm">Canvas Editor</CardTitle>
                <div className="text-xs text-gray-500">Mobile Mode</div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Tools Sheet */}
              <Sheet open={showToolsSheet} onOpenChange={setShowToolsSheet}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Menu className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80">
                  <SheetHeader>
                    <SheetTitle>Design Tools</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 space-y-2">
                    {mobileTools.map((tool) => (
                      <Button
                        key={tool.id}
                        variant={activeTool === tool.id ? "default" : "outline"}
                        className="w-full justify-start"
                        onClick={() => {
                          tool.action();
                          setShowToolsSheet(false);
                        }}
                      >
                        <tool.icon className="h-4 w-4 mr-2" />
                        {tool.name}
                      </Button>
                    ))}
                  </div>
                </SheetContent>
              </Sheet>

              {/* Properties Sheet */}
              <Sheet open={showPropertiesSheet} onOpenChange={setShowPropertiesSheet}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm" disabled={!selectedObject}>
                    <Settings className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-80 p-0">
                  <PropertiesPanel
                    selectedObject={selectedObject}
                    selectedObjects={selectedObject ? [selectedObject] : []}
                    canvas={canvas}
                    productId={productId}
                    printArea={printArea}
                    onPrintAreaChange={() => {}}
                  />
                </SheetContent>
              </Sheet>

              <Button variant="default" size="sm" onClick={onExport}>
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Mobile Canvas Area */}
      <div className="flex-1 overflow-hidden">
        <PrecisionCanvas
          canvasRef={React.createRef()}
          width={400}
          height={500}
          printArea={printArea}
          currentView="front"
        />
      </div>

      {/* Mobile Quick Tools Bar */}
      <Card className="rounded-none border-t">
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            {/* Quick Tools */}
            <div className="flex items-center gap-2 overflow-x-auto">
              {mobileTools.slice(0, 4).map((tool) => (
                <Button
                  key={tool.id}
                  variant={activeTool === tool.id ? "default" : "outline"}
                  size="sm"
                  className="flex-shrink-0 min-h-[44px] px-3"
                  onClick={tool.action}
                >
                  <tool.icon className="h-4 w-4" />
                </Button>
              ))}
            </div>

            {/* Canvas Actions */}
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled>
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" disabled>
                <RotateCw className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Selection Info */}
          {selectedObject && (
            <div className="mt-2 p-2 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {selectedObject.type}
                  </Badge>
                  <span className="text-xs text-gray-600">
                    {Math.round(selectedObject.left || 0)}, {Math.round(selectedObject.top || 0)}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPropertiesSheet(true)}
                  className="text-xs"
                >
                  Edit Properties
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mobile Performance Indicator */}
      <div className="fixed bottom-20 right-4 z-50">
        <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
          Mobile Optimized
        </Badge>
      </div>
    </div>
  );
};