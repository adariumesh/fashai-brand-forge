
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import { Object as FabricObject } from 'fabric';

interface CanvasObjectControlsProps {
  selectedObject: FabricObject | null;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onDelete: () => void;
}

export const CanvasObjectControls: React.FC<CanvasObjectControlsProps> = ({
  selectedObject,
  onRotateLeft,
  onRotateRight,
  onDelete
}) => {
  if (!selectedObject) {
    return null;
  }

  return (
    <Card className="marble-texture border-promptheos-gold/20">
      <CardHeader>
        <CardTitle className="text-promptheos-charcoal text-lg">Object Controls</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="text-sm text-promptheos-muted-blue">
          Selected: {selectedObject.type || 'Object'}
        </div>
        
        <div className="flex gap-2">
          <Button
            onClick={onRotateLeft}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            onClick={onRotateRight}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            <RotateCw className="h-4 w-4" />
          </Button>
        </div>

        <Separator />

        <Button
          onClick={onDelete}
          variant="destructive"
          size="sm"
          className="w-full"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Delete Selected
        </Button>
      </CardContent>
    </Card>
  );
};
