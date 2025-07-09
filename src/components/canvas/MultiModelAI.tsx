
import React from 'react';
import { EnhancedMultiModelAI } from './EnhancedMultiModelAI';

interface MultiModelAIProps {
  canvas: any;
  onAIGenerate: (imageUrl: string, metadata?: any) => void;
  currentDesign?: string;
  isVisible?: boolean;
}

export const MultiModelAI: React.FC<MultiModelAIProps> = ({ 
  canvas, 
  onAIGenerate, 
  currentDesign, 
  isVisible = true 
}) => {
  return (
    <EnhancedMultiModelAI
      canvas={canvas}
      onAIGenerate={onAIGenerate}
      currentDesign={currentDesign}
      isVisible={isVisible}
    />
  );
};
