
import React from 'react';
import { EnhancedMultiModelAI, EnhancedMultiModelAIProps } from './EnhancedMultiModelAI';

interface MultiModelAIProps {
  canvas: EnhancedMultiModelAIProps['canvas'];
  onAIGenerate: EnhancedMultiModelAIProps['onAIGenerate'];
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
