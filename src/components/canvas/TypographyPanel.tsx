import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Type,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Palette,
  Sparkles,
  Search,
  Download,
  Loader2,
  Heart,
  Star,
  Wand2,
  Layers,
  Plus
} from 'lucide-react';
import { 
  TypographyEngine, 
  FontProvider, 
  TypographyStyle, 
  TextEffect, 
  FontPair 
} from '@/utils/typographyEngine';
import { fabric } from 'fabric';

interface TypographyPanelProps {
  canvas: fabric.Canvas | null;
  selectedObject: fabric.Text | null;
  className?: string;
}

export const TypographyPanel: React.FC<TypographyPanelProps> = ({
  canvas,
  selectedObject,
  className = ''
}) => {
  const [typographyEngine] = useState(() => new TypographyEngine());
  const [fonts, setFonts] = useState<FontProvider[]>([]);
  const [fontPairs, setFontPairs] = useState<FontPair[]>([]);
  const [textEffects, setTextEffects] = useState<TextEffect[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [currentStyle, setCurrentStyle] = useState<Partial<TypographyStyle>>({
    fontFamily: 'Inter',
    fontSize: 16,
    fontWeight: 400,
    fontStyle: 'normal',
    lineHeight: 1.5,
    letterSpacing: 0,
    textAlign: 'left',
    textDecoration: 'none',
    textTransform: 'none',
    color: '#000000'
  });

  const categories = [
    { id: 'all', name: 'All Fonts', icon: Type },
    { id: 'sans-serif', name: 'Sans Serif', icon: Type },
    { id: 'serif', name: 'Serif', icon: Type },
    { id: 'display', name: 'Display', icon: Sparkles },
    { id: 'handwriting', name: 'Handwriting', icon: Heart },
    { id: 'monospace', name: 'Monospace', icon: Layers }
  ];

  // Load fonts and effects on mount
  useEffect(() => {
    loadFonts();
    loadEffects();
  }, []);

  // Update current style when object selection changes
  useEffect(() => {
    if (selectedObject) {
      setCurrentStyle({
        fontFamily: selectedObject.fontFamily || 'Inter',
        fontSize: selectedObject.fontSize || 16,
        fontWeight: selectedObject.fontWeight || 400,
        fontStyle: selectedObject.fontStyle || 'normal',
        lineHeight: selectedObject.lineHeight || 1.5,
        letterSpacing: (selectedObject.charSpacing || 0) / 1000,
        textAlign: selectedObject.textAlign || 'left',
        textDecoration: selectedObject.underline ? 'underline' : 
                       selectedObject.linethrough ? 'line-through' : 'none',
        textTransform: 'none',
        color: selectedObject.fill?.toString() || '#000000'
      });
    }
  }, [selectedObject]);

  const loadFonts = async () => {
    setLoading(true);
    try {
      const popularFonts = await typographyEngine.getPopularFonts();
      const searchResults = await typographyEngine.searchFonts(searchQuery, selectedCategory === 'all' ? undefined : selectedCategory);
      setFonts(searchResults);
      setFontPairs(typographyEngine.getFontPairs());
    } catch (error) {
      console.error('Failed to load fonts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEffects = () => {
    setTextEffects(typographyEngine.getTextEffects());
  };

  const handleFontSelect = async (font: FontProvider) => {
    if (!selectedObject) return;

    setLoading(true);
    try {
      // Load font
      await typographyEngine.loadGoogleFont(font);
      
      // Apply to selected object
      selectedObject.set({ fontFamily: font.name });
      canvas?.renderAll();
      
      // Update current style
      setCurrentStyle(prev => ({ ...prev, fontFamily: font.name }));
    } catch (error) {
      console.error('Failed to apply font:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFontPairSelect = async (pair: FontPair) => {
    if (!canvas) return;

    setLoading(true);
    try {
      // Load both fonts
      await Promise.all([
        typographyEngine.loadGoogleFont(pair.header),
        typographyEngine.loadGoogleFont(pair.body)
      ]);

      // Apply to selected object or create new text
      if (selectedObject) {
        selectedObject.set({ fontFamily: pair.header.name, fontSize: 32, fontWeight: 700 });
        canvas.renderAll();
      } else {
        // Create example text with both fonts
        const headerText = await typographyEngine.createSmartText('Header Text', {
          style: 'display',
          purpose: 'title',
          size: 'large'
        });
        
        const bodyText = await typographyEngine.createSmartText('Body text example', {
          style: 'body',
          purpose: 'body',
          size: 'medium'
        });

        headerText.set({ fontFamily: pair.header.name, top: 100, left: 100 });
        bodyText.set({ fontFamily: pair.body.name, top: 150, left: 100 });

        canvas.add(headerText);
        canvas.add(bodyText);
        canvas.renderAll();
      }
    } catch (error) {
      console.error('Failed to apply font pair:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEffectSelect = (effect: TextEffect) => {
    if (!selectedObject) return;

    typographyEngine.applyTextEffect(selectedObject, effect);
    canvas?.renderAll();
  };

  const handleStyleChange = (property: keyof TypographyStyle, value: any) => {
    if (!selectedObject) return;

    const newStyle = { ...currentStyle, [property]: value };
    setCurrentStyle(newStyle);

    // Apply to fabric object
    typographyEngine.applyTypographyStyle(selectedObject, { [property]: value });
    canvas?.renderAll();
  };

  const createSmartText = async (purpose: 'logo' | 'title' | 'subtitle' | 'body' | 'button') => {
    if (!canvas) return;

    try {
      const text = await typographyEngine.createSmartText(`${purpose} text`, {
        purpose,
        mood: 'professional',
        size: 'medium'
      });

      // Position at canvas center
      text.set({
        left: (canvas.width || 400) / 2,
        top: (canvas.height || 500) / 2,
        originX: 'center',
        originY: 'center'
      });

      canvas.add(text);
      canvas.setActiveObject(text);
      canvas.renderAll();
    } catch (error) {
      console.error('Failed to create smart text:', error);
    }
  };

  const optimizeForPrint = () => {
    if (!selectedObject) return;

    typographyEngine.optimizeForPrint(selectedObject);
    canvas?.renderAll();
  };

  return (
    <div className={`space-y-[var(--space-4)] ${className}`}>
      {/* Typography Panel Header */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <Type className="w-5 h-5 text-[var(--color-accent-600)]" />
            Typography
            {selectedObject && (
              <Badge className="bg-[var(--color-accent-100)] text-[var(--color-accent-700)]">
                Text Selected
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Quick Actions */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-body">Quick Create</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-[var(--space-2)]">
            {[
              { id: 'title', label: 'Title', icon: Type },
              { id: 'subtitle', label: 'Subtitle', icon: Type },
              { id: 'body', label: 'Body', icon: Type },
              { id: 'button', label: 'Button', icon: Plus }
            ].map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                variant="outline"
                size="sm"
                onClick={() => createSmartText(id as any)}
                className="flex items-center gap-[var(--space-2)]"
              >
                <Icon className="w-3 h-3" />
                {label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedObject && (
        <>
          {/* Text Formatting */}
          <Card className="border-[var(--color-accent-200)]">
            <CardHeader>
              <CardTitle className="text-body">Format</CardTitle>
            </CardHeader>
            <CardContent className="space-y-[var(--space-4)]">
              
              {/* Font Size */}
              <div className="space-y-2">
                <label className="text-small font-medium">Font Size</label>
                <div className="flex items-center gap-[var(--space-2)]">
                  <Slider
                    value={[currentStyle.fontSize || 16]}
                    onValueChange={([value]) => handleStyleChange('fontSize', value)}
                    min={8}
                    max={120}
                    step={1}
                    className="flex-1"
                  />
                  <span className="text-small text-[var(--color-text-muted)] w-8">
                    {currentStyle.fontSize}px
                  </span>
                </div>
              </div>

              {/* Font Weight */}
              <div className="space-y-2">
                <label className="text-small font-medium">Font Weight</label>
                <div className="flex items-center gap-[var(--space-1)]">
                  {[300, 400, 500, 600, 700, 800, 900].map(weight => (
                    <Button
                      key={weight}
                      variant={currentStyle.fontWeight === weight ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleStyleChange('fontWeight', weight)}
                      className="px-2 py-1 text-xs"
                    >
                      {weight}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Text Style */}
              <div className="space-y-2">
                <label className="text-small font-medium">Style</label>
                <div className="flex items-center gap-[var(--space-1)]">
                  <Button
                    variant={currentStyle.fontStyle === 'italic' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleStyleChange('fontStyle', currentStyle.fontStyle === 'italic' ? 'normal' : 'italic')}
                    className="px-2 py-1"
                  >
                    <Italic className="w-3 h-3" />
                  </Button>
                  <Button
                    variant={currentStyle.textDecoration === 'underline' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleStyleChange('textDecoration', currentStyle.textDecoration === 'underline' ? 'none' : 'underline')}
                    className="px-2 py-1"
                  >
                    <Underline className="w-3 h-3" />
                  </Button>
                  <Button
                    variant={currentStyle.textDecoration === 'line-through' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleStyleChange('textDecoration', currentStyle.textDecoration === 'line-through' ? 'none' : 'line-through')}
                    className="px-2 py-1"
                  >
                    <Strikethrough className="w-3 h-3" />
                  </Button>
                </div>
              </div>

              {/* Text Alignment */}
              <div className="space-y-2">
                <label className="text-small font-medium">Alignment</label>
                <div className="flex items-center gap-[var(--space-1)]">
                  {[
                    { align: 'left', icon: AlignLeft },
                    { align: 'center', icon: AlignCenter },
                    { align: 'right', icon: AlignRight },
                    { align: 'justify', icon: AlignJustify }
                  ].map(({ align, icon: Icon }) => (
                    <Button
                      key={align}
                      variant={currentStyle.textAlign === align ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleStyleChange('textAlign', align)}
                      className="px-2 py-1"
                    >
                      <Icon className="w-3 h-3" />
                    </Button>
                  ))}
                </div>
              </div>

              {/* Line Height */}
              <div className="space-y-2">
                <label className="text-small font-medium">Line Height</label>
                <div className="flex items-center gap-[var(--space-2)]">
                  <Slider
                    value={[currentStyle.lineHeight || 1.5]}
                    onValueChange={([value]) => handleStyleChange('lineHeight', value)}
                    min={1}
                    max={3}
                    step={0.1}
                    className="flex-1"
                  />
                  <span className="text-small text-[var(--color-text-muted)] w-8">
                    {currentStyle.lineHeight?.toFixed(1)}
                  </span>
                </div>
              </div>

              {/* Letter Spacing */}
              <div className="space-y-2">
                <label className="text-small font-medium">Letter Spacing</label>
                <div className="flex items-center gap-[var(--space-2)]">
                  <Slider
                    value={[currentStyle.letterSpacing || 0]}
                    onValueChange={([value]) => handleStyleChange('letterSpacing', value)}
                    min={-0.1}
                    max={0.2}
                    step={0.01}
                    className="flex-1"
                  />
                  <span className="text-small text-[var(--color-text-muted)] w-8">
                    {currentStyle.letterSpacing?.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Text Color */}
              <div className="space-y-2">
                <label className="text-small font-medium">Color</label>
                <div className="flex items-center gap-[var(--space-2)]">
                  <input
                    type="color"
                    value={currentStyle.color || '#000000'}
                    onChange={(e) => handleStyleChange('color', e.target.value)}
                    className="w-8 h-8 rounded border border-[var(--color-border)] cursor-pointer"
                  />
                  <Input
                    value={currentStyle.color || '#000000'}
                    onChange={(e) => handleStyleChange('color', e.target.value)}
                    className="text-small"
                    placeholder="#000000"
                  />
                </div>
              </div>

              {/* Print Optimization */}
              <Button
                onClick={optimizeForPrint}
                variant="outline"
                size="sm"
                className="w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Optimize for Print
              </Button>
            </CardContent>
          </Card>
        </>
      )}

      {/* Font Selection */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-body">Fonts</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="fonts" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="fonts">Fonts</TabsTrigger>
              <TabsTrigger value="pairs">Pairs</TabsTrigger>
              <TabsTrigger value="effects">Effects</TabsTrigger>
            </TabsList>
            
            <TabsContent value="fonts" className="space-y-[var(--space-4)]">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                <Input
                  placeholder="Search fonts..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Categories */}
              <div className="flex flex-wrap gap-[var(--space-2)]">
                {categories.map(({ id, name, icon: Icon }) => (
                  <Button
                    key={id}
                    variant={selectedCategory === id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedCategory(id)}
                    className="flex items-center gap-[var(--space-1)]"
                  >
                    <Icon className="w-3 h-3" />
                    {name}
                  </Button>
                ))}
              </div>

              {/* Font List */}
              <div className="space-y-[var(--space-2)] max-h-64 overflow-y-auto">
                {loading ? (
                  <div className="text-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
                    <p className="text-small text-[var(--color-text-muted)]">Loading fonts...</p>
                  </div>
                ) : (
                  fonts.map((font) => (
                    <div
                      key={font.id}
                      className="p-[var(--space-3)] border border-[var(--color-border)] rounded-[var(--radius-md)] hover:border-[var(--color-accent-300)] cursor-pointer transition-smooth"
                      onClick={() => handleFontSelect(font)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-[var(--color-text-primary)]" style={{ fontFamily: font.name }}>
                            {font.name}
                          </div>
                          <div className="text-xs text-[var(--color-text-muted)] capitalize">
                            {font.category}
                          </div>
                        </div>
                        <Badge className="text-xs bg-[var(--color-accent-100)] text-[var(--color-accent-700)]">
                          {font.weights.length} weights
                        </Badge>
                      </div>
                      <div className="mt-2 text-small text-[var(--color-text-secondary)]" style={{ fontFamily: font.name }}>
                        The quick brown fox jumps over the lazy dog
                      </div>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="pairs" className="space-y-[var(--space-4)]">
              <div className="space-y-[var(--space-3)]">
                {fontPairs.map((pair) => (
                  <div
                    key={pair.id}
                    className="p-[var(--space-4)] border border-[var(--color-border)] rounded-[var(--radius-md)] hover:border-[var(--color-accent-300)] cursor-pointer transition-smooth"
                    onClick={() => handleFontPairSelect(pair)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-[var(--color-text-primary)]">{pair.name}</h3>
                      <Badge className="text-xs bg-[var(--color-accent-100)] text-[var(--color-accent-700)] capitalize">
                        {pair.category}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <div className="text-lg font-semibold" style={{ fontFamily: pair.header.name }}>
                        Header Text
                      </div>
                      <div className="text-small" style={{ fontFamily: pair.body.name }}>
                        Body text example with perfect pairing
                      </div>
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)] mt-2">{pair.description}</p>
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="effects" className="space-y-[var(--space-4)]">
              <div className="grid grid-cols-2 gap-[var(--space-3)]">
                {textEffects.map((effect) => (
                  <div
                    key={effect.id}
                    className="p-[var(--space-3)] border border-[var(--color-border)] rounded-[var(--radius-md)] hover:border-[var(--color-accent-300)] cursor-pointer transition-smooth text-center"
                    onClick={() => handleEffectSelect(effect)}
                  >
                    <div className="text-2xl mb-2">{effect.preview}</div>
                    <div className="text-small font-medium text-[var(--color-text-primary)]">{effect.name}</div>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};