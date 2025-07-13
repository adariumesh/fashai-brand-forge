import React, { useState, useEffect } from 'react';
import { Canvas, Object as FabricObject, FabricText, FabricImage } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { 
  Type, 
  Image, 
  Palette, 
  Move, 
  RotateCw, 
  Trash2,
  Copy,
  Lock,
  Unlock,
  Eye,
  EyeOff
} from 'lucide-react';

interface PropertiesPanelProps {
  selectedObject: FabricObject | null;
  selectedObjects: FabricObject[];
  canvas: Canvas | null;
  productId: string;
  printArea: {
    x: number;
    y: number;
    width: number;
    height: number;
    dpi: number;
  };
  onPrintAreaChange: (printArea: any) => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedObject,
  selectedObjects,
  canvas,
  productId,
  printArea,
  onPrintAreaChange
}) => {
  const [objectProperties, setObjectProperties] = useState<any>({});
  const [textContent, setTextContent] = useState('');
  const [fontSize, setFontSize] = useState(24);
  const [fontFamily, setFontFamily] = useState('Arial');
  const [textColor, setTextColor] = useState('#000000');
  const [opacity, setOpacity] = useState(100);

  // Update properties when selection changes
  useEffect(() => {
    if (selectedObject) {
      setObjectProperties({
        left: Math.round(selectedObject.left || 0),
        top: Math.round(selectedObject.top || 0),
        width: Math.round(selectedObject.getScaledWidth() || 0),
        height: Math.round(selectedObject.getScaledHeight() || 0),
        angle: Math.round(selectedObject.angle || 0),
        opacity: Math.round((selectedObject.opacity || 1) * 100)
      });

      // Text-specific properties
      if (selectedObject.type === 'textbox' || selectedObject.type === 'text') {
        const textObj = selectedObject as FabricText;
        setTextContent(textObj.text || '');
        setFontSize(textObj.fontSize || 24);
        setFontFamily(textObj.fontFamily || 'Arial');
        setTextColor(textObj.fill as string || '#000000');
      }

      setOpacity(Math.round((selectedObject.opacity || 1) * 100));
    }
  }, [selectedObject]);

  const updateObjectProperty = (property: string, value: any) => {
    if (!selectedObject || !canvas) return;

    selectedObject.set(property, value);
    canvas.renderAll();
    
    // Update local state
    setObjectProperties(prev => ({
      ...prev,
      [property]: value
    }));
  };

  const updateTextProperty = (property: string, value: any) => {
    if (!selectedObject || selectedObject.type !== 'textbox' && selectedObject.type !== 'text' || !canvas) return;

    const textObj = selectedObject as FabricText;
    textObj.set(property, value);
    canvas.renderAll();
  };

  const deleteSelectedObject = () => {
    if (!selectedObject || !canvas) return;
    canvas.remove(selectedObject);
    canvas.renderAll();
  };

  const duplicateSelectedObject = () => {
    if (!selectedObject || !canvas) return;
    
    selectedObject.clone().then((cloned: FabricObject) => {
      cloned.set({
        left: (cloned.left || 0) + 10,
        top: (cloned.top || 0) + 10
      });
      canvas.add(cloned);
      canvas.setActiveObject(cloned);
      canvas.renderAll();
    });
  };

  const toggleObjectLock = () => {
    if (!selectedObject || !canvas) return;
    
    const isLocked = selectedObject.lockMovementX;
    selectedObject.set({
      lockMovementX: !isLocked,
      lockMovementY: !isLocked,
      lockRotation: !isLocked,
      lockScalingX: !isLocked,
      lockScalingY: !isLocked,
      selectable: isLocked
    });
    canvas.renderAll();
  };

  const toggleObjectVisibility = () => {
    if (!selectedObject || !canvas) return;
    
    selectedObject.set('visible', !selectedObject.visible);
    canvas.renderAll();
  };

  const bringToFront = () => {
    if (!selectedObject || !canvas) return;
    canvas.bringObjectToFront(selectedObject);
    canvas.renderAll();
  };

  const sendToBack = () => {
    if (!selectedObject || !canvas) return;
    canvas.sendObjectToBack(selectedObject);
    canvas.renderAll();
  };

  const fontOptions = [
    'Arial', 'Helvetica', 'Times New Roman', 'Georgia', 'Verdana', 
    'Trebuchet MS', 'Arial Black', 'Impact', 'Lucida Console'
  ];

  if (!selectedObject) {
    return (
      <div className="w-80 bg-white border-l border-gray-200 p-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Properties</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center text-gray-500 py-8">
              <Type className="h-8 w-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">Select an object to edit its properties</p>
            </div>
          </CardContent>
        </Card>

        {/* Print Area Settings */}
        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="text-sm">Print Area</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Width (px)</Label>
                <Input
                  type="number"
                  value={printArea.width}
                  onChange={(e) => onPrintAreaChange({
                    ...printArea,
                    width: Number(e.target.value)
                  })}
                  className="text-xs"
                />
              </div>
              <div>
                <Label className="text-xs">Height (px)</Label>
                <Input
                  type="number"
                  value={printArea.height}
                  onChange={(e) => onPrintAreaChange({
                    ...printArea,
                    height: Number(e.target.value)
                  })}
                  className="text-xs"
                />
              </div>
            </div>
            <div className="text-xs text-gray-500">
              Print area: {(printArea.width / printArea.dpi).toFixed(1)}" × {(printArea.height / printArea.dpi).toFixed(1)}" @ {printArea.dpi} DPI
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isText = selectedObject.type === 'textbox' || selectedObject.type === 'text';
  const isImage = selectedObject.type === 'image';
  const isLocked = selectedObject.lockMovementX;

  return (
    <div className="w-80 bg-white border-l border-gray-200 p-4 overflow-y-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            {isText && <Type className="h-4 w-4" />}
            {isImage && <Image className="h-4 w-4" />}
            {!isText && !isImage && <Palette className="h-4 w-4" />}
            {selectedObject.type?.charAt(0).toUpperCase() + selectedObject.type?.slice(1)} Properties
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="transform" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="transform" className="text-xs">Transform</TabsTrigger>
              <TabsTrigger value="style" className="text-xs">Style</TabsTrigger>
              <TabsTrigger value="actions" className="text-xs">Actions</TabsTrigger>
            </TabsList>
            
            <TabsContent value="transform" className="space-y-4 mt-4">
              {/* Position */}
              <div>
                <Label className="text-xs font-medium">Position</Label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <div>
                    <Label className="text-xs text-gray-500">X</Label>
                    <Input
                      type="number"
                      value={objectProperties.left || 0}
                      onChange={(e) => updateObjectProperty('left', Number(e.target.value))}
                      className="text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Y</Label>
                    <Input
                      type="number"
                      value={objectProperties.top || 0}
                      onChange={(e) => updateObjectProperty('top', Number(e.target.value))}
                      className="text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Size */}
              <div>
                <Label className="text-xs font-medium">Size</Label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <div>
                    <Label className="text-xs text-gray-500">Width</Label>
                    <Input
                      type="number"
                      value={objectProperties.width || 0}
                      onChange={(e) => {
                        const newWidth = Number(e.target.value);
                        const scale = newWidth / (selectedObject.width || 1);
                        updateObjectProperty('scaleX', scale);
                      }}
                      className="text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Height</Label>
                    <Input
                      type="number"
                      value={objectProperties.height || 0}
                      onChange={(e) => {
                        const newHeight = Number(e.target.value);
                        const scale = newHeight / (selectedObject.height || 1);
                        updateObjectProperty('scaleY', scale);
                      }}
                      className="text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Rotation */}
              <div>
                <Label className="text-xs font-medium">Rotation</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Input
                    type="number"
                    value={objectProperties.angle || 0}
                    onChange={(e) => updateObjectProperty('angle', Number(e.target.value))}
                    className="text-xs"
                    min="-360"
                    max="360"
                  />
                  <span className="text-xs text-gray-500">°</span>
                </div>
              </div>

              {/* Opacity */}
              <div>
                <Label className="text-xs font-medium">Opacity: {opacity}%</Label>
                <Slider
                  value={[opacity]}
                  onValueChange={(value) => {
                    setOpacity(value[0]);
                    updateObjectProperty('opacity', value[0] / 100);
                  }}
                  max={100}
                  step={1}
                  className="mt-2"
                />
              </div>
            </TabsContent>

            <TabsContent value="style" className="space-y-4 mt-4">
              {isText && (
                <>
                  {/* Text Content */}
                  <div>
                    <Label className="text-xs font-medium">Text Content</Label>
                    <Input
                      value={textContent}
                      onChange={(e) => {
                        setTextContent(e.target.value);
                        updateTextProperty('text', e.target.value);
                      }}
                      className="mt-1 text-xs"
                      placeholder="Enter text"
                    />
                  </div>

                  {/* Font Family */}
                  <div>
                    <Label className="text-xs font-medium">Font Family</Label>
                    <Select value={fontFamily} onValueChange={(value) => {
                      setFontFamily(value);
                      updateTextProperty('fontFamily', value);
                    }}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {fontOptions.map((font) => (
                          <SelectItem key={font} value={font}>
                            {font}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Font Size */}
                  <div>
                    <Label className="text-xs font-medium">Font Size</Label>
                    <Input
                      type="number"
                      value={fontSize}
                      onChange={(e) => {
                        setFontSize(Number(e.target.value));
                        updateTextProperty('fontSize', Number(e.target.value));
                      }}
                      className="mt-1 text-xs"
                      min="8"
                      max="200"
                    />
                  </div>

                  {/* Text Color */}
                  <div>
                    <Label className="text-xs font-medium">Text Color</Label>
                    <Input
                      type="color"
                      value={textColor}
                      onChange={(e) => {
                        setTextColor(e.target.value);
                        updateTextProperty('fill', e.target.value);
                      }}
                      className="mt-1 h-9"
                    />
                  </div>
                </>
              )}

              {!isText && (
                <div>
                  <Label className="text-xs font-medium">Fill Color</Label>
                  <Input
                    type="color"
                    value={selectedObject.fill as string || '#000000'}
                    onChange={(e) => updateObjectProperty('fill', e.target.value)}
                    className="mt-1 h-9"
                  />
                </div>
              )}
            </TabsContent>

            <TabsContent value="actions" className="space-y-3 mt-4">
              {/* Object Actions */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleObjectLock}
                  className="text-xs"
                >
                  {isLocked ? <Unlock className="h-3 w-3 mr-1" /> : <Lock className="h-3 w-3 mr-1" />}
                  {isLocked ? 'Unlock' : 'Lock'}
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleObjectVisibility}
                  className="text-xs"
                >
                  {selectedObject.visible ? <EyeOff className="h-3 w-3 mr-1" /> : <Eye className="h-3 w-3 mr-1" />}
                  {selectedObject.visible ? 'Hide' : 'Show'}
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={duplicateSelectedObject}
                  className="text-xs"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Duplicate
                </Button>
                
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={deleteSelectedObject}
                  className="text-xs"
                >
                  <Trash2 className="h-3 w-3 mr-1" />
                  Delete
                </Button>
              </div>

              <Separator />

              {/* Layer Actions */}
              <div>
                <Label className="text-xs font-medium">Layer Order</Label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={bringToFront}
                    className="text-xs"
                  >
                    Bring Front
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={sendToBack}
                    className="text-xs"
                  >
                    Send Back
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};