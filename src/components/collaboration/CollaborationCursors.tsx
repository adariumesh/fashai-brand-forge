import React, { useState, useEffect, useRef } from 'react';
import { Canvas } from 'fabric';
import { CollaborationUser } from '@/utils/collaborationService';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MousePointer2, Eye, Hand, Move, RotateCcw, Square, Circle, Type, Image } from 'lucide-react';

interface CollaborationCursorsProps {
  canvas: Canvas | null;
  users: CollaborationUser[];
  currentUserId: string;
  showCursors?: boolean;
  showPresence?: boolean;
  showUsernames?: boolean;
  cursorTimeout?: number;
}

interface CursorState {
  user: CollaborationUser;
  position: { x: number; y: number };
  lastSeen: number;
  isActive: boolean;
  tool?: string;
  selection?: string[];
}

export const CollaborationCursors: React.FC<CollaborationCursorsProps> = ({
  canvas,
  users,
  currentUserId,
  showCursors = true,
  showPresence = true,
  showUsernames = true,
  cursorTimeout = 5000
}) => {
  const [cursors, setCursors] = useState<Map<string, CursorState>>(new Map());
  const [canvasContainer, setCanvasContainer] = useState<HTMLElement | null>(null);
  const [canvasOffset, setCanvasOffset] = useState({ x: 0, y: 0 });
  const cursorRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    if (canvas) {
      const container = canvas.getElement().parentElement;
      setCanvasContainer(container);
      updateCanvasOffset();
    }
  }, [canvas]);

  useEffect(() => {
    updateCanvasOffset();
    const handleResize = () => updateCanvasOffset();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [canvasContainer]);

  useEffect(() => {
    // Update cursors when users change
    const newCursors = new Map<string, CursorState>();
    
    users.forEach(user => {
      if (user.id !== currentUserId && user.cursor) {
        newCursors.set(user.id, {
          user,
          position: user.cursor,
          lastSeen: Date.now(),
          isActive: true,
          selection: user.selection
        });
      }
    });

    setCursors(newCursors);
  }, [users, currentUserId]);

  useEffect(() => {
    // Remove inactive cursors
    const interval = setInterval(() => {
      setCursors(prevCursors => {
        const newCursors = new Map(prevCursors);
        const now = Date.now();
        
        newCursors.forEach((cursor, userId) => {
          if (now - cursor.lastSeen > cursorTimeout) {
            newCursors.delete(userId);
          }
        });
        
        return newCursors;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [cursorTimeout]);

  const updateCanvasOffset = () => {
    if (!canvasContainer) return;
    
    const rect = canvasContainer.getBoundingClientRect();
    setCanvasOffset({
      x: rect.left,
      y: rect.top
    });
  };

  const getCursorIcon = (tool?: string) => {
    switch (tool) {
      case 'select':
        return <MousePointer2 className="w-4 h-4" />;
      case 'move':
        return <Move className="w-4 h-4" />;
      case 'rotate':
        return <RotateCcw className="w-4 h-4" />;
      case 'text':
        return <Type className="w-4 h-4" />;
      case 'rectangle':
        return <Square className="w-4 h-4" />;
      case 'circle':
        return <Circle className="w-4 h-4" />;
      case 'image':
        return <Image className="w-4 h-4" />;
      case 'hand':
        return <Hand className="w-4 h-4" />;
      default:
        return <MousePointer2 className="w-4 h-4" />;
    }
  };

  const getUserInitials = (name: string) => {
    return name.split(' ').map(word => word.charAt(0)).join('').toUpperCase().slice(0, 2);
  };

  const getCanvasPosition = (cursor: CursorState) => {
    if (!canvas) return { x: 0, y: 0 };
    
    const zoom = canvas.getZoom();
    const vpt = canvas.viewportTransform;
    
    if (!vpt) return { x: 0, y: 0 };
    
    return {
      x: cursor.position.x * zoom + vpt[4],
      y: cursor.position.y * zoom + vpt[5]
    };
  };

  const getSelectionBounds = (cursor: CursorState) => {
    if (!canvas || !cursor.selection?.length) return null;
    
    const objects = canvas.getObjects().filter(obj => 
      cursor.selection?.includes((obj as FabricObject).id || '')
    );
    
    if (objects.length === 0) return null;
    
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    
    objects.forEach(obj => {
      const bounds = obj.getBoundingRect();
      minX = Math.min(minX, bounds.left);
      minY = Math.min(minY, bounds.top);
      maxX = Math.max(maxX, bounds.left + bounds.width);
      maxY = Math.max(maxY, bounds.top + bounds.height);
    });
    
    const zoom = canvas.getZoom();
    const vpt = canvas.viewportTransform;
    
    if (!vpt) return null;
    
    return {
      x: minX * zoom + vpt[4],
      y: minY * zoom + vpt[5],
      width: (maxX - minX) * zoom,
      height: (maxY - minY) * zoom
    };
  };

  if (!showCursors && !showPresence) return null;

  return (
    <div className="collaboration-cursors">
      {/* User Cursors */}
      {showCursors && Array.from(cursors.entries()).map(([userId, cursor]) => {
        const canvasPos = getCanvasPosition(cursor);
        const selectionBounds = getSelectionBounds(cursor);
        
        return (
          <div key={userId}>
            {/* Selection Highlight */}
            {selectionBounds && (
              <div
                className="absolute pointer-events-none z-10"
                style={{
                  left: canvasOffset.x + selectionBounds.x,
                  top: canvasOffset.y + selectionBounds.y,
                  width: selectionBounds.width,
                  height: selectionBounds.height,
                  border: `2px solid ${cursor.user.color}`,
                  borderRadius: '4px',
                  backgroundColor: `${cursor.user.color}15`,
                  animation: 'pulse 2s infinite'
                }}
              />
            )}
            
            {/* User Cursor */}
            <div
              ref={(el) => {
                if (el) cursorRefs.current.set(userId, el);
              }}
              className="absolute pointer-events-none z-20 transition-all duration-100"
              style={{
                left: canvasOffset.x + canvasPos.x,
                top: canvasOffset.y + canvasPos.y,
                transform: 'translate(-2px, -2px)'
              }}
            >
              {/* Cursor Pointer */}
              <div
                className="relative flex items-center"
                style={{ color: cursor.user.color }}
              >
                <div className="relative">
                  {getCursorIcon(cursor.tool)}
                  <div
                    className="absolute -top-1 -right-1 w-3 h-3 rounded-full border border-white shadow-sm"
                    style={{ backgroundColor: cursor.user.color }}
                  />
                </div>
                
                {/* Username Label */}
                {showUsernames && (
                  <div
                    className="ml-2 px-2 py-1 text-xs text-white rounded shadow-lg max-w-32 truncate"
                    style={{ backgroundColor: cursor.user.color }}
                  >
                    {cursor.user.name}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
      
      {/* User Presence Indicators */}
      {showPresence && (
        <div className="absolute top-4 right-4 z-30">
          <div className="flex items-center gap-2 bg-white rounded-full px-3 py-2 shadow-lg">
            <Eye className="w-4 h-4 text-gray-500" />
            <div className="flex items-center -space-x-1">
              {users.slice(0, 5).map(user => (
                <div key={user.id} className="relative">
                  <Avatar className="w-6 h-6 border-2 border-white">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback 
                      className="text-xs"
                      style={{ backgroundColor: user.color, color: 'white' }}
                    >
                      {getUserInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div
                    className="absolute -bottom-1 -right-1 w-3 h-3 border-2 border-white rounded-full"
                    style={{ backgroundColor: user.color }}
                  />
                </div>
              ))}
              {users.length > 5 && (
                <div className="w-6 h-6 bg-gray-100 border-2 border-white rounded-full flex items-center justify-center">
                  <span className="text-xs font-medium text-gray-600">
                    +{users.length - 5}
                  </span>
                </div>
              )}
            </div>
            <Badge variant="secondary" className="text-xs">
              {users.length} viewing
            </Badge>
          </div>
        </div>
      )}
      
      {/* Activity Indicators */}
      <div className="absolute bottom-4 left-4 z-30">
        {Array.from(cursors.entries())
          .filter(([_, cursor]) => cursor.selection?.length)
          .slice(0, 3)
          .map(([userId, cursor]) => (
            <div
              key={userId}
              className="mb-2 flex items-center gap-2 bg-white rounded-full px-3 py-1 shadow-lg"
            >
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: cursor.user.color }}
              />
              <span className="text-xs font-medium">{cursor.user.name}</span>
              <span className="text-xs text-gray-500">
                editing {cursor.selection?.length} item{cursor.selection?.length === 1 ? '' : 's'}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
};

export default CollaborationCursors;