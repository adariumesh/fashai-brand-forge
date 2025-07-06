import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Type } from 'lucide-react';

interface CanvasTextControlsProps {
  textValue: string;
  fontSize: number[];
  fontFamily: string;
  textColor: string;
  onTextChange: (text: string) => void;
  onFontSizeChange: (size: number[]) => void;
  onFontFamilyChange: (family: string) => void;
  onColorChange: (color: string) => void;
  onAddText: () => void;
  disabled?: boolean;
}

export const CanvasTextControls = ({
  textValue,
  fontSize,
  fontFamily,
  textColor,
  onTextChange,
  onFontSizeChange,
  onFontFamilyChange,
  onColorChange,
  onAddText,
  disabled = false
}: CanvasTextControlsProps) => {
  return (
    <Card className="marble-texture border-promptheos-gold/20">
      <CardHeader>
        <CardTitle className="text-promptheos-charcoal text-lg flex items-center gap-2">
          <Type className="h-4 w-4" />
          Add Text
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label>Text Content</Label>
          <Input
            value={textValue}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder="Enter your text..."
            className="mt-1"
            disabled={disabled}
          />
        </div>

        <div>
          <Label>Font Family</Label>
          <Select value={fontFamily} onValueChange={onFontFamilyChange} disabled={disabled}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Arial">Arial</SelectItem>
              <SelectItem value="Helvetica">Helvetica</SelectItem>
              <SelectItem value="Times New Roman">Times New Roman</SelectItem>
              <SelectItem value="Georgia">Georgia</SelectItem>
              <SelectItem value="Impact">Impact</SelectItem>
              <SelectItem value="Comic Sans MS">Comic Sans MS</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Font Size: {fontSize[0]}px</Label>
          <Slider
            value={fontSize}
            onValueChange={onFontSizeChange}
            max={72}
            min={12}
            step={2}
            className="mt-2"
            disabled={disabled}
          />
        </div>

        <div>
          <Label>Color</Label>
          <Input
            type="color"
            value={textColor}
            onChange={(e) => onColorChange(e.target.value)}
            className="mt-1 h-10"
            disabled={disabled}
          />
        </div>

        <Button 
          onClick={onAddText}
          disabled={!textValue.trim() || disabled}
          className="w-full gold-gradient hover:gold-glow text-promptheos-charcoal"
        >
          Add Text
        </Button>
      </CardContent>
    </Card>
  );
};