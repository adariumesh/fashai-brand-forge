import React, { useState, useEffect, useCallback } from 'react';
import { Canvas } from 'fabric';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { 
  Smartphone, 
  Zap, 
  TrendingUp, 
  AlertTriangle, 
  Settings,
  RefreshCw,
  Eye,
  EyeOff
} from 'lucide-react';

interface MobileCanvasOptimizerProps {
  canvas: Canvas | null;
  isVisible?: boolean;
  onOptimizationChange?: (enabled: boolean) => void;
}

interface PerformanceMetrics {
  fps: number;
  objectCount: number;
  memoryUsage: number;
  renderTime: number;
  touchResponsiveness: number;
}

interface OptimizationSettings {
  enablePerformanceMode: boolean;
  reduceQuality: boolean;
  limitObjects: boolean;
  throttleRendering: boolean;
  enableTouchOptimization: boolean;
  hideOffscreenObjects: boolean;
}

export const MobileCanvasOptimizer: React.FC<MobileCanvasOptimizerProps> = ({
  canvas,
  isVisible = true,
  onOptimizationChange
}) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fps: 0,
    objectCount: 0,
    memoryUsage: 0,
    renderTime: 0,
    touchResponsiveness: 0
  });

  const [settings, setSettings] = useState<OptimizationSettings>({
    enablePerformanceMode: true,
    reduceQuality: false,
    limitObjects: true,
    throttleRendering: true,
    enableTouchOptimization: true,
    hideOffscreenObjects: false
  });

  const [isOptimizing, setIsOptimizing] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Performance monitoring
  const monitorPerformance = useCallback(() => {
    if (!canvas) return;

    const startTime = performance.now();
    let frameCount = 0;
    let lastTime = startTime;

    const measureFrame = () => {
      const now = performance.now();
      frameCount++;
      
      if (now - lastTime >= 1000) {
        const fps = Math.round((frameCount * 1000) / (now - lastTime));
        const objectCount = canvas.getObjects().length;
        const memoryUsage = (performance as Performance).memory ? 
          Math.round((performance as Performance).memory.usedJSHeapSize / 1024 / 1024) : 0;
        const renderTime = now - startTime;

        setMetrics(prev => ({
          ...prev,
          fps,
          objectCount,
          memoryUsage,
          renderTime: Math.round(renderTime)
        }));

        frameCount = 0;
        lastTime = now;
      }
      
      requestAnimationFrame(measureFrame);
    };

    requestAnimationFrame(measureFrame);
  }, [canvas]);

  // Apply optimizations
  const applyOptimizations = useCallback(() => {
    if (!canvas) return;

    setIsOptimizing(true);

    try {
      // Performance mode optimizations
      if (settings.enablePerformanceMode) {
        canvas.renderOnAddRemove = !settings.throttleRendering;
        canvas.skipTargetFind = settings.reduceQuality;
        canvas.perPixelTargetFind = !settings.reduceQuality;
      }

      // Object count limitation
      if (settings.limitObjects) {
        const objects = canvas.getObjects();
        const maxObjects = 30; // Limit for mobile
        
        if (objects.length > maxObjects) {
          const excess = objects.length - maxObjects;
          const oldestObjects = objects.slice(0, excess);
          oldestObjects.forEach(obj => canvas.remove(obj));
        }
      }

      // Hide offscreen objects
      if (settings.hideOffscreenObjects) {
        const viewport = canvas.vptCoords;
        canvas.getObjects().forEach(obj => {
          const objCoords = obj.getBoundingRect();
          const isVisible = (
            objCoords.left < viewport.br.x &&
            objCoords.top < viewport.br.y &&
            objCoords.left + objCoords.width > viewport.tl.x &&
            objCoords.top + objCoords.height > viewport.tl.y
          );
          
          obj.set('visible', isVisible);
        });
      }

      // Touch optimization
      if (settings.enableTouchOptimization) {
        canvas.selection = true;
        canvas.hoverCursor = 'pointer';
        canvas.moveCursor = 'grab';
        
        // Increase touch target size
        canvas.targetFindTolerance = 10;
      }

      canvas.renderAll();
      
      if (onOptimizationChange) {
        onOptimizationChange(settings.enablePerformanceMode);
      }

    } catch (error) {
      console.error('Optimization failed:', error);
    } finally {
      setIsOptimizing(false);
    }
  }, [canvas, settings, onOptimizationChange]);

  // Auto-optimize based on performance
  const autoOptimize = useCallback(() => {
    if (!canvas) return;

    const { fps, objectCount, memoryUsage } = metrics;
    const needsOptimization = fps < 30 || objectCount > 25 || memoryUsage > 100;

    if (needsOptimization) {
      setSettings(prev => ({
        ...prev,
        enablePerformanceMode: true,
        reduceQuality: fps < 20,
        limitObjects: objectCount > 30,
        throttleRendering: fps < 25,
        hideOffscreenObjects: objectCount > 20
      }));
    }
  }, [canvas, metrics]);

  // Update settings
  const updateSetting = (key: keyof OptimizationSettings, value: boolean) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // Reset to defaults
  const resetToDefaults = () => {
    setSettings({
      enablePerformanceMode: true,
      reduceQuality: false,
      limitObjects: true,
      throttleRendering: true,
      enableTouchOptimization: true,
      hideOffscreenObjects: false
    });
  };

  // Get performance status
  const getPerformanceStatus = () => {
    const { fps, objectCount, memoryUsage } = metrics;
    
    if (fps >= 50 && objectCount < 20 && memoryUsage < 50) {
      return { status: 'excellent', color: 'bg-green-100 text-green-800' };
    } else if (fps >= 30 && objectCount < 30 && memoryUsage < 100) {
      return { status: 'good', color: 'bg-blue-100 text-blue-800' };
    } else if (fps >= 20 && objectCount < 40 && memoryUsage < 150) {
      return { status: 'fair', color: 'bg-yellow-100 text-yellow-800' };
    } else {
      return { status: 'poor', color: 'bg-red-100 text-red-800' };
    }
  };

  // Setup performance monitoring
  useEffect(() => {
    if (canvas && isVisible) {
      monitorPerformance();
    }
  }, [canvas, isVisible, monitorPerformance]);

  // Apply optimizations when settings change
  useEffect(() => {
    applyOptimizations();
  }, [settings, applyOptimizations]);

  // Auto-optimize every 5 seconds
  useEffect(() => {
    const interval = setInterval(autoOptimize, 5000);
    return () => clearInterval(interval);
  }, [autoOptimize]);

  if (!isVisible) {
    return null;
  }

  const performanceStatus = getPerformanceStatus();

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Smartphone className="w-4 h-4 text-blue-600" />
          Mobile Canvas Optimizer
          <Badge className={performanceStatus.color}>
            {performanceStatus.status}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Performance Metrics */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-3 h-3 text-green-600" />
              <span>FPS</span>
            </div>
            <div className="text-lg font-bold">{metrics.fps}</div>
            <Progress value={Math.min(100, (metrics.fps / 60) * 100)} className="h-1" />
          </div>
          
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Zap className="w-3 h-3 text-blue-600" />
              <span>Objects</span>
            </div>
            <div className="text-lg font-bold">{metrics.objectCount}</div>
            <Progress value={Math.min(100, (metrics.objectCount / 50) * 100)} className="h-1" />
          </div>
          
          <div className="space-y-1">
            <span className="text-xs text-gray-500">Memory (MB)</span>
            <div className="text-sm font-medium">{metrics.memoryUsage}</div>
          </div>
          
          <div className="space-y-1">
            <span className="text-xs text-gray-500">Render Time</span>
            <div className="text-sm font-medium">{metrics.renderTime}ms</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-2">
          <Button
            onClick={applyOptimizations}
            disabled={isOptimizing}
            size="sm"
            className="flex-1"
          >
            {isOptimizing ? (
              <>
                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                Optimizing...
              </>
            ) : (
              <>
                <Zap className="w-3 h-3 mr-1" />
                Optimize
              </>
            )}
          </Button>
          
          <Button
            onClick={autoOptimize}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            Auto-Optimize
          </Button>
        </div>

        {/* Performance Warnings */}
        {(metrics.fps < 30 || metrics.objectCount > 30) && (
          <div className="flex items-start gap-2 p-2 bg-yellow-50 rounded-lg">
            <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5" />
            <div className="text-xs text-yellow-700">
              <p className="font-medium">Performance Warning</p>
              <p>
                {metrics.fps < 30 && "Low FPS detected. "}
                {metrics.objectCount > 30 && "Too many objects. "}
                Enable optimizations for better performance.
              </p>
            </div>
          </div>
        )}

        {/* Advanced Settings */}
        <div className="space-y-3">
          <Button
            onClick={() => setShowAdvanced(!showAdvanced)}
            variant="ghost"
            size="sm"
            className="w-full flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Advanced Settings
            </span>
            {showAdvanced ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </Button>

          {showAdvanced && (
            <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between">
                <Label htmlFor="performance-mode" className="text-xs">Performance Mode</Label>
                <Switch
                  id="performance-mode"
                  checked={settings.enablePerformanceMode}
                  onCheckedChange={(checked) => updateSetting('enablePerformanceMode', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="reduce-quality" className="text-xs">Reduce Quality</Label>
                <Switch
                  id="reduce-quality"
                  checked={settings.reduceQuality}
                  onCheckedChange={(checked) => updateSetting('reduceQuality', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="limit-objects" className="text-xs">Limit Objects</Label>
                <Switch
                  id="limit-objects"
                  checked={settings.limitObjects}
                  onCheckedChange={(checked) => updateSetting('limitObjects', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="throttle-rendering" className="text-xs">Throttle Rendering</Label>
                <Switch
                  id="throttle-rendering"
                  checked={settings.throttleRendering}
                  onCheckedChange={(checked) => updateSetting('throttleRendering', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="touch-optimization" className="text-xs">Touch Optimization</Label>
                <Switch
                  id="touch-optimization"
                  checked={settings.enableTouchOptimization}
                  onCheckedChange={(checked) => updateSetting('enableTouchOptimization', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="hide-offscreen" className="text-xs">Hide Offscreen</Label>
                <Switch
                  id="hide-offscreen"
                  checked={settings.hideOffscreenObjects}
                  onCheckedChange={(checked) => updateSetting('hideOffscreenObjects', checked)}
                />
              </div>

              <Button
                onClick={resetToDefaults}
                variant="outline"
                size="sm"
                className="w-full text-xs"
              >
                Reset to Defaults
              </Button>
            </div>
          )}
        </div>

        {/* Performance Tips */}
        <div className="text-xs text-gray-500 space-y-1">
          <p>💡 <strong>Tips for better performance:</strong></p>
          <ul className="space-y-1 ml-4">
            <li>• Keep object count under 30</li>
            <li>• Use vector shapes instead of images when possible</li>
            <li>• Enable performance mode on slower devices</li>
            <li>• Limit canvas zoom levels</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};