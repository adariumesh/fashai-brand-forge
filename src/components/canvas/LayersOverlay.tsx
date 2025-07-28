// Layers Overlay - Layer management in overlay format
import React from 'react';
import { Button } from '@/components/ui/button';
import { 
  X, 
  Layers, 
  Eye, 
  EyeOff, 
  Copy, 
  Trash2 
} from 'lucide-react';
import { CanvasLayer } from '@/contexts/CanvasContext';

interface LayersOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  elements: CanvasLayer[];
  selectedId: string | null;
  onLayerSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
}

export const LayersOverlay: React.FC<LayersOverlayProps> = ({
  isOpen,
  onClose,
  elements,
  selectedId,
  onLayerSelect,
  onToggleVisibility,
  onDuplicateLayer,
  onDeleteLayer
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-gray-600" />
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Layers</h2>
              <p className="text-sm text-gray-500">Manage your design layers</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {elements.length > 0 ? (
              elements.map((layer) => (
                <div
                  key={layer.id}
                  className={`flex items-center gap-2 p-3 rounded border cursor-pointer transition-colors ${
                    selectedId === layer.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                  }`}
                  onClick={() => onLayerSelect(layer.id)}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleVisibility(layer.id);
                    }}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    {layer.visible ? (
                      <Eye className="w-4 h-4 text-gray-600" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                  
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {layer.name}
                    </div>
                    <div className="text-xs text-gray-500 capitalize">
                      {layer.type}
                    </div>
                  </div>

                  <div className="flex gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateLayer(layer.id);
                      }}
                      className="p-1 hover:bg-gray-100 rounded"
                      title="Duplicate layer"
                    >
                      <Copy className="w-3 h-3 text-gray-600" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteLayer(layer.id);
                      }}
                      className="p-1 hover:bg-red-100 rounded text-red-600"
                      title="Delete layer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 py-12">
                <Layers className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-sm font-medium">No layers yet</p>
                <p className="text-xs text-gray-400 mt-1">
                  Add text, graphics, or upload images to get started
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer with layer count */}
        {elements.length > 0 && (
          <div className="border-t px-4 py-3 bg-gray-50">
            <p className="text-xs text-gray-600 text-center">
              {elements.length} layer{elements.length !== 1 ? 's' : ''} total
            </p>
          </div>
        )}
      </div>
    </div>
  );
};