import React, { useState } from 'react';
import { Canvas, FabricText, FabricImage, Rect, Circle, Triangle, FabricObject } from 'fabric';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  ChevronDown, 
  ChevronRight, 
  Type, 
  Square, 
  Circle as CircleIcon, 
  Triangle as TriangleIcon,
  Upload,
  Image,
  Palette,
  Layers,
  AlignCenter,
  Grid,
  Search,
  Sparkles,
  ChevronLeft,
  ChevronDoubleLeft
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

interface CompactToolbarProps {
  activeTool: string;
  onToolSelect: (tool: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  selectedObject: FabricObject | null;
  canvas: Canvas | null;
  onObjectAdd: (object: FabricObject) => void;
}

interface ToolSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  tools: ToolItem[];
}

interface ToolItem {
  id: string;
  name: string;
  icon: React.ReactNode;
  action: () => void;
}

export const CompactToolbar: React.FC<CompactToolbarProps> = ({
  activeTool,
  onToolSelect,
  collapsed,
  onToggleCollapse,
  selectedObject,
  canvas,
  onObjectAdd
}) => {
  const [openSections, setOpenSections] = useState<string[]>(['design', 'text']);
  const [textValue, setTextValue] = useState('Your Text Here');
  const [fontSize, setFontSize] = useState(24);
  const [textColor, setTextColor] = useState('#000000');
  const { toast } = useToast();

  const toggleSection = (sectionId: string) => {
    setOpenSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const uploadImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/gif,image/webp';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file && canvas) {
        try {
          // Security validation
          const { FileUploadSecurity } = await import('@/utils/fileUploadSecurity');
          const validation = FileUploadSecurity.validateFile(file, 'images');
          
          if (!validation.isValid) {
            toast({ 
              title: "Upload Failed", 
              description: validation.error?.message || "Invalid file", 
              variant: "destructive" 
            });
            return;
          }

          // Content validation
          const contentValid = await FileUploadSecurity.validateFileContent(file);
          if (!contentValid) {
            toast({ 
              title: "Upload Failed", 
              description: "File content doesn't match file type", 
              variant: "destructive" 
            });
            return;
          }

          // Malicious content scan
          const scanResult = await FileUploadSecurity.scanForMaliciousContent(file);
          if (!scanResult.isSafe) {
            toast({ 
              title: "Upload Failed", 
              description: "File contains potentially dangerous content", 
              variant: "destructive" 
            });
            return;
          }

          const reader = new FileReader();
          reader.onload = async (event) => {
            const imgUrl = event.target?.result as string;
            const img = await FabricImage.fromURL(imgUrl);
            
            // Scale to reasonable size
            img.scaleToWidth(150);
            img.set({
              left: 250,
              top: 300,
              originX: 'center',
              originY: 'center'
            });
            
            onObjectAdd(img);
            toast({ title: "Image Added", description: "Image uploaded to canvas" });
          };
          reader.readAsDataURL(file);
        } catch (error) {
          console.error('Upload error:', error);
          toast({ 
            title: "Upload Failed", 
            description: "Failed to upload image", 
            variant: "destructive" 
          });
        }
      }
    };
    input.click();
  };

  const addText = () => {
    if (!canvas || !textValue.trim()) return;

    const text = new FabricText(textValue, {
      left: 250,
      top: 300,
      fontSize: fontSize,
      fill: textColor,
      originX: 'center',
      originY: 'center',
      fontFamily: 'Arial'
    });

    onObjectAdd(text);
    toast({ title: "Text Added", description: "Text added to canvas" });
  };

  const addShape = (shapeType: string) => {
    if (!canvas) return;

    let shape: FabricObject;
    
    switch (shapeType) {
      case 'rectangle':
        shape = new Rect({
          left: 250,
          top: 300,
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
        shape = new Circle({
          left: 250,
          top: 300,
          radius: 50,
          fill: '#3b82f6',
          stroke: '#1e40af',
          strokeWidth: 2,
          originX: 'center',
          originY: 'center'
        });
        break;
      case 'triangle':
        shape = new Triangle({
          left: 250,
          top: 300,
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

    onObjectAdd(shape);
    toast({ title: "Shape Added", description: `${shapeType} added to canvas` });
  };

  const toolSections: ToolSection[] = [
    {
      id: 'design',
      title: 'Design',
      icon: <Sparkles className="h-4 w-4" />,
      tools: [
        { id: 'upload', name: 'Upload Image', icon: <Upload className="h-4 w-4" />, action: uploadImage },
        { id: 'photos', name: 'Stock Photos', icon: <Search className="h-4 w-4" />, action: () => onToolSelect('photos') },
        { id: 'graphics', name: 'Graphics', icon: <Image className="h-4 w-4" />, action: () => onToolSelect('graphics') }
      ]
    },
    {
      id: 'text',
      title: 'Text',
      icon: <Type className="h-4 w-4" />,
      tools: [
        { id: 'add-text', name: 'Add Text', icon: <Type className="h-4 w-4" />, action: addText }
      ]
    },
    {
      id: 'shapes',
      title: 'Shapes',
      icon: <Square className="h-4 w-4" />,
      tools: [
        { id: 'rectangle', name: 'Rectangle', icon: <Square className="h-4 w-4" />, action: () => addShape('rectangle') },
        { id: 'circle', name: 'Circle', icon: <CircleIcon className="h-4 w-4" />, action: () => addShape('circle') },
        { id: 'triangle', name: 'Triangle', icon: <TriangleIcon className="h-4 w-4" />, action: () => addShape('triangle') }
      ]
    },
    {
      id: 'organize',
      title: 'Organize',
      icon: <Layers className="h-4 w-4" />,
      tools: [
        { id: 'layers', name: 'Layers', icon: <Layers className="h-4 w-4" />, action: () => onToolSelect('layers') },
        { id: 'align', name: 'Align', icon: <AlignCenter className="h-4 w-4" />, action: () => onToolSelect('align') },
        { id: 'grid', name: 'Grid', icon: <Grid className="h-4 w-4" />, action: () => onToolSelect('grid') }
      ]
    }
  ];

  if (collapsed) {
    return (
      <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className="mb-4"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        
        {toolSections.map((section) => (
          <Button
            key={section.id}
            variant="ghost"
            size="sm"
            className="mb-2 p-2"
            onClick={() => toggleSection(section.id)}
            title={section.title}
          >
            {section.icon}
          </Button>
        ))}
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Design Tools</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </div>

      {/* Scrollable Tool Sections */}
      <div className="flex-1 overflow-y-auto p-2">
        {toolSections.map((section) => (
          <Card key={section.id} className="mb-3 border-0 shadow-sm">
            <Collapsible
              open={openSections.includes(section.id)}
              onOpenChange={() => toggleSection(section.id)}
            >
              <CollapsibleTrigger asChild>
                <Button
                  variant="ghost"
                  className="w-full justify-between p-3 h-auto hover:bg-gray-50"
                >
                  <div className="flex items-center gap-2">
                    {section.icon}
                    <span className="font-medium">{section.title}</span>
                  </div>
                  {openSections.includes(section.id) ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
              
              <CollapsibleContent>
                <CardContent className="p-2 pt-0">
                  <div className="space-y-1">
                    {section.tools.map((tool) => (
                      <Button
                        key={tool.id}
                        variant={activeTool === tool.id ? "default" : "ghost"}
                        className="w-full justify-start text-sm h-9"
                        onClick={tool.action}
                      >
                        {tool.icon}
                        <span className="ml-2">{tool.name}</span>
                      </Button>
                    ))}
                  </div>
                  
                  {/* Text Controls */}
                  {section.id === 'text' && openSections.includes(section.id) && (
                    <div className="mt-3 space-y-3 p-2 bg-gray-50 rounded-lg">
                      <div>
                        <Label htmlFor="text-input" className="text-xs font-medium">Text Content</Label>
                        <Input
                          id="text-input"
                          value={textValue}
                          onChange={(e) => setTextValue(e.target.value)}
                          placeholder="Enter your text"
                          className="mt-1"
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label htmlFor="font-size" className="text-xs font-medium">Size</Label>
                          <Input
                            id="font-size"
                            type="number"
                            value={fontSize}
                            onChange={(e) => setFontSize(Number(e.target.value))}
                            min="8"
                            max="200"
                            className="mt-1"
                          />
                        </div>
                        
                        <div>
                          <Label htmlFor="text-color" className="text-xs font-medium">Color</Label>
                          <Input
                            id="text-color"
                            type="color"
                            value={textColor}
                            onChange={(e) => setTextColor(e.target.value)}
                            className="mt-1 h-9"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        ))}
      </div>
    </div>
  );
};