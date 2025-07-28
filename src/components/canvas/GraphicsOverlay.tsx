// Graphics Overlay - Graphics library in overlay format
import React from 'react';
import { Button } from '@/components/ui/button';
import { X, Shapes } from 'lucide-react';
import { GraphicsLibrary } from './GraphicsLibrary';

interface GraphicsOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onAddGraphic: (svgContent: string, name: string) => void;
}

export const GraphicsOverlay: React.FC<GraphicsOverlayProps> = ({
  isOpen,
  onClose,
  onAddGraphic
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Shapes className="w-5 h-5 text-gray-600" />
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Graphics Library</h2>
              <p className="text-sm text-gray-500">Add shapes and graphics to your design</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <GraphicsLibrary onAddGraphic={onAddGraphic} />
        </div>
      </div>
    </div>
  );
};