
import { CreativeBriefBuilder, CreativeBrief } from '@/components/creative/CreativeBriefBuilder';

interface CreativeBriefSectionProps {
  onBriefComplete: (brief: CreativeBrief) => void;
  initialPrompt?: string;
}

export const CreativeBriefSection = ({ 
  onBriefComplete, 
  initialPrompt = ''
}: CreativeBriefSectionProps) => {
  return (
    <CreativeBriefBuilder 
      onBriefComplete={onBriefComplete}
      initialPrompt={initialPrompt}
    />
  );
};
