import { Suspense, lazy } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
// PHASE 1: MultiModal AI removed for MVP focus - using simplified design result interface

// Use the Printify style canvas editor with proper lazy loading
const PrintifyStyleCanvas = lazy(() => 
  import('@/components/canvas/PrintifyStyleCanvas')
);

// Simplified design result interface for Phase 1
interface DesignResult {
  asset_url?: string;
  design_id?: string;
}

interface CanvasEditorSectionProps {
  designResult?: DesignResult | null;
  onDesignChange: (designData: string) => void;
  onExport: (exportUrl: string) => void;
  onBack: () => void;
  onContinue: () => void;
  showContinueButton: boolean;
}

export const CanvasEditorSection = ({
  designResult,
  onDesignChange,
  onExport,
  onBack,
  onContinue,
  showContinueButton
}: CanvasEditorSectionProps) => {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold text-promptheos-charcoal mb-4">
          Professional Design Studio 🎨
        </h2>
        <p className="text-xl text-promptheos-muted-blue">
          Create stunning designs with professional-grade tools and real-time product integration
        </p>
      </div>

      <ErrorBoundary>
        <Suspense 
          fallback={
            <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-promptheos-gold mx-auto mb-4"></div>
                <p className="text-promptheos-muted-blue">Loading Canvas Editor...</p>
                <p className="text-sm text-gray-500 mt-2">
                  This may take a moment on first load
                </p>
              </div>
            </div>
          }
        >
          <PrintifyStyleCanvas
            design={{
              imageUrl: designResult?.asset_url || '',
              prompt: 'User design'
            }}
            onDesignChange={onDesignChange}
            onExport={onExport}
          />
        </Suspense>
      </ErrorBoundary>

      <div className="mt-8 text-center">
        <div className="flex gap-4 justify-center">
          <Button 
            onClick={onBack}
            variant="outline"
            size="lg"
            className="border-promptheos-gold/30 text-promptheos-charcoal hover:bg-promptheos-gold/10"
          >
            Back to Options
          </Button>
          {showContinueButton && (
            <Button 
              onClick={onContinue}
              size="lg"
              className="gold-gradient hover:gold-glow text-promptheos-charcoal px-8 py-3 font-semibold"
            >
              Continue with Design
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};