import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Canvas, Text, Object as FabricObject } from 'fabric';
import { useToast } from '@/hooks/use-toast';
import { 
  Type,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Palette,
  Layers,
  Shadow,
  Sparkles,
  Zap,
  Eye,
  EyeOff,
  RotateCw,
  Move,
  Copy,
  Trash2,
  Settings,
  Heart,
  Star,
  Crown,
  Gradient,
  Outline,
  ChevronDown,
  Plus,
  Minus,
  ArrowUpDown,
  LineHeight,
  LetterSpacing,
  Baseline,
  Font,
  Brush
} from 'lucide-react';

interface AdvancedTypographyProps {
  canvas: Canvas | null;
  selectedObject: FabricObject | null;
  onTextCreate?: (text: Text) => void;
  onTextUpdate?: (text: Text) => void;
}

interface FontPairing {
  id: string;
  name: string;
  heading: string;
  body: string;
  description: string;
  category: 'modern' | 'classic' | 'creative' | 'minimal';
  preview: string;
}

interface TextEffectSettings {
  shadowColor?: string;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowBlur?: number;
  strokeColor?: string;
  strokeWidth?: number;
  gradientColors?: string[];
  glowColor?: string;
  glowIntensity?: number;
  patternUrl?: string;
  [key: string]: string | number | string[] | undefined;
}

interface TextEffect {
  id: string;
  name: string;
  type: 'shadow' | 'outline' | 'gradient' | 'glow' | 'pattern' | '3d';
  preview: string;
  settings: TextEffectSettings;
}

type FontWeight = 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
type TextAlign = 'left' | 'center' | 'right' | 'justify';
type TextDecoration = 'none' | 'underline' | 'line-through' | 'overline';

export const AdvancedTypography: React.FC<AdvancedTypographyProps> = ({
  canvas,
  selectedObject,
  onTextCreate,
  onTextUpdate
}) => {
  const { toast } = useToast();

  // State for text properties
  const [textContent, setTextContent] = useState('Your text here');
  const [fontFamily, setFontFamily] = useState('Arial');
  const [fontSize, setFontSize] = useState(32);
  const [fontWeight, setFontWeight] = useState<FontWeight>('normal');
  const [textAlign, setTextAlign] = useState<TextAlign>('left');
  const [textDecoration, setTextDecoration] = useState<TextDecoration>('none');
  const [lineHeight, setLineHeight] = useState(1.2);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [textColor, setTextColor] = useState('#000000');
  const [backgroundColor, setbackgroundColor] = useState('transparent');
  
  // Advanced styling states
  const [shadowEnabled, setShadowEnabled] = useState(false);
  const [shadowColor, setShadowColor] = useState('#000000');
  const [shadowBlur, setShadowBlur] = useState(3);
  const [shadowOffsetX, setShadowOffsetX] = useState(2);
  const [shadowOffsetY, setShadowOffsetY] = useState(2);
  
  const [outlineEnabled, setOutlineEnabled] = useState(false);
  const [outlineColor, setOutlineColor] = useState('#000000');
  const [outlineWidth, setOutlineWidth] = useState(1);
  
  const [gradientEnabled, setGradientEnabled] = useState(false);
  const [gradientColors, setGradientColors] = useState(['#ff6b6b', '#4ecdc4']);
  const [gradientDirection, setGradientDirection] = useState(0);
  
  // UI states
  const [activeTab, setActiveTab] = useState<'basics' | 'effects' | 'pairing' | 'presets'>('basics');
  const [showFontMenu, setShowFontMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Font collections and effects
  const googleFonts = [
    'Open Sans', 'Roboto', 'Lato', 'Montserrat', 'Source Sans Pro',
    'Oswald', 'Raleway', 'PT Sans', 'Lora', 'Merriweather',
    'Playfair Display', 'Dancing Script', 'Lobster', 'Pacifico', 'Comfortaa',
    'Righteous', 'Bebas Neue', 'Anton', 'Fredoka One', 'Quicksand'
  ];

  const fontPairings: FontPairing[] = [
    {
      id: 'modern-1',
      name: 'Modern Professional',
      heading: 'Montserrat',
      body: 'Open Sans',
      description: 'Clean and professional for business content',
      category: 'modern',
      preview: 'Aa'
    },
    {
      id: 'classic-1',
      name: 'Elegant Classic',
      heading: 'Playfair Display',
      body: 'Lora',
      description: 'Sophisticated serif combination',
      category: 'classic',
      preview: 'Aa'
    },
    {
      id: 'creative-1',
      name: 'Creative Bold',
      heading: 'Bebas Neue',
      body: 'Roboto',
      description: 'Strong headlines with readable body text',
      category: 'creative',
      preview: 'Aa'
    },
    {
      id: 'minimal-1',
      name: 'Minimal Clean',
      heading: 'Raleway',
      body: 'Source Sans Pro',
      description: 'Minimalist and clean aesthetic',
      category: 'minimal',
      preview: 'Aa'
    }
  ];

  const textEffects: TextEffect[] = [
    {
      id: 'shadow-soft',
      name: 'Soft Shadow',
      type: 'shadow',
      preview: '🌫️',
      settings: { blur: 4, offsetX: 2, offsetY: 2, color: 'rgba(0,0,0,0.3)' }
    },
    {
      id: 'shadow-hard',
      name: 'Hard Shadow',
      type: 'shadow',
      preview: '🔲',
      settings: { blur: 0, offsetX: 3, offsetY: 3, color: '#000000' }
    },
    {
      id: 'outline-thin',
      name: 'Thin Outline',
      type: 'outline',
      preview: '⭕',
      settings: { width: 1, color: '#000000' }
    },
    {
      id: 'outline-thick',
      name: 'Thick Outline',
      type: 'outline',
      preview: '⭕',
      settings: { width: 3, color: '#ffffff' }
    },
    {
      id: 'gradient-sunset',
      name: 'Sunset Gradient',
      type: 'gradient',
      preview: '🌅',
      settings: { colors: ['#ff6b6b', '#ffa500'], direction: 45 }
    },
    {
      id: 'gradient-ocean',
      name: 'Ocean Gradient',
      type: 'gradient',
      preview: '🌊',
      settings: { colors: ['#4ecdc4', '#44a08d'], direction: 90 }
    }
  ];

  // Update text properties when selected object changes
  useEffect(() => {
    if (selectedObject && selectedObject.type === 'text') {
      const textObj = selectedObject as Text;
      setTextContent(textObj.text || '');
      setFontFamily(textObj.fontFamily || 'Arial');
      setFontSize(textObj.fontSize || 32);
      setFontWeight((textObj.fontWeight as FontWeight) || 'normal');
      setTextAlign((textObj.textAlign as TextAlign) || 'left');
      setLineHeight(textObj.lineHeight || 1.2);
      setTextColor(textObj.fill as string || '#000000');
      
      // Check for effects
      const shadow = textObj.shadow;
      if (shadow) {
        setShadowEnabled(true);
        setShadowColor(shadow.color || '#000000');
        setShadowBlur(shadow.blur || 3);
        setShadowOffsetX(shadow.offsetX || 2);
        setShadowOffsetY(shadow.offsetY || 2);
      } else {
        setShadowEnabled(false);
      }
      
      const stroke = textObj.stroke;
      if (stroke && textObj.strokeWidth) {
        setOutlineEnabled(true);
        setOutlineColor(stroke as string);
        setOutlineWidth(textObj.strokeWidth);
      } else {
        setOutlineEnabled(false);
      }
    }
  }, [selectedObject]);

  const createNewText = useCallback(() => {
    if (!canvas) return;

    const text = new Text(textContent, {
      left: canvas.getWidth() / 2,
      top: canvas.getHeight() / 2,
      fontFamily: fontFamily,
      fontSize: fontSize,
      fontWeight: fontWeight,
      textAlign: textAlign,
      lineHeight: lineHeight,
      charSpacing: letterSpacing,
      fill: textColor,
      originX: 'center',
      originY: 'center'
    });

    applyTextEffects(text);
    
    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.renderAll();

    if (onTextCreate) {
      onTextCreate(text);
    }

    toast({
      title: "Text Added",
      description: "New text element has been created",
      duration: 2000
    });
  }, [canvas, textContent, fontFamily, fontSize, fontWeight, textAlign, lineHeight, letterSpacing, textColor, onTextCreate]);

  const updateSelectedText = useCallback(() => {
    if (!canvas || !selectedObject || selectedObject.type !== 'text') return;

    const textObj = selectedObject as Text;
    
    textObj.set({
      text: textContent,
      fontFamily: fontFamily,
      fontSize: fontSize,
      fontWeight: fontWeight,
      textAlign: textAlign,
      lineHeight: lineHeight,
      charSpacing: letterSpacing,
      fill: textColor
    });

    applyTextEffects(textObj);
    
    canvas.renderAll();

    if (onTextUpdate) {
      onTextUpdate(textObj);
    }
  }, [canvas, selectedObject, textContent, fontFamily, fontSize, fontWeight, textAlign, lineHeight, letterSpacing, textColor, onTextUpdate]);

  const applyTextEffects = (textObj: Text) => {
    // Apply shadow
    if (shadowEnabled) {
      textObj.set({
        shadow: {
          color: shadowColor,
          blur: shadowBlur,
          offsetX: shadowOffsetX,
          offsetY: shadowOffsetY
        }
      });
    } else {
      textObj.set({ shadow: null });
    }

    // Apply outline
    if (outlineEnabled) {
      textObj.set({
        stroke: outlineColor,
        strokeWidth: outlineWidth,
        strokeLineJoin: 'round',
        strokeLineCap: 'round'
      });
    } else {
      textObj.set({
        stroke: '',
        strokeWidth: 0
      });
    }

    // Apply gradient
    if (gradientEnabled && gradientColors.length >= 2) {
      const gradient = new fabric.Gradient({
        type: 'linear',
        coords: {
          x1: 0,
          y1: 0,
          x2: Math.cos(gradientDirection * Math.PI / 180),
          y2: Math.sin(gradientDirection * Math.PI / 180)
        },
        colorStops: gradientColors.map((color, index) => ({
          offset: index / (gradientColors.length - 1),
          color: color
        }))
      });
      textObj.set({ fill: gradient });
    }
  };

  const applyFontPairing = (pairing: FontPairing) => {
    if (!canvas) return;

    const activeObject = canvas.getActiveObject();
    if (activeObject && activeObject.type === 'text') {
      const isHeading = (activeObject as Text).fontSize! > 24;
      const newFont = isHeading ? pairing.heading : pairing.body;
      
      (activeObject as Text).set({ fontFamily: newFont });
      setFontFamily(newFont);
      canvas.renderAll();
      
      toast({
        title: "Font Pairing Applied",
        description: `Applied ${pairing.name} pairing`,
        duration: 2000
      });
    }
  };

  const applyTextEffect = (effect: TextEffect) => {
    if (!canvas) return;

    const activeObject = canvas.getActiveObject();
    if (activeObject && activeObject.type === 'text') {
      const textObj = activeObject as Text;
      
      switch (effect.type) {
        case 'shadow':
          setShadowEnabled(true);
          setShadowColor(effect.settings.color);
          setShadowBlur(effect.settings.blur);
          setShadowOffsetX(effect.settings.offsetX);
          setShadowOffsetY(effect.settings.offsetY);
          break;
        case 'outline':
          setOutlineEnabled(true);
          setOutlineColor(effect.settings.color);
          setOutlineWidth(effect.settings.width);
          break;
        case 'gradient':
          setGradientEnabled(true);
          setGradientColors(effect.settings.colors);
          setGradientDirection(effect.settings.direction);
          break;
      }
      
      // Apply the effect
      setTimeout(() => {
        applyTextEffects(textObj);
        canvas.renderAll();
      }, 100);
      
      toast({
        title: "Effect Applied",
        description: `Applied ${effect.name} effect`,
        duration: 2000
      });
    }
  };

  const duplicateText = () => {
    if (!canvas || !selectedObject || selectedObject.type !== 'text') return;

    const textObj = selectedObject as Text;
    textObj.clone((cloned: Text) => {
      cloned.set({
        left: cloned.left! + 20,
        top: cloned.top! + 20
      });
      canvas.add(cloned);
      canvas.setActiveObject(cloned);
      canvas.renderAll();
    });
  };

  const deleteText = () => {
    if (!canvas || !selectedObject || selectedObject.type !== 'text') return;

    canvas.remove(selectedObject);
    canvas.renderAll();
    
    toast({
      title: "Text Deleted",
      description: "Text element has been removed",
      duration: 2000
    });
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Type className="w-5 h-5" />
          Advanced Typography
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Text Input and Quick Actions */}
        <div className="space-y-3">
          <Textarea
            placeholder="Enter your text..."
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            className="min-h-[80px] resize-none"
          />
          
          <div className="flex gap-2">
            <Button onClick={createNewText} className="flex-1">
              <Plus className="w-4 h-4 mr-2" />
              Add Text
            </Button>
            {selectedObject?.type === 'text' && (
              <>
                <Button variant="outline" size="icon" onClick={duplicateText}>
                  <Copy className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="icon" onClick={deleteText}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="basics">Basics</TabsTrigger>
            <TabsTrigger value="effects">Effects</TabsTrigger>
            <TabsTrigger value="pairing">Pairing</TabsTrigger>
            <TabsTrigger value="presets">Presets</TabsTrigger>
          </TabsList>

          {/* Basics Tab */}
          <TabsContent value="basics" className="space-y-4">
            {/* Font Family */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Font Family</label>
              <Select value={fontFamily} onValueChange={setFontFamily}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {googleFonts.map((font) => (
                    <SelectItem key={font} value={font} className="font-family-preview" style={{ fontFamily: font }}>
                      {font}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Font Size */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Font Size: {fontSize}px
              </label>
              <Slider
                value={[fontSize]}
                onValueChange={(value) => setFontSize(value[0])}
                max={200}
                min={8}
                step={1}
                className="w-full"
              />
            </div>

            {/* Font Weight and Style */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Weight</label>
                <Select value={fontWeight} onValueChange={(value: FontWeight) => setFontWeight(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="100">Thin</SelectItem>
                    <SelectItem value="200">Extra Light</SelectItem>
                    <SelectItem value="300">Light</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="500">Medium</SelectItem>
                    <SelectItem value="600">Semi Bold</SelectItem>
                    <SelectItem value="bold">Bold</SelectItem>
                    <SelectItem value="800">Extra Bold</SelectItem>
                    <SelectItem value="900">Black</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Align</label>
                <div className="grid grid-cols-4 gap-1">
                  <Button
                    variant={textAlign === 'left' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTextAlign('left')}
                  >
                    <AlignLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={textAlign === 'center' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTextAlign('center')}
                  >
                    <AlignCenter className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={textAlign === 'right' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTextAlign('right')}
                  >
                    <AlignRight className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={textAlign === 'justify' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTextAlign('justify')}
                  >
                    <AlignJustify className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Line Height and Letter Spacing */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Line Height: {lineHeight.toFixed(1)}
                </label>
                <Slider
                  value={[lineHeight]}
                  onValueChange={(value) => setLineHeight(value[0])}
                  max={3}
                  min={0.5}
                  step={0.1}
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Letter Spacing: {letterSpacing}
                </label>
                <Slider
                  value={[letterSpacing]}
                  onValueChange={(value) => setLetterSpacing(value[0])}
                  max={20}
                  min={-5}
                  step={0.5}
                  className="w-full"
                />
              </div>
            </div>

            {/* Text Color */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Text Color</label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="w-12 h-8 rounded border"
                />
                <Input
                  type="text"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="flex-1"
                />
              </div>
            </div>

            {/* Update Button */}
            {selectedObject?.type === 'text' && (
              <Button onClick={updateSelectedText} className="w-full">
                Update Selected Text
              </Button>
            )}
          </TabsContent>

          {/* Effects Tab */}
          <TabsContent value="effects" className="space-y-4">
            {/* Shadow Effect */}
            <div className="border rounded-lg p-3 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Drop Shadow</label>
                <Button
                  variant={shadowEnabled ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setShadowEnabled(!shadowEnabled)}
                >
                  {shadowEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </Button>
              </div>
              
              {shadowEnabled && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={shadowColor}
                      onChange={(e) => setShadowColor(e.target.value)}
                      className="w-8 h-8 rounded border"
                    />
                    <Input
                      type="text"
                      value={shadowColor}
                      onChange={(e) => setShadowColor(e.target.value)}
                      className="flex-1"
                      placeholder="Shadow color"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-gray-600">Blur: {shadowBlur}</label>
                      <Slider
                        value={[shadowBlur]}
                        onValueChange={(value) => setShadowBlur(value[0])}
                        max={20}
                        min={0}
                        step={1}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-600">X: {shadowOffsetX}</label>
                      <Slider
                        value={[shadowOffsetX]}
                        onValueChange={(value) => setShadowOffsetX(value[0])}
                        max={20}
                        min={-20}
                        step={1}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-xs text-gray-600">Y: {shadowOffsetY}</label>
                    <Slider
                      value={[shadowOffsetY]}
                      onValueChange={(value) => setShadowOffsetY(value[0])}
                      max={20}
                      min={-20}
                      step={1}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Outline Effect */}
            <div className="border rounded-lg p-3 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Outline/Stroke</label>
                <Button
                  variant={outlineEnabled ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setOutlineEnabled(!outlineEnabled)}
                >
                  {outlineEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </Button>
              </div>
              
              {outlineEnabled && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={outlineColor}
                      onChange={(e) => setOutlineColor(e.target.value)}
                      className="w-8 h-8 rounded border"
                    />
                    <Input
                      type="text"
                      value={outlineColor}
                      onChange={(e) => setOutlineColor(e.target.value)}
                      className="flex-1"
                      placeholder="Outline color"
                    />
                  </div>
                  
                  <div>
                    <label className="text-xs text-gray-600">Width: {outlineWidth}</label>
                    <Slider
                      value={[outlineWidth]}
                      onValueChange={(value) => setOutlineWidth(value[0])}
                      max={10}
                      min={1}
                      step={0.5}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Gradient Effect */}
            <div className="border rounded-lg p-3 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Gradient Fill</label>
                <Button
                  variant={gradientEnabled ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setGradientEnabled(!gradientEnabled)}
                >
                  {gradientEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </Button>
              </div>
              
              {gradientEnabled && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    {gradientColors.map((color, index) => (
                      <div key={index} className="flex-1">
                        <input
                          type="color"
                          value={color}
                          onChange={(e) => {
                            const newColors = [...gradientColors];
                            newColors[index] = e.target.value;
                            setGradientColors(newColors);
                          }}
                          className="w-full h-8 rounded border"
                        />
                      </div>
                    ))}
                  </div>
                  
                  <div>
                    <label className="text-xs text-gray-600">Direction: {gradientDirection}°</label>
                    <Slider
                      value={[gradientDirection]}
                      onValueChange={(value) => setGradientDirection(value[0])}
                      max={360}
                      min={0}
                      step={15}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Quick Effect Presets */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-3 block">Quick Effects</label>
              <div className="grid grid-cols-2 gap-2">
                {textEffects.map((effect) => (
                  <Button
                    key={effect.id}
                    variant="outline"
                    size="sm"
                    onClick={() => applyTextEffect(effect)}
                    className="flex items-center gap-2 h-12"
                  >
                    <span className="text-lg">{effect.preview}</span>
                    <span className="text-xs">{effect.name}</span>
                  </Button>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Font Pairing Tab */}
          <TabsContent value="pairing" className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">Font Pairings</h3>
              <p className="text-xs text-gray-600 mb-4">
                Professional font combinations that work well together
              </p>
              
              <div className="space-y-3">
                {fontPairings.map((pairing) => (
                  <Card key={pairing.id} className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => applyFontPairing(pairing)}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="text-2xl font-bold" style={{ fontFamily: pairing.heading }}>
                            {pairing.preview}
                          </div>
                          <div>
                            <h4 className="font-medium text-sm">{pairing.name}</h4>
                            <p className="text-xs text-gray-600">{pairing.description}</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {pairing.category}
                        </Badge>
                      </div>
                      
                      <div className="text-xs text-gray-500">
                        <span className="font-medium">Heading:</span> {pairing.heading} • 
                        <span className="font-medium">Body:</span> {pairing.body}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Presets Tab */}
          <TabsContent value="presets" className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">Style Presets</h3>
              
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="h-16 flex flex-col items-center gap-1"
                  onClick={() => {
                    setFontFamily('Playfair Display');
                    setFontSize(48);
                    setFontWeight('bold');
                    setTextColor('#2c3e50');
                    setShadowEnabled(true);
                    setShadowColor('rgba(0,0,0,0.2)');
                    setShadowBlur(4);
                    setShadowOffsetX(2);
                    setShadowOffsetY(2);
                  }}
                >
                  <Crown className="w-5 h-5" />
                  <span className="text-xs">Elegant Header</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="h-16 flex flex-col items-center gap-1"
                  onClick={() => {
                    setFontFamily('Bebas Neue');
                    setFontSize(64);
                    setFontWeight('bold');
                    setTextColor('#e74c3c');
                    setOutlineEnabled(true);
                    setOutlineColor('#ffffff');
                    setOutlineWidth(2);
                  }}
                >
                  <Zap className="w-5 h-5" />
                  <span className="text-xs">Bold Impact</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="h-16 flex flex-col items-center gap-1"
                  onClick={() => {
                    setFontFamily('Lora');
                    setFontSize(24);
                    setFontWeight('normal');
                    setTextColor('#34495e');
                    setLineHeight(1.6);
                    setLetterSpacing(0.5);
                  }}
                >
                  <Settings className="w-5 h-5" />
                  <span className="text-xs">Body Text</span>
                </Button>
                
                <Button
                  variant="outline"
                  className="h-16 flex flex-col items-center gap-1"
                  onClick={() => {
                    setFontFamily('Dancing Script');
                    setFontSize(40);
                    setFontWeight('bold');
                    setGradientEnabled(true);
                    setGradientColors(['#ff6b6b', '#4ecdc4']);
                    setGradientDirection(45);
                  }}
                >
                  <Heart className="w-5 h-5" />
                  <span className="text-xs">Script Style</span>
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
