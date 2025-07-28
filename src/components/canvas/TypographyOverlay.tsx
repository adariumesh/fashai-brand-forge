// Typography Overlay - Typography tools in overlay format
import React from 'react';
import { Button } from '@/components/ui/button';
import { X, Type } from 'lucide-react';
import { TypographyPanel } from './TypographyPanel';
import { CanvasLayer } from '@/contexts/CanvasContext';

interface TypographyOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onAddText: (config: any) => void;
  selectedElement: CanvasLayer | null;
  onUpdateText: (updates: any) => void;
}

export const TypographyOverlay: React.FC<TypographyOverlayProps> = ({
  isOpen,
  onClose,
  onAddText,
  selectedElement,
  onUpdateText
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Type className="w-5 h-5 text-gray-600" />
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Typography</h2>
              <p className="text-sm text-gray-500">Add and edit text elements</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <TypographyPanel
            onAddText={onAddText}
            selectedElement={selectedElement?.type === 'text' ? selectedElement : null}
            onUpdateText={onUpdateText}
          />
        </div>
      </div>
    </div>
  );
};