import React, { useState } from 'react';
import { Type, Image, Trash2, Eye, EyeOff } from 'lucide-react';
import { DesignLayer } from '../types';

interface LayerControlsProps {
  layers: DesignLayer[];
  selectedLayerId: string | null;
  onAddTextLayer: (text: string, fontSize: number, fontColor: string) => void;
  onAddImageLayer: (imageUrl: string) => void;
  onDeleteLayer: (layerId: string) => void;
  onToggleLayerVisibility: (layerId: string) => void;
  onSelectLayer: (layerId: string | null) => void;
}

export const LayerControls: React.FC<LayerControlsProps> = ({
  layers,
  selectedLayerId,
  onAddTextLayer,
  onAddImageLayer,
  onDeleteLayer,
  onToggleLayerVisibility,
  onSelectLayer
}) => {
  const [showTextDialog, setShowTextDialog] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [textInput, setTextInput] = useState('Your text here');
  const [fontSize, setFontSize] = useState(24);
  const [fontColor, setFontColor] = useState('#000000');
  const [imageUrl, setImageUrl] = useState('');

  const handleAddText = () => {
    onAddTextLayer(textInput, fontSize, fontColor);
    setShowTextDialog(false);
    setTextInput('Your text here');
    setFontSize(24);
    setFontColor('#000000');
  };

  const handleAddImage = () => {
    if (imageUrl.trim()) {
      onAddImageLayer(imageUrl);
      setShowImageDialog(false);
      setImageUrl('');
    }
  };

  const sampleImages = [
    'https://images.pexels.com/photos/1323550/pexels-photo-1323550.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
    'https://images.pexels.com/photos/1366919/pexels-photo-1366919.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
    'https://images.pexels.com/photos/1323712/pexels-photo-1323712.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
    'https://images.pexels.com/photos/1366957/pexels-photo-1366957.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1'
  ];

  return (
    <div className="w-80 bg-white border-l border-gray-200 h-full overflow-y-auto">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Design Tools</h2>
        
        {/* Add Layer Buttons */}
        <div className="space-y-2 mb-6">
          <button
            onClick={() => setShowTextDialog(true)}
            className="w-full flex items-center justify-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
          >
            <Type className="w-4 h-4" />
            <span>Add Text</span>
          </button>
          
          <button
            onClick={() => setShowImageDialog(true)}
            className="w-full flex items-center justify-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Image className="w-4 h-4" />
            <span>Add Image</span>
          </button>
        </div>

        {/* Layers List */}
        <div>
          <h3 className="font-medium text-gray-900 mb-3">Layers ({layers.length})</h3>
          {layers.length === 0 ? (
            <p className="text-sm text-gray-500">No layers added yet</p>
          ) : (
            <div className="space-y-2">
              {layers
                .sort((a, b) => b.zIndex - a.zIndex)
                .map((layer) => (
                  <div
                    key={layer.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedLayerId === layer.id
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => onSelectLayer(layer.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {layer.type === 'text' ? (
                          <Type className="w-4 h-4 text-gray-500" />
                        ) : (
                          <Image className="w-4 h-4 text-gray-500" />
                        )}
                        <span className="text-sm font-medium text-gray-900">
                          {layer.type === 'text' 
                            ? layer.text?.substring(0, 20) + (layer.text && layer.text.length > 20 ? '...' : '')
                            : 'Image'
                          }
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleLayerVisibility(layer.id);
                          }}
                          className="p-1 hover:bg-gray-100 rounded transition-colors"
                        >
                          {layer.visible ? (
                            <Eye className="w-3 h-3 text-gray-500" />
                          ) : (
                            <EyeOff className="w-3 h-3 text-gray-500" />
                          )}
                        </button>
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteLayer(layer.id);
                          }}
                          className="p-1 hover:bg-gray-100 rounded transition-colors"
                        >
                          <Trash2 className="w-3 h-3 text-red-500" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Text Dialog */}
      {showTextDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Text Layer</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Text</label>
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  placeholder="Enter your text"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Font Size</label>
                <input
                  type="range"
                  min="12"
                  max="72"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full"
                />
                <span className="text-sm text-gray-500">{fontSize}px</span>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <input
                  type="color"
                  value={fontColor}
                  onChange={(e) => setFontColor(e.target.value)}
                  className="w-full h-10 border border-gray-300 rounded-lg"
                />
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowTextDialog(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddText}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Add Text
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Dialog */}
      {showImageDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Image Layer</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  placeholder="Enter image URL"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Or choose from samples:</label>
                <div className="grid grid-cols-2 gap-2">
                  {sampleImages.map((url, index) => (
                    <button
                      key={index}
                      onClick={() => setImageUrl(url)}
                      className="border border-gray-300 rounded-lg overflow-hidden hover:border-purple-500 transition-colors"
                    >
                      <img
                        src={url}
                        alt={`Sample ${index + 1}`}
                        className="w-full h-20 object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowImageDialog(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddImage}
                disabled={!imageUrl.trim()}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Image
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};