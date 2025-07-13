import React, { useRef, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, Maximize, Grid } from 'lucide-react';

interface PrecisionCanvasProps {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  width: number;
  height: number;
  printArea: {
    x: number;
    y: number;
    width: number;
    height: number;
    dpi: number;
  };
  currentView: 'front' | 'back' | 'sleeve-left' | 'sleeve-right';
}

export const PrecisionCanvas: React.FC<PrecisionCanvasProps> = ({
  canvasRef,
  width,
  height,
  printArea,
  currentView
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = React.useState(100);
  const [showGrid, setShowGrid] = React.useState(false);

  // Calculate print area dimensions in inches
  const printWidthInches = (printArea.width / printArea.dpi).toFixed(1);
  const printHeightInches = (printArea.height / printArea.dpi).toFixed(1);

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 25, 400));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 25, 25));
  };

  const handleFitToView = () => {
    if (containerRef.current) {
      const container = containerRef.current;
      const containerWidth = container.offsetWidth - 40; // Padding
      const containerHeight = container.offsetHeight - 40;
      
      const scaleX = containerWidth / width;
      const scaleY = containerHeight / height;
      const scale = Math.min(scaleX, scaleY) * 100;
      
      setZoom(Math.max(25, Math.min(400, scale)));
    }
  };

  return (
    <div ref={containerRef} className="relative bg-gray-50 overflow-hidden">
      {/* Canvas Controls Overlay */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
        <Badge variant="secondary" className="text-xs font-mono">
          {zoom}%
        </Badge>
        
        <div className="flex items-center gap-1 bg-white rounded-md shadow-sm border">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomOut}
            disabled={zoom <= 25}
            className="h-8 w-8 p-0"
          >
            <ZoomOut className="h-3 w-3" />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleFitToView}
            className="h-8 w-8 p-0"
          >
            <Maximize className="h-3 w-3" />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomIn}
            disabled={zoom >= 400}
            className="h-8 w-8 p-0"
          >
            <ZoomIn className="h-3 w-3" />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowGrid(!showGrid)}
            className="h-8 w-8 p-0"
            title="Toggle Grid"
          >
            <Grid className={`h-3 w-3 ${showGrid ? 'text-blue-600' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Print Area Info */}
      <div className="absolute top-4 right-4 z-10">
        <div className="bg-white rounded-md shadow-sm border p-2">
          <div className="text-xs text-gray-600 mb-1">Print Area</div>
          <div className="text-sm font-medium">
            {printWidthInches}" × {printHeightInches}"
          </div>
          <div className="text-xs text-gray-500">
            {printArea.width} × {printArea.height} px @ {printArea.dpi} DPI
          </div>
        </div>
      </div>

      {/* Canvas Container */}
      <div 
        className="relative flex items-center justify-center min-h-[600px] p-8"
        style={{
          backgroundImage: showGrid ? `
            linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px)
          ` : undefined,
          backgroundSize: showGrid ? '20px 20px' : undefined,
        }}
      >
        <div 
          className="relative bg-white rounded-lg shadow-lg"
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: 'center center',
            transition: 'transform 0.2s ease-in-out'
          }}
        >
          {/* Canvas Element */}
          <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className="border border-gray-200 rounded-lg"
            style={{
              touchAction: 'none',
              display: 'block'
            }}
          />
          
          {/* Precision Guides Overlay */}
          <div 
            className="absolute border-2 border-blue-500 border-dashed pointer-events-none"
            style={{
              left: printArea.x,
              top: printArea.y,
              width: printArea.width,
              height: printArea.height,
            }}
          >
            {/* Corner Markers */}
            <div className="absolute -top-1 -left-1 w-2 h-2 bg-blue-500 rounded-full"></div>
            <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full"></div>
            <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-blue-500 rounded-full"></div>
            <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-blue-500 rounded-full"></div>
            
            {/* Print Area Label */}
            <div className="absolute -top-6 left-0 bg-blue-500 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
              Safe Print Zone
            </div>
          </div>
          
          {/* Ruler Guides */}
          <div className="absolute -top-6 left-0 right-0 h-4 bg-gray-100 border-b border-gray-300">
            {/* Horizontal ruler marks */}
            {Array.from({ length: Math.ceil(width / 50) + 1 }, (_, i) => (
              <div
                key={i}
                className="absolute top-0 w-px bg-gray-400"
                style={{ left: i * 50 }}
              >
                <div className="absolute -top-3 -left-3 text-xs text-gray-500 w-6 text-center">
                  {i * 50}
                </div>
              </div>
            ))}
          </div>
          
          <div className="absolute -left-6 top-0 bottom-0 w-4 bg-gray-100 border-r border-gray-300">
            {/* Vertical ruler marks */}
            {Array.from({ length: Math.ceil(height / 50) + 1 }, (_, i) => (
              <div
                key={i}
                className="absolute left-0 h-px bg-gray-400"
                style={{ top: i * 50 }}
              >
                <div className="absolute -left-8 -top-2 text-xs text-gray-500 w-6 text-center transform -rotate-90">
                  {i * 50}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="absolute bottom-4 left-4 right-4 z-10">
        <div className="bg-white rounded-md shadow-sm border p-2 flex items-center justify-between">
          <div className="flex items-center gap-4 text-xs text-gray-600">
            <span>View: {currentView.charAt(0).toUpperCase() + currentView.slice(1)}</span>
            <span>•</span>
            <span>Zoom: {zoom}%</span>
            {showGrid && (
              <>
                <span>•</span>
                <span>Grid: 20px</span>
              </>
            )}
          </div>
          
          <div className="text-xs text-gray-500">
            Canvas: {width} × {height} px
          </div>
        </div>
      </div>
    </div>
  );
};