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
  // New props for dynamic product support
  mockupImageUrl?: string;
  surfaceName?: string;
  showPrintAreaBounds?: boolean;
  productTitle?: string;
  zoomLevel?: number;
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

    // Get actual element dimensions (accounting for scaling)
    const elementWidth = node.width() * (node.scaleX() || 1);
    const elementHeight = node.height() * (node.scaleY() || 1);

    // Constrain to print area with proper boundaries
    const minX = printArea.x;
    const maxX = printArea.x + printArea.width - elementWidth;
    const minY = printArea.y;
    const maxY = printArea.y + printArea.height - elementHeight;

    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    // Apply constraints immediately
    node.x(newX);
    node.y(newY);
    
    onChange({ x: newX, y: newY });
  }, [onChange, printArea]);

  const handleTransformEnd = useCallback((e: any) => {
    const node = e.target;
    let newX = node.x();
    let newY = node.y();
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    // Calculate new dimensions
    const newWidth = Math.max(20, node.width() * scaleX);
    const newHeight = Math.max(20, node.height() * scaleY);

    // Constrain position after resize to stay within print area
    const minX = printArea.x;
    const maxX = printArea.x + printArea.width - newWidth;
    const minY = printArea.y;
    const maxY = printArea.y + printArea.height - newHeight;

    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    // Reset scale and update position/dimensions
    node.scaleX(1);
    node.scaleY(1);
    node.x(newX);
    node.y(newY);

    onChange({
      x: newX,
      y: newY,
      width: newWidth,
      height: newHeight,
      rotation: node.rotation(),
    });
  }, [onChange, printArea]);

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

    // Get actual element dimensions (accounting for scaling)
    const elementWidth = node.width() * (node.scaleX() || 1);
    const elementHeight = node.height() * (node.scaleY() || 1);

    // Constrain to print area with proper boundaries
    const minX = printArea.x;
    const maxX = printArea.x + printArea.width - elementWidth;
    const minY = printArea.y;
    const maxY = printArea.y + printArea.height - elementHeight;

    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    // Apply constraints immediately
    node.x(newX);
    node.y(newY);
    
    onChange({ x: newX, y: newY });
  }, [onChange, printArea]);

  const handleTransformEnd = useCallback((e: any) => {
    const node = e.target;
    let newX = node.x();
    let newY = node.y();
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    // Calculate new font size based on scale
    const newFontSize = Math.max(8, (element.fontSize || 16) * scaleY);

    // Get new dimensions after scaling
    const newWidth = node.width() * scaleX;
    const newHeight = node.height() * scaleY;

    // Constrain position after resize to stay within print area
    const minX = printArea.x;
    const maxX = printArea.x + printArea.width - newWidth;
    const minY = printArea.y;
    const maxY = printArea.y + printArea.height - newHeight;

    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    // Reset scale
    node.scaleX(1);
    node.scaleY(1);
    node.x(newX);
    node.y(newY);

    onChange({
      x: newX,
      y: newY,
      fontSize: newFontSize,
      rotation: node.rotation(),
    });
  }, [onChange, element.fontSize, printArea]);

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

    // Get actual element dimensions (accounting for scaling)
    const elementWidth = node.width() * (node.scaleX() || 1);
    const elementHeight = node.height() * (node.scaleY() || 1);

    // Constrain to print area with proper boundaries
    const minX = printArea.x;
    const maxX = printArea.x + printArea.width - elementWidth;
    const minY = printArea.y;
    const maxY = printArea.y + printArea.height - elementHeight;

    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    // Apply constraints immediately
    node.x(newX);
    node.y(newY);
    
    onChange({ x: newX, y: newY });
  }, [onChange, printArea]);

  const handleTransformEnd = useCallback((e: any) => {
    const node = e.target;
    let newX = node.x();
    let newY = node.y();
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();

    // Calculate new dimensions
    const newWidth = Math.max(20, node.width() * scaleX);
    const newHeight = Math.max(20, node.height() * scaleY);

    // Constrain position after resize to stay within print area
    const minX = printArea.x;
    const maxX = printArea.x + printArea.width - newWidth;
    const minY = printArea.y;
    const maxY = printArea.y + printArea.height - newHeight;

    newX = Math.max(minX, Math.min(newX, maxX));
    newY = Math.max(minY, Math.min(newY, maxY));

    // Reset scale and update position/dimensions
    node.scaleX(1);
    node.scaleY(1);
    node.x(newX);
    node.y(newY);

    onChange({
      x: newX,
      y: newY,
      width: newWidth,
      height: newHeight,
      rotation: node.rotation(),
    });
  }, [onChange, printArea]);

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

// Mockup Background component
const MockupBackground: React.FC<{
  imageUrl: string;
  width: number;
  height: number;
  opacity?: number;
}> = ({ imageUrl, width, height, opacity = 0.2 }) => {
  const [image] = useImage(imageUrl);
  
  if (!image) return null;

  return (
    <KonvaImage
      image={image}
      width={width}
      height={height}
      opacity={opacity}
      listening={false} // Don't interfere with interactions
    />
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
      mockupImageUrl,
      surfaceName = 'front',
      showPrintAreaBounds = true,
      productTitle,
      zoomLevel = 100,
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

    const scale = zoomLevel / 100;

    // Log print area changes for debugging
    React.useEffect(() => {
      console.log(`🖼️ Canvas boundary: ${printArea.width}×${printArea.height} at (${printArea.x}, ${printArea.y})`);
    }, [printArea.x, printArea.y, printArea.width, printArea.height]);

    return (
      <div
        className="relative bg-gray-100 rounded-lg overflow-hidden"
        style={{ width, height }}
      >
        <Stage
          ref={stageRef}
          width={width}
          height={height}
          scaleX={scale}
          scaleY={scale}
          onClick={handleStageClick}
          onTap={handleStageClick}
        >
          <Layer>
            {/* Mockup background image */}
            {mockupImageUrl && (
              <MockupBackground
                imageUrl={mockupImageUrl}
                width={width}
                height={height}
                opacity={0.30}
              />
            )}

            {/* Canvas background */}
            <Rect
              x={0}
              y={0}
              width={width}
              height={height}
              fill="rgba(255, 255, 255, 0.8)"
              listening={false}
            />

            {/* Print area boundary */}
            {showPrintAreaBounds && (
              <>
                <Rect
                  x={printArea.x}
                  y={printArea.y}
                  width={printArea.width}
                  height={printArea.height}
                  fill="white"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dash={[10, 5]}
                  opacity={0.9}
                />
                
                {/* Print area label */}
                <Text
                  x={printArea.x + 8}
                  y={printArea.y + 8}
                  text={`${surfaceName.toUpperCase()} PRINT AREA (${printArea.width}×${printArea.height})`}
                  fontSize={12}
                  fontFamily="Inter, -apple-system, BlinkMacSystemFont, sans-serif"
                  fill="#3b82f6"
                  fontStyle="bold"
                  listening={false}
                />
                
                {/* Corner indicators */}
                <Rect
                  x={printArea.x - 2}
                  y={printArea.y - 2}
                  width={20}
                  height={20}
                  fill="#3b82f6"
                  opacity={0.3}
                  listening={false}
                />
                <Rect
                  x={printArea.x + printArea.width - 18}
                  y={printArea.y + printArea.height - 18}
                  width={20}
                  height={20}
                  fill="#3b82f6"
                  opacity={0.3}
                  listening={false}
                />
              </>
            )}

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