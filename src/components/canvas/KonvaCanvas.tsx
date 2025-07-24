// Professional Canvas Editor with Konva.js - Full drag/resize/rotate functionality
import React, { useRef, useCallback, useEffect } from 'react';
import { Stage, Layer, Rect, Text, Image as KonvaImage, Transformer, Group } from 'react-konva';
import useImage from 'use-image';
import Konva from 'konva';
import { CanvasLayer } from '@/contexts/CanvasContext';

interface PrintArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface KonvaCanvasProps {
  width: number;
  height: number;
  printArea: PrintArea;
  elements: CanvasLayer[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onElementChange: (id: string, changes: Partial<CanvasLayer>) => void;
  onElementDelete: (id: string) => void;
}

// Image component with drag/resize/rotate
const DraggableImage: React.FC<{
  element: CanvasLayer;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (changes: Partial<CanvasLayer>) => void;
  printArea: PrintArea;
}> = ({ element, isSelected, onSelect, onChange, printArea }) => {
  const [image] = useImage(element.imageUrl || '');
  const imageRef = useRef<Konva.Image>(null);
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (isSelected && trRef.current && imageRef.current) {
      trRef.current.nodes([imageRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  const handleDragEnd = useCallback((e: any) => {
    const node = e.target;
    let newX = node.x();
    let newY = node.y();

    // Constrain to print area
    newX = Math.max(printArea.x, Math.min(newX, printArea.x + printArea.width - element.width));
    newY = Math.max(printArea.y, Math.min(newY, printArea.y + printArea.height - element.height));

    node.x(newX);
    node.y(newY);
    
    onChange({ x: newX, y: newY });
  }, [onChange, printArea, element.width, element.height]);

  const handleTransformEnd = useCallback((e: any) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    // Reset scale and update width/height
    node.scaleX(1);
    node.scaleY(1);

    onChange({
      x: node.x(),
      y: node.y(),
      width: Math.max(20, node.width() * scaleX), // Minimum width
      height: Math.max(20, node.height() * scaleY), // Minimum height
      rotation: node.rotation(),
    });
  }, [onChange]);

  return (
    <>
      <KonvaImage
        ref={imageRef}
        image={image}
        {...element}
        draggable
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={handleDragEnd}
        onTransformEnd={handleTransformEnd}
        // Styling for selection
        stroke={isSelected ? '#0066ff' : 'transparent'}
        strokeWidth={isSelected ? 2 : 0}
        dash={isSelected ? [5, 5] : []}
      />
      {isSelected && (
        <Transformer
          ref={trRef}
          keepRatio={false}
          enabledAnchors={[
            'top-left',
            'top-center',
            'top-right',
            'middle-right',
            'bottom-right',
            'bottom-center',
            'bottom-left',
            'middle-left',
          ]}
          boundBoxFunc={(oldBox, newBox) => {
            // Limit resize to minimum size
            if (newBox.width < 20 || newBox.height < 20) {
              return oldBox;
            }
            return newBox;
          }}
          rotateAnchorOffset={20}
          borderStroke="#0066ff"
          borderStrokeWidth={2}
          anchorFill="#0066ff"
          anchorStroke="#fff"
          anchorStrokeWidth={2}
          anchorSize={8}
        />
      )}
    </>
  );
};

// Text component with drag/resize/rotate
const DraggableText: React.FC<{
  element: CanvasLayer;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (changes: Partial<CanvasLayer>) => void;
  printArea: PrintArea;
}> = ({ element, isSelected, onSelect, onChange, printArea }) => {
  const textRef = useRef<Konva.Text>(null);
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (isSelected && trRef.current && textRef.current) {
      trRef.current.nodes([textRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  const handleDragEnd = useCallback((e: any) => {
    const node = e.target;
    let newX = node.x();
    let newY = node.y();

    // Constrain to print area
    newX = Math.max(printArea.x, Math.min(newX, printArea.x + printArea.width - element.width));
    newY = Math.max(printArea.y, Math.min(newY, printArea.y + printArea.height - element.height));

    node.x(newX);
    node.y(newY);
    
    onChange({ x: newX, y: newY });
  }, [onChange, printArea, element.width, element.height]);

  const handleTransformEnd = useCallback((e: any) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    // Calculate new font size based on scale
    const newFontSize = Math.max(8, (element.fontSize || 16) * scaleY);

    // Reset scale
    node.scaleX(1);
    node.scaleY(1);

    onChange({
      x: node.x(),
      y: node.y(),
      fontSize: newFontSize,
      rotation: node.rotation(),
    });
  }, [onChange, element.fontSize]);

  return (
    <>
      <Text
        ref={textRef}
        text={element.text || 'Text'}
        fontSize={element.fontSize || 16}
        fontFamily={element.fontFamily || 'Arial'}
        fill={element.fill || '#000000'}
        {...element}
        draggable
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={handleDragEnd}
        onTransformEnd={handleTransformEnd}
        // Styling for selection
        stroke={isSelected ? '#0066ff' : 'transparent'}
        strokeWidth={isSelected ? 1 : 0}
      />
      {isSelected && (
        <Transformer
          ref={trRef}
          keepRatio={false}
          enabledAnchors={[
            'top-left',
            'top-right',
            'bottom-left',
            'bottom-right',
            'middle-left',
            'middle-right',
          ]}
          boundBoxFunc={(oldBox, newBox) => {
            // Limit resize
            if (newBox.width < 20 || newBox.height < 10) {
              return oldBox;
            }
            return newBox;
          }}
          rotateAnchorOffset={20}
          borderStroke="#0066ff"
          borderStrokeWidth={1}
          anchorFill="#0066ff"
          anchorStroke="#fff"
          anchorStrokeWidth={2}
          anchorSize={8}
        />
      )}
    </>
  );
};

// Shape component with drag/resize/rotate
const DraggableShape: React.FC<{
  element: CanvasLayer;
  isSelected: boolean;
  onSelect: () => void;
  onChange: (changes: Partial<CanvasLayer>) => void;
  printArea: PrintArea;
}> = ({ element, isSelected, onSelect, onChange, printArea }) => {
  const groupRef = useRef<Konva.Group>(null);
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (isSelected && trRef.current && groupRef.current) {
      trRef.current.nodes([groupRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  const handleDragEnd = useCallback((e: any) => {
    const node = e.target;
    let newX = node.x();
    let newY = node.y();

    // Constrain to print area
    newX = Math.max(printArea.x, Math.min(newX, printArea.x + printArea.width - element.width));
    newY = Math.max(printArea.y, Math.min(newY, printArea.y + printArea.height - element.height));

    node.x(newX);
    node.y(newY);
    
    onChange({ x: newX, y: newY });
  }, [onChange, printArea, element.width, element.height]);

  const handleTransformEnd = useCallback((e: any) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    // Reset scale and update width/height
    node.scaleX(1);
    node.scaleY(1);

    onChange({
      x: node.x(),
      y: node.y(),
      width: Math.max(20, node.width() * scaleX),
      height: Math.max(20, node.height() * scaleY),
      rotation: node.rotation(),
    });
  }, [onChange]);

  // Convert SVG to a simple shape rendering
  const renderSVGShape = () => {
    if (!element.svgContent) return null;

    // For now, we'll render a placeholder rectangle
    // In a full implementation, you'd parse the SVG and render appropriate Konva shapes
    return (
      <Rect
        width={element.width}
        height={element.height}
        fill={element.fill || '#000000'}
        stroke={isSelected ? '#0066ff' : 'transparent'}
        strokeWidth={isSelected ? 2 : 0}
        dash={isSelected ? [5, 5] : []}
      />
    );
  };

  return (
    <>
      <Group
        ref={groupRef}
        {...element}
        draggable
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={handleDragEnd}
        onTransformEnd={handleTransformEnd}
      >
        {renderSVGShape()}
      </Group>
      {isSelected && (
        <Transformer
          ref={trRef}
          keepRatio={false}
          enabledAnchors={[
            'top-left',
            'top-center',
            'top-right',
            'middle-right',
            'bottom-right',
            'bottom-center',
            'bottom-left',
            'middle-left',
          ]}
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 20 || newBox.height < 20) {
              return oldBox;
            }
            return newBox;
          }}
          rotateAnchorOffset={20}
          borderStroke="#0066ff"
          borderStrokeWidth={2}
          anchorFill="#0066ff"
          anchorStroke="#fff"
          anchorStrokeWidth={2}
          anchorSize={8}
        />
      )}
    </>
  );
};

const KonvaCanvas = React.forwardRef<any, KonvaCanvasProps>(
  (
    {
      width,
      height,
      printArea,
      elements,
      selectedId,
      onSelect,
      onElementChange,
      onElementDelete,
    },
    ref
  ) => {
    const stageRef = useRef<Konva.Stage>(null);

    // Expose stage methods via ref
    React.useImperativeHandle(ref, () => ({
      toDataURL: () => stageRef.current?.toDataURL(),
    }));

    // Handle keyboard shortcuts
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Delete' && selectedId) {
          onElementDelete(selectedId);
          onSelect(null);
        }
        if (e.key === 'Escape') {
          onSelect(null);
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedId, onElementDelete, onSelect]);

    // Handle clicking on empty area
    const handleStageClick = useCallback(
      (e: any) => {
        // Clicked on stage - clear selection
        if (e.target === e.target.getStage()) {
          onSelect(null);
        }
      },
      [onSelect]
    );

    return (
      <div
        className="relative bg-gray-100 rounded-lg overflow-hidden"
        style={{ width, height }}
      >
        <Stage
          ref={stageRef}
          width={width}
          height={height}
          onClick={handleStageClick}
          onTap={handleStageClick}
        >
          <Layer>
            {/* Print area boundary */}
            <Rect
              x={printArea.x}
              y={printArea.y}
              width={printArea.width}
              height={printArea.height}
              fill="white"
              stroke="#ddd"
              strokeWidth={2}
              dash={[10, 5]}
            />

            {/* Canvas elements */}
            {elements
              .filter((element) => element.visible)
              .sort((a, b) => a.zIndex - b.zIndex)
              .map((element) => {
                if (element.type === 'image') {
                  return (
                    <DraggableImage
                      key={element.id}
                      element={element}
                      isSelected={element.id === selectedId}
                      onSelect={() => onSelect(element.id)}
                      onChange={(changes) => onElementChange(element.id, changes)}
                      printArea={printArea}
                    />
                  );
                } else if (element.type === 'text') {
                  return (
                    <DraggableText
                      key={element.id}
                      element={element}
                      isSelected={element.id === selectedId}
                      onSelect={() => onSelect(element.id)}
                      onChange={(changes) => onElementChange(element.id, changes)}
                      printArea={printArea}
                    />
                  );
                } else if (element.type === 'shape') {
                  return (
                    <DraggableShape
                      key={element.id}
                      element={element}
                      isSelected={element.id === selectedId}
                      onSelect={() => onSelect(element.id)}
                      onChange={(changes) => onElementChange(element.id, changes)}
                      printArea={printArea}
                    />
                  );
                }
                return null;
              })}
          </Layer>
        </Stage>

        {/* Canvas controls overlay */}
        {selectedId && (
          <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-2 flex gap-2">
            <button
              onClick={() => onElementDelete(selectedId)}
              className="p-2 text-red-600 hover:bg-red-50 rounded"
              title="Delete (Del)"
            >
              🗑️
            </button>
            <button
              onClick={() => onSelect(null)}
              className="p-2 text-gray-600 hover:bg-gray-50 rounded"
              title="Deselect (Esc)"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    );
  }
);

KonvaCanvas.displayName = 'KonvaCanvas';

export { KonvaCanvas };
export default KonvaCanvas;