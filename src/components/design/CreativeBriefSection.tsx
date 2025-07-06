import { CreativeBriefBuilder, CreativeBrief } from '@/components/creative/CreativeBriefBuilder';

interface CreativeBriefSectionProps {
  onBriefComplete: (brief: CreativeBrief) => void;
  initialPrompt?: string;
  isGenerating: boolean;
}

export const CreativeBriefSection = ({ 
  onBriefComplete, 
  initialPrompt = '', 
  isGenerating 
}: CreativeBriefSectionProps) => {
  return (
    <CreativeBriefBuilder 
      onBriefComplete={onBriefComplete}
      initialPrompt={initialPrompt}
    />
  );
};