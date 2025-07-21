// Mobile Navigation Bar - Thumb-reachable, Phase 1 compliant
// Features: Bottom navigation, gesture support, 60fps animations

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  ArrowLeft, 
  RefreshCw, 
  Download, 
  Home,
  Settings,
  HelpCircle,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { usePhase1WorkflowStore, type Phase1Step } from '@/stores/phase1WorkflowStore';

interface MobileNavigationBarProps {
  onBack?: () => void;
  onReset?: () => void;
  onExport?: () => void;
  onHome?: () => void;
  showProgress?: boolean;
}

export const MobileNavigationBar = ({
  onBack,
  onReset,
  onExport,
  onHome,
  showProgress = true
}: MobileNavigationBarProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const currentStep = usePhase1WorkflowStore(state => state.currentStep);
  const aiProgress = usePhase1WorkflowStore(state => state.aiProgress);
  const enhancementProgress = usePhase1WorkflowStore(state => state.enhancementProgress);
  const timings = usePhase1WorkflowStore(state => state.timings);
  
  // Calculate overall progress
  const getOverallProgress = useCallback(() => {
    switch (currentStep) {
      case 'prompt': return 0;
      case 'generating': return Math.min(aiProgress * 0.4, 40);
      case 'enhancing': return 40 + Math.min(enhancementProgress * 0.4, 40);
      case 'canvas': return 80;
      case 'exporting': return 90;
      case 'complete': return 100;
      default: return 0;
    }
  }, [currentStep, aiProgress, enhancementProgress]);
  
  const getStepLabel = useCallback((step: Phase1Step) => {
    switch (step) {
      case 'prompt': return 'Describe';
      case 'generating': return 'Creating';
      case 'enhancing': return 'Enhancing';
      case 'canvas': return 'Editing';
      case 'exporting': return 'Exporting';
      case 'complete': return 'Complete';
      default: return 'Unknown';
    }
  }, []);
  
  const toggleExpanded = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);
  
  return (
    <>
      {/* Main Navigation Bar - Fixed at bottom for thumb reach */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 safe-area-bottom">
        {/* Progress Indicator */}
        {showProgress && (
          <div className="px-4 py-2 bg-gray-50">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-gray-700">
                {getStepLabel(currentStep)}
              </span>
              <Badge variant="outline" className="text-xs">
                {Math.round(getOverallProgress())}%
              </Badge>
            </div>
            <Progress 
              value={getOverallProgress()} 
              className="h-1.5"
            />
            
            {/* Performance indicators for current step */}
            {currentStep === 'generating' && aiProgress > 0 && (
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>AI Generation</span>
                <span>Target: &lt;30s</span>
              </div>
            )}
            
            {currentStep === 'enhancing' && enhancementProgress > 0 && (
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>4K Enhancement</span>
                <span>Target: &lt;90s</span>
              </div>
            )}
          </div>
        )}
        
        {/* Expandable Section */}
        {isExpanded && (
          <div className="px-4 py-3 bg-white border-t border-gray-100 animate-slide-up">
            <div className="grid grid-cols-2 gap-3">
              {/* Performance stats */}
              <div className="text-xs">
                <div className="font-medium text-gray-700 mb-1">Performance</div>
                {timings.promptToGeneration && (
                  <div className="text-gray-500">
                    AI: {(timings.promptToGeneration / 1000).toFixed(1)}s
                  </div>
                )}
                {timings.generationToEnhancement && (
                  <div className="text-gray-500">
                    4K: {(timings.generationToEnhancement / 1000).toFixed(1)}s
                  </div>
                )}
                {timings.totalWorkflow && (
                  <div className="text-gray-500">
                    Total: {(timings.totalWorkflow / 1000).toFixed(1)}s
                  </div>
                )}
              </div>
              
              {/* Quick actions */}
              <div className="text-xs">
                <div className="font-medium text-gray-700 mb-1">Quick Actions</div>
                <div className="space-y-1">
                  <button className="block text-blue-600 hover:text-blue-800">
                    Save Progress
                  </button>
                  <button className="block text-blue-600 hover:text-blue-800">
                    Help & Tips
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Main Action Buttons */}
        <div className="flex items-center justify-between p-4">
          {/* Left Actions */}
          <div className="flex items-center gap-2">
            {onBack && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={onBack}
                className="touch-optimized"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            )}
            
            {onHome && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={onHome}
                className="touch-optimized"
              >
                <Home className="w-4 h-4" />
              </Button>
            )}
          </div>
          
          {/* Center - Expand/Collapse */}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleExpanded}
            className="touch-optimized"
          >
            {isExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </Button>
          
          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {onReset && currentStep !== 'prompt' && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={onReset}
                className="touch-optimized"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            )}
            
            {onExport && (currentStep === 'canvas' || currentStep === 'complete') && (
              <Button 
                size="sm"
                onClick={onExport}
                className="touch-optimized bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Download className="w-4 h-4 mr-1" />
                Export
              </Button>
            )}
          </div>
        </div>
      </div>
      
      {/* Bottom padding to account for fixed navigation */}
      <div className="h-16 md:h-0" />
      
      {/* Custom styles for mobile optimization */}
      <style jsx>{`
        .touch-optimized {
          min-height: 44px;
          min-width: 44px;
          padding: 8px 12px;
          border-radius: 8px;
          transition: all 0.1s ease-out;
          will-change: transform, background-color;
          -webkit-tap-highlight-color: transparent;
        }
        
        .touch-optimized:active {
          transform: scale(0.97);
        }
        
        .safe-area-bottom {
          padding-bottom: env(safe-area-inset-bottom);
        }
        
        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-slide-up {
          animation: slide-up 0.2s ease-out;
        }
        
        /* Performance optimizations */
        .fixed {
          will-change: transform;
          backface-visibility: hidden;
        }
        
        /* High contrast mode support */
        @media (prefers-contrast: high) {
          .fixed {
            border-color: #000000;
          }
        }
        
        /* Reduce motion for accessibility */
        @media (prefers-reduced-motion: reduce) {
          .touch-optimized {
            transition: none;
          }
          
          .animate-slide-up {
            animation: none;
          }
        }
      `}</style>
    </>
  );
};