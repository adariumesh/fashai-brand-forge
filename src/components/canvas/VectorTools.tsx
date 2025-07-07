import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Shapes, 
  Upload, 
  Download, 
  Square, 
  Circle, 
  Triangle,
  Pentagon,
  Pencil,
  Bezier,
  FileImage,
  Printer,
  Zap,
  AlertCircle,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { VectorGraphicsEngine } from '@/utils/vectorGraphics';

interface VectorToolsProps {
  canvas: fabric.Canvas | null;
  className?: string;
}

export const VectorTools: React.FC<VectorToolsProps> = ({ 
  canvas, 
  className = '' 
}) => {
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [vectorEngine, setVectorEngine] = useState<VectorGraphicsEngine | null>(null);
  const [vectorInfo, setVectorInfo] = useState<Array<{ object: fabric.Object; metadata: any; printReady: boolean }>>([]);
  const [selectedTool, setSelectedTool] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize vector engine when canvas is available
  React.useEffect(() => {
    if (canvas) {
      const engine = new VectorGraphicsEngine(canvas);
      setVectorEngine(engine);
      updateVectorInfo();
    }
  }, [canvas]);

  // Update vector info when canvas changes
  React.useEffect(() => {
    if (vectorEngine) {
      const handleCanvasChange = () => updateVectorInfo();
      canvas?.on('object:added', handleCanvasChange);
      canvas?.on('object:removed', handleCanvasChange);
      canvas?.on('object:modified', handleCanvasChange);
      
      return () => {
        canvas?.off('object:added', handleCanvasChange);
        canvas?.off('object:removed', handleCanvasChange);
        canvas?.off('object:modified', handleCanvasChange);
      };
    }
  }, [vectorEngine, canvas]);

  const updateVectorInfo = () => {
    if (vectorEngine) {
      const info = vectorEngine.getVectorInfo();
      setVectorInfo(info);
    }
  };

  const handleSVGImport = async (file: File) => {
    if (!vectorEngine) return;

    setIsImporting(true);
    setImportError(null);

    try {
      await vectorEngine.importSVG(file, {
        preserveAspectRatio: true,
        maxWidth: 300,
        maxHeight: 300,
        optimizeForPrint: true,
        simplifyPaths: true
      });
      
      updateVectorInfo();
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Failed to import SVG');
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'image/svg+xml') {
      handleSVGImport(file);
    } else {
      setImportError('Please select a valid SVG file');
    }
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const createShape = (type: 'rectangle' | 'circle' | 'triangle' | 'polygon') => {
    if (!vectorEngine) return;

    try {
      const options = type === 'polygon' ? {
        points: [
          { x: 50, y: 0 },
          { x: 95, y: 30 },
          { x: 80, y: 90 },
          { x: 20, y: 90 },
          { x: 5, y: 30 }
        ]
      } : {};

      vectorEngine.createVectorShape(type, {
        fill: 'rgba(99, 102, 241, 0.1)',
        stroke: 'var(--color-accent-600)',
        strokeWidth: 2,
        ...options
      });
      
      setSelectedTool(type);
      updateVectorInfo();
    } catch (error) {
      console.error('Failed to create shape:', error);
    }
  };

  const exportSVG = () => {
    if (!vectorEngine) return;

    try {
      const svgContent = vectorEngine.exportSVG({
        format: 'svg',
        quality: 'print',
        includeBackground: false
      });

      // Create download link
      const blob = new Blob([svgContent], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `design-${Date.now()}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export SVG:', error);
    }
  };

  const optimizeForPrint = () => {
    if (!vectorEngine || !canvas) return;

    const activeObject = canvas.getActiveObject();
    if (activeObject) {
      vectorEngine.optimizeForPrint(activeObject);
      updateVectorInfo();
      canvas.renderAll();
    }
  };

  const getShapeIcon = (type: string) => {
    switch (type) {
      case 'rectangle': return <Square className="w-4 h-4" />;
      case 'circle': return <Circle className="w-4 h-4" />;
      case 'triangle': return <Triangle className="w-4 h-4" />;
      case 'polygon': return <Pentagon className="w-4 h-4" />;
      default: return <Shapes className="w-4 h-4" />;
    }
  };

  const printReadyCount = vectorInfo.filter(info => info.printReady).length;
  const totalVectorCount = vectorInfo.length;

  return (
    <div className={`space-y-[var(--space-4)] ${className}`}>
      {/* Vector Tools Header */}
      <Card className="border-[var(--color-accent-200)]">
        <CardHeader>
          <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
            <Shapes className="w-5 h-5 text-[var(--color-accent-600)]" />
            Vector Graphics
            {totalVectorCount > 0 && (
              <Badge className="bg-[var(--color-accent-100)] text-[var(--color-accent-700)]">
                {totalVectorCount} vector{totalVectorCount !== 1 ? 's' : ''}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-[var(--space-6)]">
          
          {/* SVG Import */}
          <div className="space-y-[var(--space-3)]">
            <label className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
              Import SVG
            </label>
            <div className="flex gap-[var(--space-2)]">
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                className="flex-1"
                disabled={isImporting}
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Choose SVG File
                  </>
                )}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".svg,image/svg+xml"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>
            
            {importError && (
              <div className="p-2 bg-[var(--color-danger-50)] border border-[var(--color-danger-200)] rounded-[var(--radius-md)] text-xs">
                <div className="flex items-center gap-2 text-[var(--color-danger-700)]">
                  <AlertCircle className="w-3 h-3" />
                  {importError}
                </div>
              </div>
            )}
          </div>

          {/* Shape Tools */}
          <div className="space-y-[var(--space-3)]">
            <label className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
              Create Shapes
            </label>
            <div className="grid grid-cols-2 gap-[var(--space-2)]">
              {[
                { type: 'rectangle', label: 'Rectangle', icon: Square },
                { type: 'circle', label: 'Circle', icon: Circle },
                { type: 'triangle', label: 'Triangle', icon: Triangle },
                { type: 'polygon', label: 'Pentagon', icon: Pentagon }
              ].map(({ type, label, icon: Icon }) => (
                <Button
                  key={type}
                  onClick={() => createShape(type as any)}
                  variant={selectedTool === type ? "default" : "outline"}
                  size="sm"
                  className="h-auto py-[var(--space-3)] flex flex-col items-center gap-[var(--space-1)]"
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-xs">{label}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Vector Export */}
          <div className="space-y-[var(--space-3)]">
            <label className="text-body font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
              Export
            </label>
            <Button
              onClick={exportSVG}
              variant="outline"
              className="w-full"
              disabled={totalVectorCount === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Export as SVG
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Vector Analysis */}
      {totalVectorCount > 0 && (
        <Card className="border-[var(--color-accent-200)]">
          <CardHeader>
            <CardTitle className="text-title flex items-center gap-[var(--space-2)]">
              <Printer className="w-5 h-5 text-[var(--color-accent-600)]" />
              Print Quality
              <Badge className={`${printReadyCount === totalVectorCount ? 'bg-[var(--color-success-100)] text-[var(--color-success-700)]' : 'bg-[var(--color-warning-100)] text-[var(--color-warning-700)]'}`}>
                {printReadyCount}/{totalVectorCount} ready
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-[var(--space-4)]">
            
            {/* Print Optimization */}
            <div className="space-y-[var(--space-2)]">
              <Button
                onClick={optimizeForPrint}
                variant="outline"
                className="w-full"
                disabled={!canvas?.getActiveObject()}
              >
                <Zap className="w-4 h-4 mr-2" />
                Optimize Selected for Print
              </Button>
              
              <div className="text-xs text-[var(--color-text-muted)] bg-[var(--color-surface)] p-2 rounded-[var(--radius-md)]">
                💡 Select a vector object and click optimize to ensure print quality
              </div>
            </div>

            {/* Vector Objects List */}
            <div className="space-y-[var(--space-2)]">
              <label className="text-small font-[var(--font-weight-medium)] text-[var(--color-text-primary)]">
                Vector Objects
              </label>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {vectorInfo.map((info, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 bg-[var(--color-surface)] rounded-[var(--radius-md)] text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {getShapeIcon(info.metadata.shapeType || 'unknown')}
                      <span className="text-[var(--color-text-secondary)]">
                        {info.metadata.shapeType || 'Imported SVG'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {info.printReady ? (
                        <CheckCircle2 className="w-3 h-3 text-[var(--color-success-600)]" />
                      ) : (
                        <AlertCircle className="w-3 h-3 text-[var(--color-warning-600)]" />
                      )}
                      <span className={`text-xs ${info.printReady ? 'text-[var(--color-success-600)]' : 'text-[var(--color-warning-600)]'}`}>
                        {info.printReady ? 'Ready' : 'Needs optimization'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Print Guidelines */}
            <div className="p-2 bg-[var(--color-accent-50)] rounded-[var(--radius-md)] text-xs">
              <div className="text-[var(--color-accent-700)] font-medium mb-1">📏 Print Guidelines</div>
              <div className="space-y-1 text-[var(--color-accent-600)]">
                <div>• Minimum stroke width: 1px at 300 DPI</div>
                <div>• Use CMYK-compatible colors</div>
                <div>• Vector graphics scale without quality loss</div>
                <div>• Optimize before printing for best results</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Getting Started */}
      {totalVectorCount === 0 && (
        <Card className="border-[var(--color-surface-hover)]">
          <CardContent className="p-[var(--space-6)] text-center">
            <Shapes className="w-8 h-8 text-[var(--color-text-muted)] mx-auto mb-[var(--space-3)]" />
            <h3 className="text-body font-[var(--font-weight-semibold)] text-[var(--color-text-primary)] mb-[var(--space-2)]">
              Create Vector Graphics
            </h3>
            <p className="text-small text-[var(--color-text-muted)] mb-[var(--space-4)]">
              Import SVG files or create shapes for scalable, print-ready graphics
            </p>
            <div className="text-xs text-[var(--color-text-muted)]">
              Vector graphics maintain quality at any size and are perfect for logos and icons
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};