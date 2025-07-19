import React from 'react';

interface TShirtTemplateProps {
  view: 'front' | 'back' | 'sleeve-left' | 'sleeve-right';
  className?: string;
  showPrintBoundaries?: boolean;
  dpi?: number;
}

// Professional print specifications for POD
const PRINT_SPECS = {
  front: { x: 100, y: 120, width: 200, height: 240, bleed: 3, safetyMargin: 5 },
  back: { x: 100, y: 120, width: 200, height: 240, bleed: 3, safetyMargin: 5 },
  'sleeve-left': { x: 150, y: 200, width: 100, height: 120, bleed: 2, safetyMargin: 3 },
  'sleeve-right': { x: 150, y: 200, width: 100, height: 120, bleed: 2, safetyMargin: 3 }
};

export const TShirtTemplate: React.FC<TShirtTemplateProps> = ({ 
  view, 
  className = '', 
  showPrintBoundaries = true,
  dpi = 300 
}) => {
  const renderTemplate = () => {
    switch (view) {
      case 'front':
        return (
          <svg viewBox="0 0 400 500" className={className}>
            {/* T-shirt outline */}
            <path
              d="M50 100 L50 80 C50 70 60 60 70 60 L120 60 C120 40 140 20 200 20 C260 20 280 40 280 60 L330 60 C340 60 350 70 350 80 L350 100 L380 120 L380 480 C380 490 370 500 360 500 L40 500 C30 500 20 490 20 480 L20 120 Z"
              fill="#f8f9fa"
              stroke="#e9ecef"
              strokeWidth="2"
            />
            {/* Professional print boundaries */}
            {showPrintBoundaries && (
              <g id="print-boundaries">
                {/* Main print area */}
                <rect
                  x={PRINT_SPECS[view].x}
                  y={PRINT_SPECS[view].y}
                  width={PRINT_SPECS[view].width}
                  height={PRINT_SPECS[view].height}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="2"
                  strokeDasharray="8,4"
                  opacity="0.8"
                />
                
                {/* Safety margin guide */}
                <rect
                  x={PRINT_SPECS[view].x + PRINT_SPECS[view].safetyMargin}
                  y={PRINT_SPECS[view].y + PRINT_SPECS[view].safetyMargin}
                  width={PRINT_SPECS[view].width - (PRINT_SPECS[view].safetyMargin * 2)}
                  height={PRINT_SPECS[view].height - (PRINT_SPECS[view].safetyMargin * 2)}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1"
                  strokeDasharray="4,2"
                  opacity="0.6"
                />
                
                {/* Bleed area (extends outside print area) */}
                <rect
                  x={PRINT_SPECS[view].x - PRINT_SPECS[view].bleed}
                  y={PRINT_SPECS[view].y - PRINT_SPECS[view].bleed}
                  width={PRINT_SPECS[view].width + (PRINT_SPECS[view].bleed * 2)}
                  height={PRINT_SPECS[view].height + (PRINT_SPECS[view].bleed * 2)}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                  opacity="0.4"
                />
                
                {/* Print area labels */}
                <text
                  x={PRINT_SPECS[view].x + PRINT_SPECS[view].width / 2}
                  y={PRINT_SPECS[view].y - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#3b82f6"
                  opacity="0.7"
                >
                  Print Area ({PRINT_SPECS[view].width}×{PRINT_SPECS[view].height}px @ {dpi}DPI)
                </text>
                
                <text
                  x={PRINT_SPECS[view].x + PRINT_SPECS[view].safetyMargin + (PRINT_SPECS[view].width - PRINT_SPECS[view].safetyMargin * 2) / 2}
                  y={PRINT_SPECS[view].y + PRINT_SPECS[view].safetyMargin + 15}
                  textAnchor="middle"
                  fontSize="8"
                  fill="#10b981"
                  opacity="0.6"
                >
                  Safe Zone (Text & Critical Elements)
                </text>
              </g>
            )}
          </svg>
        );
      
      case 'back':
        return (
          <svg viewBox="0 0 400 500" className={className}>
            {/* T-shirt outline - back view */}
            <path
              d="M50 100 L50 80 C50 70 60 60 70 60 L120 60 C120 40 140 20 200 20 C260 20 280 40 280 60 L330 60 C340 60 350 70 350 80 L350 100 L380 120 L380 480 C380 490 370 500 360 500 L40 500 C30 500 20 490 20 480 L20 120 Z"
              fill="#f8f9fa"
              stroke="#e9ecef"
              strokeWidth="2"
            />
            {/* Professional print boundaries */}
            {showPrintBoundaries && (
              <g id="print-boundaries">
                {/* Main print area */}
                <rect
                  x={PRINT_SPECS[view].x}
                  y={PRINT_SPECS[view].y}
                  width={PRINT_SPECS[view].width}
                  height={PRINT_SPECS[view].height}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="2"
                  strokeDasharray="8,4"
                  opacity="0.8"
                />
                
                {/* Safety margin guide */}
                <rect
                  x={PRINT_SPECS[view].x + PRINT_SPECS[view].safetyMargin}
                  y={PRINT_SPECS[view].y + PRINT_SPECS[view].safetyMargin}
                  width={PRINT_SPECS[view].width - (PRINT_SPECS[view].safetyMargin * 2)}
                  height={PRINT_SPECS[view].height - (PRINT_SPECS[view].safetyMargin * 2)}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1"
                  strokeDasharray="4,2"
                  opacity="0.6"
                />
                
                {/* Bleed area */}
                <rect
                  x={PRINT_SPECS[view].x - PRINT_SPECS[view].bleed}
                  y={PRINT_SPECS[view].y - PRINT_SPECS[view].bleed}
                  width={PRINT_SPECS[view].width + (PRINT_SPECS[view].bleed * 2)}
                  height={PRINT_SPECS[view].height + (PRINT_SPECS[view].bleed * 2)}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                  opacity="0.4"
                />
              </g>
            )}
          </svg>
        );

      case 'sleeve-left':
        return (
          <svg viewBox="0 0 400 500" className={className}>
            {/* Sleeve outline */}
            <path
              d="M100 150 C80 140 60 160 50 180 L40 250 C35 270 45 290 60 300 L100 320 C120 330 140 320 150 300 L180 250 C190 230 180 210 160 200 Z"
              fill="#f8f9fa"
              stroke="#e9ecef"
              strokeWidth="2"
            />
            {/* Professional print boundaries */}
            {showPrintBoundaries && (
              <g id="print-boundaries">
                {/* Main print area */}
                <rect
                  x={PRINT_SPECS[view].x}
                  y={PRINT_SPECS[view].y}
                  width={PRINT_SPECS[view].width}
                  height={PRINT_SPECS[view].height}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="2"
                  strokeDasharray="8,4"
                  opacity="0.8"
                />
                
                {/* Safety margin guide */}
                <rect
                  x={PRINT_SPECS[view].x + PRINT_SPECS[view].safetyMargin}
                  y={PRINT_SPECS[view].y + PRINT_SPECS[view].safetyMargin}
                  width={PRINT_SPECS[view].width - (PRINT_SPECS[view].safetyMargin * 2)}
                  height={PRINT_SPECS[view].height - (PRINT_SPECS[view].safetyMargin * 2)}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1"
                  strokeDasharray="4,2"
                  opacity="0.6"
                />
                
                {/* Bleed area */}
                <rect
                  x={PRINT_SPECS[view].x - PRINT_SPECS[view].bleed}
                  y={PRINT_SPECS[view].y - PRINT_SPECS[view].bleed}
                  width={PRINT_SPECS[view].width + (PRINT_SPECS[view].bleed * 2)}
                  height={PRINT_SPECS[view].height + (PRINT_SPECS[view].bleed * 2)}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                  opacity="0.4"
                />
              </g>
            )}
          </svg>
        );

      case 'sleeve-right':
        return (
          <svg viewBox="0 0 400 500" className={className}>
            {/* Sleeve outline - mirrored */}
            <path
              d="M300 150 C320 140 340 160 350 180 L360 250 C365 270 355 290 340 300 L300 320 C280 330 260 320 250 300 L220 250 C210 230 220 210 240 200 Z"
              fill="#f8f9fa"
              stroke="#e9ecef"
              strokeWidth="2"
            />
            {/* Professional print boundaries */}
            {showPrintBoundaries && (
              <g id="print-boundaries">
                {/* Main print area */}
                <rect
                  x={PRINT_SPECS[view].x}
                  y={PRINT_SPECS[view].y}
                  width={PRINT_SPECS[view].width}
                  height={PRINT_SPECS[view].height}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="2"
                  strokeDasharray="8,4"
                  opacity="0.8"
                />
                
                {/* Safety margin guide */}
                <rect
                  x={PRINT_SPECS[view].x + PRINT_SPECS[view].safetyMargin}
                  y={PRINT_SPECS[view].y + PRINT_SPECS[view].safetyMargin}
                  width={PRINT_SPECS[view].width - (PRINT_SPECS[view].safetyMargin * 2)}
                  height={PRINT_SPECS[view].height - (PRINT_SPECS[view].safetyMargin * 2)}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1"
                  strokeDasharray="4,2"
                  opacity="0.6"
                />
                
                {/* Bleed area */}
                <rect
                  x={PRINT_SPECS[view].x - PRINT_SPECS[view].bleed}
                  y={PRINT_SPECS[view].y - PRINT_SPECS[view].bleed}
                  width={PRINT_SPECS[view].width + (PRINT_SPECS[view].bleed * 2)}
                  height={PRINT_SPECS[view].height + (PRINT_SPECS[view].bleed * 2)}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                  opacity="0.4"
                />
              </g>
            )}
          </svg>
        );

      default:
        return null;
    }
  };

  return (
    <div className="relative">
      {renderTemplate()}
      
      {/* Print specifications legend */}
      {showPrintBoundaries && (
        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-lg p-2 text-xs space-y-1 border shadow-sm">
          <div className="font-medium text-gray-700">Print Guidelines</div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-blue-500 border-dashed border-t-2"></div>
            <span className="text-gray-600">Print Area</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-green-500 border-dashed border-t-2"></div>
            <span className="text-gray-600">Safe Zone</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-red-400 border-dashed border-t-2"></div>
            <span className="text-gray-600">Bleed Area</span>
          </div>
        </div>
      )}
    </div>
  );
};

// Export print specifications for use in canvas
export { PRINT_SPECS };