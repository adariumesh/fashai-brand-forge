
import { Card, CardContent } from '@/components/ui/card';

interface ImagePreviewProps {
  assetUrl: string;
  darkBackground: boolean;
}

export const ImagePreview = ({ assetUrl, darkBackground }: ImagePreviewProps) => {
  return (
    <Card className="bg-white/60 backdrop-blur-sm border-accent marble-shadow mb-8">
      <CardContent className="p-8">
        <div 
          className={`
            rounded-xl p-8 min-h-96 flex items-center justify-center transition-all duration-300
            ${darkBackground 
              ? 'bg-slate-900 border-2 border-slate-700' 
              : 'bg-white border-2 border-gray-200'
            }
          `}
        >
          <img
            src={assetUrl}
            alt="Generated design"
            className="max-w-full max-h-80 object-contain"
          />
        </div>
        
        <div className="mt-6 text-center">
          <p className="text-slate-600 text-sm">
            Your design with transparent background
          </p>
          <p className="text-yellow-600 text-xs mt-1">
            Toggle between light and dark to verify transparency
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
