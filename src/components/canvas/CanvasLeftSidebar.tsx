import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Object as FabricObject } from 'fabric';
import { 
  Upload, 
  Type, 
  Square, 
  Circle, 
  Triangle, 
  PenTool, 
  Move, 
  Layers, 
  Grid, 
  Palette,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface CanvasLeftSidebarProps {
  onToolSelect: (tool: string) => void;
  activeTool: string;
  selectedObject: FabricObject | null;
  onUploadImage: () => void;
  onAddText: () => void;
  onAddShape: (shape: string) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const CanvasLeftSidebar: React.FC<CanvasLeftSidebarProps> = ({
  onToolSelect,
  activeTool,
  selectedObject,
  onUploadImage,
  onAddText,
  onAddShape,
  collapsed = false,
  onToggleCollapse
}) => {
  const [expandedSection, setExpandedSection] = useState<string | null>('assets');

  const toolSections = [
    {
      id: 'assets',
      title: 'Assets',
      icon: Upload,
      tools: [
        { id: 'upload', name: 'Upload Image', icon: Upload, action: onUploadImage },
        { id: 'photos', name: 'Stock Photos', icon: Palette, action: () => onToolSelect('photos') },
        { id: 'graphics', name: 'Graphics', icon: Square, action: () => onToolSelect('graphics') }
      ]
    },
    {
      id: 'shapes',
      title: 'Shapes',
      icon: Square,
      tools: [
        { id: 'rectangle', name: 'Rectangle', icon: Square, action: () => onAddShape('rectangle') },
        { id: 'circle', name: 'Circle', icon: Circle, action: () => onAddShape('circle') },
        { id: 'triangle', name: 'Triangle', icon: Triangle, action: () => onAddShape('triangle') },
        { id: 'pen', name: 'Pen Tool', icon: PenTool, action: () => onToolSelect('pen') }
      ]
    },
    {
      id: 'text',
      title: 'Text',
      icon: Type,
      tools: [
        { id: 'text', name: 'Add Text', icon: Type, action: onAddText },
        { id: 'heading', name: 'Heading', icon: Type, action: () => onToolSelect('heading') },
        { id: 'body', name: 'Body Text', icon: Type, action: () => onToolSelect('body') }
      ]
    },
    {
      id: 'edit',
      title: 'Edit',
      icon: Move,
      tools: [
        { id: 'select', name: 'Select', icon: Move, action: () => onToolSelect('select') },
        { id: 'transform', name: 'Transform', icon: Move, action: () => onToolSelect('transform') },
        { id: 'align', name: 'Align', icon: Grid, action: () => onToolSelect('align') }
      ]
    },
    {
      id: 'layout',
      title: 'Layout',
      icon: Grid,
      tools: [
        { id: 'grid', name: 'Grid', icon: Grid, action: () => onToolSelect('grid') },
        { id: 'rulers', name: 'Rulers', icon: Grid, action: () => onToolSelect('rulers') },
        { id: 'guides', name: 'Guides', icon: Grid, action: () => onToolSelect('guides') }
      ]
    },
    {
      id: 'layers',
      title: 'Layers',
      icon: Layers,
      tools: [
        { id: 'layers', name: 'Layer Panel', icon: Layers, action: () => onToolSelect('layers') }
      ]
    }
  ];

  const handleSectionToggle = (sectionId: string) => {
    setExpandedSection(expandedSection === sectionId ? null : sectionId);
  };

  return (
    <div className={`flex h-full ${collapsed ? 'w-12' : 'w-64'} transition-all duration-300 ease-in-out`}>
      {/* Main Tool Categories */}
      <div className="w-12 bg-[var(--color-surface)] border-r border-[var(--color-accent-200)] flex flex-col touch-manipulation">
        {/* Collapse Toggle */}
        <div className="p-2 border-b border-[var(--color-accent-200)]">
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleCollapse}
            className="w-8 h-8 p-0 hover:bg-[var(--color-accent-100)] touch-manipulation min-h-[44px] min-w-[44px]"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        {/* Tool Category Icons */}
        <div className="flex flex-col space-y-1 p-2">
          {toolSections.map((section) => {
            const Icon = section.icon;
            const isActive = expandedSection === section.id;
            return (
              <Button
                key={section.id}
                variant={isActive ? "default" : "ghost"}
                size="sm"
                className={`w-8 h-8 p-0 touch-manipulation min-h-[44px] min-w-[44px] ${isActive ? 'bg-[var(--color-accent-500)] text-white' : 'hover:bg-[var(--color-accent-100)]'}`}
                onClick={() => handleSectionToggle(section.id)}
                title={section.title}
              >
                <Icon className="h-4 w-4" />
              </Button>
            );
          })}
        </div>
      </div>

      {/* Expanded Tool Panel */}
      {!collapsed && (
        <div className="flex-1 bg-[var(--color-background)] border-r border-[var(--color-accent-200)]">
          <div className="h-full overflow-y-auto">
            {expandedSection && (
              <div className="p-4">
                <h3 className="text-sm font-medium text-[var(--color-text-primary)] mb-3">
                  {toolSections.find(s => s.id === expandedSection)?.title}
                </h3>
                
                <div className="space-y-2">
                  {toolSections
                    .find(s => s.id === expandedSection)
                    ?.tools.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <Button
                          key={tool.id}
                          variant="ghost"
                          className="w-full justify-start h-8 px-3 text-sm hover:bg-[var(--color-accent-100)] touch-manipulation min-h-[44px]"
                          onClick={tool.action}
                        >
                          <Icon className="h-4 w-4 mr-2" />
                          {tool.name}
                        </Button>
                      );
                    })}
                </div>

                {/* Tool-specific details */}
                {selectedObject && expandedSection === 'edit' && (
                  <div className="mt-4 pt-4 border-t border-[var(--color-accent-200)]">
                    <div className="text-xs text-[var(--color-text-muted)] mb-2">
                      Selected: {selectedObject.type || 'Object'}
                    </div>
                    <div className="space-y-2">
                      <div className="text-xs">
                        <div className="text-[var(--color-text-muted)]">Position</div>
                        <div className="text-[var(--color-text-primary)]">
                          X: {Math.round(selectedObject.left || 0)} Y: {Math.round(selectedObject.top || 0)}
                        </div>
                      </div>
                      <div className="text-xs">
                        <div className="text-[var(--color-text-muted)]">Size</div>
                        <div className="text-[var(--color-text-primary)]">
                          W: {Math.round(selectedObject.width || 0)} H: {Math.round(selectedObject.height || 0)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};