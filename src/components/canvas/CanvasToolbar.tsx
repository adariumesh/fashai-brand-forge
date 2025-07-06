import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload, Download } from 'lucide-react';

type ViewMode = 'front' | 'back' | 'sleeve-left' | 'sleeve-right';

interface CanvasToolbarProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  onUploadImage: () => void;
  onExportDesign: () => void;
}

export const CanvasToolbar = ({
  currentView,
  onViewChange,
  onUploadImage,
  onExportDesign
}: CanvasToolbarProps) => {
  return (
    <Card className="marble-texture border-promptheos-gold/20">
      <CardHeader>
        <CardTitle className="text-promptheos-charcoal text-lg">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* View Selector */}
        <div>
          <label className="text-sm font-medium text-promptheos-charcoal mb-2 block">
            T-Shirt View
          </label>
          <Tabs value={currentView} onValueChange={(value) => onViewChange(value as ViewMode)}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="front">Front</TabsTrigger>
              <TabsTrigger value="back">Back</TabsTrigger>
              <TabsTrigger value="sleeve-left">L.Sleeve</TabsTrigger>
              <TabsTrigger value="sleeve-right">R.Sleeve</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <Button 
            onClick={onUploadImage}
            className="w-full gold-gradient hover:gold-glow text-promptheos-charcoal"
          >
            <Upload className="h-4 w-4 mr-2" />
            Upload Image
          </Button>
          
          <Button 
            onClick={onExportDesign}
            variant="outline"
            className="w-full border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Design
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};