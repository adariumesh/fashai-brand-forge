
import React, { useState, useEffect } from 'react';
import { Canvas, FabricObject } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Layers, 
  Eye, 
  EyeOff, 
  Lock, 
  Unlock, 
  Trash2, 
  ArrowUp, 
  ArrowDown,
  Copy,
  Edit2
} from 'lucide-react';

interface LayerManagerProps {
  canvas: Canvas | null;
  selectedObject: FabricObject | null;
  onLayerSelect: (object: FabricObject) => void;
}

interface LayerInfo {
  id: string;
  name: string;
  type: string;
  visible: boolean;
  locked: boolean;
  object: FabricObject;
  index: number;
}

export const LayerManager: React.FC<LayerManagerProps> = ({
  canvas,
  selectedObject,
  onLayerSelect
}) => {
  const [layers, setLayers] = useState<LayerInfo[]>([]);
  const [editingLayer, setEditingLayer] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  // Update layers when canvas changes
  useEffect(() => {
    if (!canvas) return;

    const updateLayers = () => {
      const objects = canvas.getObjects();
      const layerInfos: LayerInfo[] = objects.map((obj, index) => ({
        id: (obj as any).id || `layer-${index}`,
        name: (obj as any).name || `${obj.type} ${index + 1}`,
        type: obj.type || 'object',
        visible: obj.visible !== false,
        locked: obj.selectable === false,
        object: obj,
        index
      }));
      
      setLayers(layerInfos.reverse()); // Reverse to show top layer first
    };

    updateLayers();

    // Listen for canvas changes
    const events = [
      'object:added',
      'object:removed',
      'object:modified',
      'selection:created',
      'selection:cleared'
    ] as const;

    events.forEach(event => {
      canvas.on(event, updateLayers);
    });

    return () => {
      events.forEach(event => {
        canvas.off(event, updateLayers);
      });
    };
  }, [canvas]);

  const selectLayer = (layer: LayerInfo) => {
    if (!canvas) return;
    
    canvas.setActiveObject(layer.object);
    canvas.renderAll();
    onLayerSelect(layer.object);
  };

  const toggleVisibility = (layer: LayerInfo) => {
    if (!canvas) return;
    
    const newVisible = !layer.visible;
    layer.object.set('visible', newVisible);
    canvas.renderAll();
  };

  const toggleLock = (layer: LayerInfo) => {
    if (!canvas) return;
    
    const newLocked = !layer.locked;
    layer.object.set('selectable', !newLocked);
    layer.object.set('evented', !newLocked);
    canvas.renderAll();
  };

  const deleteLayer = (layer: LayerInfo) => {
    if (!canvas) return;
    
    canvas.remove(layer.object);
    canvas.renderAll();
  };

  const duplicateLayer = (layer: LayerInfo) => {
    if (!canvas) return;
    
    // Use the correct clone method signature for Fabric.js v6
    layer.object.clone().then((cloned: FabricObject) => {
      cloned.set({
        left: (cloned.left || 0) + 10,
        top: (cloned.top || 0) + 10,
      });
      canvas.add(cloned);
      canvas.renderAll();
    });
  };

  const moveLayer = (layer: LayerInfo, direction: 'up' | 'down') => {
    if (!canvas) return;
    
    if (direction === 'up') {
      canvas.bringObjectForward(layer.object);
    } else {
      canvas.sendObjectBackwards(layer.object);
    }
    canvas.renderAll();
  };

  const startEditing = (layer: LayerInfo) => {
    setEditingLayer(layer.id);
    setEditingName(layer.name);
  };

  const saveLayerName = (layer: LayerInfo) => {
    if (!canvas) return;
    
    (layer.object as any).name = editingName;
    setEditingLayer(null);
    setEditingName('');
  };

  const cancelEditing = () => {
    setEditingLayer(null);
    setEditingName('');
  };

  const getLayerIcon = (type: string) => {
    switch (type) {
      case 'text':
        return '📝';
      case 'image':
        return '🖼️';
      case 'rect':
        return '⬜';
      case 'circle':
        return '⭕';
      case 'triangle':
        return '🔺';
      case 'path':
        return '✏️';
      default:
        return '📄';
    }
  };

  return (
    <Card className="bg-[var(--color-surface)] border-[var(--color-accent-200)] h-full">
      <CardHeader>
        <CardTitle className="text-[var(--color-text-primary)] text-sm flex items-center gap-2">
          <Layers className="h-4 w-4" />
          Layers ({layers.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="max-h-96 overflow-y-auto">
          {layers.length === 0 ? (
            <div className="p-4 text-center text-sm text-[var(--color-text-muted)]">
              No layers yet. Add objects to see them here.
            </div>
          ) : (
            <div className="space-y-1">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  className={`
                    group flex items-center gap-2 p-2 mx-2 rounded-md cursor-pointer
                    ${selectedObject === layer.object 
                      ? 'bg-[var(--color-accent-500)] text-white' 
                      : 'hover:bg-[var(--color-accent-100)]'
                    }
                  `}
                  onClick={() => selectLayer(layer)}
                >
                  {/* Layer Icon */}
                  <span className="text-xs flex-shrink-0" style={{ fontSize: '12px' }}>
                    {getLayerIcon(layer.type)}
                  </span>

                  {/* Layer Name */}
                  <div className="flex-1 min-w-0">
                    {editingLayer === layer.id ? (
                      <Input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onBlur={() => saveLayerName(layer)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveLayerName(layer);
                          if (e.key === 'Escape') cancelEditing();
                        }}
                        className="h-6 text-xs"
                        autoFocus
                      />
                    ) : (
                      <div className="flex items-center gap-1">
                        <span className="text-xs truncate">{layer.name}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 opacity-0 group-hover:opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEditing(layer);
                          }}
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Layer Controls */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {/* Visibility Toggle */}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleVisibility(layer);
                      }}
                    >
                      {layer.visible ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3 opacity-50" />
                      )}
                    </Button>

                    {/* Lock Toggle */}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLock(layer);
                      }}
                    >
                      {layer.locked ? (
                        <Lock className="h-3 w-3" />
                      ) : (
                        <Unlock className="h-3 w-3 opacity-50" />
                      )}
                    </Button>

                    {/* More Actions (show on hover) */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveLayer(layer, 'up');
                        }}
                      >
                        <ArrowUp className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveLayer(layer, 'down');
                        }}
                      >
                        <ArrowDown className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateLayer(layer);
                        }}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteLayer(layer);
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
