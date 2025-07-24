// Basic Canvas - Simple HTML5 canvas without Konva dependencies
import React, { useRef, useCallback } from 'react';
import { CanvasLayer } from '@/contexts/CanvasContext';

interface PrintArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BasicCanvasProps {
  width: number;
  height: number;
  printArea: PrintArea;
  elements: CanvasLayer[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onElementChange: (id: string, changes: Partial<CanvasLayer>) => void;
  onElementDelete: (id: string) => void;
}

const BasicCanvas = React.forwardRef<any, BasicCanvasProps>(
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
    const canvasRef = useRef<HTMLDivElement>(null);

    // Expose export method via ref
    React.useImperativeHandle(ref, () => ({
      toDataURL: () => {
        // Simple canvas export - could be enhanced with html2canvas later
        return 'data:image/png;base64,placeholder';
      },
    }));

    // Handle keyboard shortcuts
    React.useEffect(() => {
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
      (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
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
        <div
          ref={canvasRef}
          className="relative w-full h-full"
          onClick={handleStageClick}
        >
          {/* Print area boundary */}
          <div
            className="absolute border-2 border-dashed border-gray-400 bg-white"
            style={{
              left: printArea.x,
              top: printArea.y,
              width: printArea.width,
              height: printArea.height,
            }}
          />

          {/* Canvas elements */}
          {elements
            .filter((element) => element.visible)
            .sort((a, b) => a.zIndex - b.zIndex)
            .map((element) => {
              const isSelected = element.id === selectedId;

              if (element.type === 'image') {
                return (
                  <div
                    key={element.id}
                    className={`absolute cursor-pointer transition-all ${
                      isSelected ? 'border-2 border-blue-500' : 'border border-transparent'
                    }`}
                    style={{
                      left: element.x,
                      top: element.y,
                      width: element.width,
                      height: element.height,
                      transform: `rotate(${element.rotation}deg)`,
                      zIndex: element.zIndex,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(element.id);
                    }}
                  >
                    <img
                      src={element.imageUrl}
                      alt={element.name}
                      className="w-full h-full object-cover"
                      draggable={false}
                    />
                    {isSelected && (
                      <div className="absolute inset-0">
                        <div className="absolute -top-2 -right-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                        <div className="absolute -bottom-2 -right-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                        <div className="absolute -top-2 -left-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                        <div className="absolute -bottom-2 -left-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                      </div>
                    )}
                  </div>
                );
              } else if (element.type === 'text') {
                return (
                  <div
                    key={element.id}
                    className={`absolute cursor-pointer transition-all ${
                      isSelected ? 'border-2 border-blue-500' : 'border border-transparent'
                    }`}
                    style={{
                      left: element.x,
                      top: element.y,
                      width: element.width,
                      height: element.height,
                      transform: `rotate(${element.rotation}deg)`,
                      zIndex: element.zIndex,
                      fontSize: element.fontSize || 16,
                      fontFamily: element.fontFamily || 'Arial',
                      color: element.fill || '#000000',
                      fontWeight: element.fontStyle?.includes('bold') ? 'bold' : 'normal',
                      fontStyle: element.fontStyle?.includes('italic') ? 'italic' : 'normal',
                      textDecoration: element.textDecoration || 'none',
                      textAlign: element.align as any || 'left',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(element.id);
                    }}
                  >
                    {element.text}
                    {isSelected && (
                      <div className="absolute inset-0">
                        <div className="absolute -top-2 -right-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                        <div className="absolute -bottom-2 -right-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                        <div className="absolute -top-2 -left-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                        <div className="absolute -bottom-2 -left-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                      </div>
                    )}
                  </div>
                );
              } else if (element.type === 'shape') {
                return (
                  <div
                    key={element.id}
                    className={`absolute cursor-pointer transition-all ${
                      isSelected ? 'border-2 border-blue-500' : 'border border-transparent'
                    }`}
                    style={{
                      left: element.x,
                      top: element.y,
                      width: element.width,
                      height: element.height,
                      transform: `rotate(${element.rotation}deg)`,
                      zIndex: element.zIndex,
                      color: element.fill || '#000000',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(element.id);
                    }}
                    dangerouslySetInnerHTML={{ __html: element.svgContent || '' }}
                  >
                    {isSelected && (
                      <div className="absolute inset-0">
                        <div className="absolute -top-2 -right-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                        <div className="absolute -bottom-2 -right-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                        <div className="absolute -top-2 -left-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                        <div className="absolute -bottom-2 -left-2 w-4 h-4 bg-blue-500 rounded-full"></div>
                      </div>
                    )}
                  </div>
                );
              }
              return null;
            })}
        </div>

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

BasicCanvas.displayName = 'BasicCanvas';

export { BasicCanvas };
export default BasicCanvas;