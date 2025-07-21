import React from 'react';
import { ArrowLeft, Info, Undo, Redo, Type, Upload, Shapes, Palette } from 'lucide-react';

interface TopNavigationProps {
  activeMode: 'edit' | 'preview';
  onModeChange: (mode: 'edit' | 'preview') => void;
  onShowProductInfo: () => void;
}

export const TopNavigation: React.FC<TopNavigationProps> = ({
  activeMode,
  onModeChange,
  onShowProductInfo
}) => {
  return (
    <div className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4">
      {/* Left Section */}
      <div className="flex items-center space-x-4">
        <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        
        <button
          onClick={onShowProductInfo}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Info className="w-5 h-5 text-gray-600" />
        </button>

        <div className="flex items-center space-x-2">
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <Undo className="w-4 h-4 text-gray-600" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <Redo className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Center Section - Tools */}
      <div className="flex items-center space-x-2">
        <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <Upload className="w-5 h-5 text-gray-600" />
          <span className="sr-only">Upload</span>
        </button>
        
        <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <Type className="w-5 h-5 text-gray-600" />
          <span className="sr-only">Add text</span>
        </button>
        
        <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <Shapes className="w-5 h-5 text-gray-600" />
          <span className="sr-only">Graphics</span>
        </button>
        
        <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <Palette className="w-5 h-5 text-gray-600" />
          <span className="sr-only">My templates</span>
        </button>
      </div>

      {/* Right Section */}
      <div className="flex items-center space-x-4">
        {/* Edit/Preview Toggle */}
        <div className="flex bg-gray-100 rounded-lg overflow-hidden">
          <button
            onClick={() => onModeChange('edit')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeMode === 'edit'
                ? 'bg-olive-600 text-white'
                : 'text-gray-700 hover:bg-gray-200'
            }`}
          >
            Edit
          </button>
          <button
            onClick={() => onModeChange('preview')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeMode === 'preview'
                ? 'bg-olive-600 text-white'
                : 'text-gray-700 hover:bg-gray-200'
            }`}
          >
            Preview
          </button>
        </div>

        <button className="bg-olive-600 text-white px-6 py-2 rounded-lg hover:bg-olive-700 transition-colors font-medium">
          Save product
        </button>
      </div>
    </div>
  );
};