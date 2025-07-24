// Typography Panel with Google Fonts Integration
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { 
  Type, 
  Bold, 
  Italic, 
  Underline, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  Palette,
  Search,
  Plus
} from 'lucide-react';

// Popular Google Fonts for design work
const POPULAR_FONTS = [
  'Open Sans',
  'Roboto',
  'Montserrat',
  'Poppins',
  'Lato',
  'Source Sans Pro',
  'Oswald',
  'Raleway',
  'Ubuntu',
  'Nunito',
  'Playfair Display',
  'Merriweather',
  'PT Sans',
  'Libre Baskerville',
  'Crimson Text',
  'Dancing Script',
  'Pacifico',
  'Lobster',
  'Righteous',
  'Comfortaa'
];

const FONT_SIZES = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 42, 48, 56, 64, 72];

interface TypographyPanelProps {
  onAddText: (config: {
    text: string;
    fontSize: number;
    fontFamily: string;
    fill: string;
    fontStyle: string;
    textDecoration: string;
    align: string;
  }) => void;
  selectedElement?: {
    fontSize?: number;
    fontFamily?: string;
    fill?: string;
    fontStyle?: string;
    textDecoration?: string;
    align?: string;
    text?: string;
  } | null;
  onUpdateText?: (updates: any) => void;
}

export const TypographyPanel: React.FC<TypographyPanelProps> = ({
  onAddText,
  selectedElement,
  onUpdateText
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFont, setSelectedFont] = useState('Open Sans');
  const [fontSize, setFontSize] = useState(16);
  const [fontColor, setFontColor] = useState('#000000');
  const [fontStyle, setFontStyle] = useState('normal');
  const [textDecoration, setTextDecoration] = useState('none');
  const [textAlign, setTextAlign] = useState('left');
  const [textContent, setTextContent] = useState('Your text here');
  const [loadedFonts, setLoadedFonts] = useState<Set<string>>(new Set());

  // Load Google Fonts dynamically
  const loadGoogleFont = async (fontFamily: string) => {
    if (loadedFonts.has(fontFamily)) return;

    const fontName = fontFamily.replace(/ /g, '+');
    const link = document.createElement('link');
    link.href = `https://fonts.googleapis.com/css2?family=${fontName}:wght@300;400;500;600;700&display=swap`;
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    setLoadedFonts(prev => new Set([...prev, fontFamily]));
  };

  // Load initial popular fonts
  useEffect(() => {
    POPULAR_FONTS.slice(0, 5).forEach(font => {
      loadGoogleFont(font);
    });
  }, []);

  // Update state when element selection changes
  useEffect(() => {
    if (selectedElement) {
      setSelectedFont(selectedElement.fontFamily || 'Open Sans');
      setFontSize(selectedElement.fontSize || 16);
      setFontColor(selectedElement.fill || '#000000');
      setTextContent(selectedElement.text || 'Your text here');
      // Load the font if not already loaded
      if (selectedElement.fontFamily) {
        loadGoogleFont(selectedElement.fontFamily);
      }
    }
  }, [selectedElement]);

  const filteredFonts = POPULAR_FONTS.filter(font =>
    font.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleFontSelect = (font: string) => {
    setSelectedFont(font);
    loadGoogleFont(font);
    
    if (selectedElement && onUpdateText) {
      onUpdateText({ fontFamily: font });
    }
  };

  const handleFontSizeChange = (size: number) => {
    setFontSize(size);
    
    if (selectedElement && onUpdateText) {
      onUpdateText({ fontSize: size });
    }
  };

  const handleColorChange = (color: string) => {
    setFontColor(color);
    
    if (selectedElement && onUpdateText) {
      onUpdateText({ fill: color });
    }
  };

  const handleTextChange = (text: string) => {
    setTextContent(text);
    
    if (selectedElement && onUpdateText) {
      onUpdateText({ text });
    }
  };

  const handleAddText = () => {
    onAddText({
      text: textContent,
      fontSize,
      fontFamily: selectedFont,
      fill: fontColor,
      fontStyle,
      textDecoration,
      align: textAlign
    });
  };

  const toggleStyle = (style: 'bold' | 'italic' | 'underline') => {
    switch (style) {
      case 'bold':
        const newFontStyle = fontStyle === 'bold' ? 'normal' : 'bold';
        setFontStyle(newFontStyle);
        if (selectedElement && onUpdateText) {
          onUpdateText({ fontStyle: newFontStyle });
        }
        break;
      case 'italic':
        // Handle italic
        break;
      case 'underline':
        const newDecoration = textDecoration === 'underline' ? 'none' : 'underline';
        setTextDecoration(newDecoration);
        if (selectedElement && onUpdateText) {
          onUpdateText({ textDecoration: newDecoration });
        }
        break;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Type className="w-5 h-5 text-gray-600" />
        <h3 className="font-semibold text-gray-900">Typography</h3>
      </div>

      {/* Text Input */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Text Content</label>
        <Input
          value={textContent}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Enter your text..."
          className="w-full"
        />
      </div>

      {/* Font Search */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Font Family</label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search fonts..."
            className="pl-10"
          />
        </div>

        {/* Font List */}
        <div className="max-h-40 overflow-y-auto space-y-1 border rounded-lg p-2">
          {filteredFonts.map((font) => (
            <button
              key={font}
              onClick={() => handleFontSelect(font)}
              className={`w-full text-left p-2 rounded hover:bg-gray-100 text-sm transition-colors ${
                selectedFont === font ? 'bg-blue-100 text-blue-900' : ''
              }`}
              style={{ fontFamily: loadedFonts.has(font) ? font : 'inherit' }}
            >
              {font}
            </button>
          ))}
        </div>
      </div>

      {/* Font Size */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Font Size</label>
        <div className="flex flex-wrap gap-1">
          {FONT_SIZES.map((size) => (
            <button
              key={size}
              onClick={() => handleFontSizeChange(size)}
              className={`px-2 py-1 text-xs rounded border ${
                fontSize === size
                  ? 'bg-blue-500 text-white border-blue-500'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
        <Input
          type="number"
          value={fontSize}
          onChange={(e) => handleFontSizeChange(parseInt(e.target.value) || 16)}
          min="8"
          max="200"
          className="w-20"
        />
      </div>

      {/* Text Color */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Text Color</label>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={fontColor}
            onChange={(e) => handleColorChange(e.target.value)}
            className="w-8 h-8 border border-gray-300 rounded cursor-pointer"
          />
          <Input
            value={fontColor}
            onChange={(e) => handleColorChange(e.target.value)}
            className="flex-1 font-mono text-sm"
            placeholder="#000000"
          />
        </div>
      </div>

      {/* Text Styling */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Text Style</label>
        <div className="flex gap-1">
          <Button
            variant={fontStyle === 'bold' ? 'default' : 'outline'}
            size="sm"
            onClick={() => toggleStyle('bold')}
            className="p-2"
          >
            <Bold className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleStyle('italic')}
            className="p-2"
          >
            <Italic className="w-4 h-4" />
          </Button>
          <Button
            variant={textDecoration === 'underline' ? 'default' : 'outline'}
            size="sm"
            onClick={() => toggleStyle('underline')}
            className="p-2"
          >
            <Underline className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Text Alignment */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Text Alignment</label>
        <div className="flex gap-1">
          <Button
            variant={textAlign === 'left' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTextAlign('left')}
            className="p-2"
          >
            <AlignLeft className="w-4 h-4" />
          </Button>
          <Button
            variant={textAlign === 'center' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTextAlign('center')}
            className="p-2"
          >
            <AlignCenter className="w-4 h-4" />
          </Button>
          <Button
            variant={textAlign === 'right' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTextAlign('right')}
            className="p-2"
          >
            <AlignRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Add Text Button */}
      {!selectedElement && (
        <Button onClick={handleAddText} className="w-full">
          <Plus className="w-4 h-4 mr-2" />
          Add Text
        </Button>
      )}

      {/* Font Preview */}
      <Card className="p-3">
        <div className="text-xs text-gray-500 mb-2">Preview:</div>
        <div
          style={{
            fontFamily: loadedFonts.has(selectedFont) ? selectedFont : 'inherit',
            fontSize: Math.min(fontSize, 24),
            color: fontColor,
            fontWeight: fontStyle === 'bold' ? 'bold' : 'normal',
            textDecoration,
            textAlign: textAlign as any,
          }}
          className="p-2 bg-white border rounded"
        >
          {textContent}
        </div>
      </Card>
    </div>
  );
};

export default TypographyPanel;