import React from 'react';
import { X } from 'lucide-react';
import { ColorVariant } from '../types';

interface VariantsPanelProps {
  colors: ColorVariant[];
  selectedColor: string;
  onColorSelect: (colorId: string) => void;
  isVisible: boolean;
  onClose: () => void;
}

export const VariantsPanel: React.FC<VariantsPanelProps> = ({
  colors,
  selectedColor,
  onColorSelect,
  isVisible,
  onClose
}) => {
  if (!isVisible) return null;

  return (
    <div className="w-80 bg-white border-l border-gray-200 h-full overflow-y-auto">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Variants and layers</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-gray-900">Colors</h3>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              Select variants
            </button>
          </div>
          
          <div className="grid grid-cols-6 gap-2">
            {colors.map((color) => (
              <button
                key={color.id}
                onClick={() => onColorSelect(color.id)}
                className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${
                  selectedColor === color.id
                    ? 'border-olive-600 ring-2 ring-olive-200'
                    : 'border-gray-300'
                } ${
                  !color.available ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                style={{ backgroundColor: color.hex }}
                title={color.name}
                disabled={!color.available}
              />
            ))}
          </div>
        </div>

        <div>
          <h3 className="font-medium text-gray-900 mb-3">Layers</h3>
          <p className="text-sm text-gray-500">No layers added yet</p>
        </div>
      </div>
    </div>
  );
};