
import React from 'react';

interface TShirtTemplateProps {
  view: 'front' | 'back' | 'sleeve-left' | 'sleeve-right';
  className?: string;
}

export const TShirtTemplate: React.FC<TShirtTemplateProps> = ({ view, className = '' }) => {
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
            {/* Print area */}
            <rect
              x="100"
              y="120"
              width="200"
              height="240"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeDasharray="5,5"
              opacity="0.7"
            />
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
            {/* Print area */}
            <rect
              x="100"
              y="120"
              width="200"
              height="240"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeDasharray="5,5"
              opacity="0.7"
            />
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
            {/* Print area */}
            <rect
              x="150"
              y="200"
              width="100"
              height="120"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeDasharray="5,5"
              opacity="0.7"
            />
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
            {/* Print area */}
            <rect
              x="150"
              y="200"
              width="100"
              height="120"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeDasharray="5,5"
              opacity="0.7"
            />
          </svg>
        );

      default:
        return null;
    }
  };

  return (
    <div className="relative">
      {renderTemplate()}
    </div>
  );
};
