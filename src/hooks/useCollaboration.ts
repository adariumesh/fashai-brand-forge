import { useState, useEffect, useCallback } from 'react';
import { Canvas } from 'fabric';
import { CollaborationService, CollaborationUser, DesignComment, RoomEvent } from '@/utils/collaborationService';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface UseCollaborationProps {
  canvas: Canvas | null;
  designId: string;
  enabled: boolean;
  onCanvasUpdate?: (objects: any[]) => void;
}

export const useCollaboration = ({ 
  canvas, 
  designId, 
  enabled, 
  onCanvasUpdate 
}: UseCollaborationProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [collaborationService] = useState(() => new CollaborationService());
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'open' | 'closed' | 'unavailable'>('unavailable');
  const [activeUsers, setActiveUsers] = useState<CollaborationUser[]>([]);
  const [comments, setComments] = useState<DesignComment[]>([]);
  const [roomEvents, setRoomEvents] = useState<RoomEvent[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize collaboration when enabled
  useEffect(() => {
    if (enabled && user && designId && !isInitialized) {
      initializeCollaboration();
    }
    
    return () => {
      if (isInitialized) {
        collaborationService.leaveRoom();
        setIsInitialized(false);
      }
    };
  }, [enabled, user, designId, isInitialized]);

  // Monitor connection status
  useEffect(() => {
    if (!isInitialized) return;

    const statusInterval = setInterval(() => {
      const status = collaborationService.getConnectionStatus();
      setConnectionStatus(status);
      setIsConnected(status === 'open');
    }, 2000);

    return () => clearInterval(statusInterval);
  }, [isInitialized]);

  const initializeCollaboration = useCallback(async () => {
    if (!user || !designId) return;

    try {
      setConnectionStatus('connecting');
      
      const roomId = CollaborationService.generateRoomId(designId);
      
      // Set up event handlers
      collaborationService.setEventHandlers({
        onPresenceChange: (users) => {
          setActiveUsers(users);
        },
        onObjectChange: (objects) => {
          onCanvasUpdate?.(objects);
        },
        onCommentChange: (comments) => {
          setComments(comments);
        },
        onRoomEvent: (event) => {
          setRoomEvents(prev => [event, ...prev.slice(0, 49)]);
          handleRoomEvent(event);
        }
      });

      // Join the room
      const success = await collaborationService.joinRoom(roomId, {
        id: user.id,
        name: user.user_metadata?.display_name || user.email?.split('@')[0] || 'Anonymous',
        avatar: user.user_metadata?.avatar_url
      });

      if (success) {
        setIsConnected(true);
        setConnectionStatus('open');
        setIsInitialized(true);
        
        toast({
          title: "Collaboration Active",
          description: "You can now collaborate in real-time",
          duration: 3000
        });
      } else {
        setConnectionStatus('unavailable');
        toast({
          title: "Connection Failed",
          description: "Unable to connect to collaboration service",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Failed to initialize collaboration:', error);
      setConnectionStatus('unavailable');
      toast({
        title: "Connection Error",
        description: "Failed to initialize collaboration features",
        variant: "destructive"
      });
    }
  }, [user, designId, onCanvasUpdate, toast]);

  const handleRoomEvent = useCallback((event: RoomEvent) => {
    switch (event.type) {
      case 'user-joined':
        if (event.userId !== user?.id) {
          toast({
            title: "User Joined",
            description: "A collaborator joined the session",
            duration: 2000
          });
        }
        break;
      case 'user-left':
        toast({
          title: "User Left",
          description: "A collaborator left the session",
          duration: 2000
        });
        break;
      case 'comment-added':
        if (event.userId !== user?.id) {
          toast({
            title: "New Comment",
            description: "New comment added to the design",
            duration: 2000
          });
        }
        break;
    }
  }, [user?.id, toast]);

  const updateCursor = useCallback((x: number, y: number) => {
    if (isConnected) {
      collaborationService.updateCursor(x, y);
    }
  }, [isConnected]);

  const updateSelection = useCallback((objectIds: string[]) => {
    if (isConnected) {
      collaborationService.updateSelection(objectIds);
    }
  }, [isConnected]);

  const updateViewport = useCallback((bounds: { x: number; y: number; width: number; height: number }) => {
    if (isConnected) {
      collaborationService.updateViewport(bounds);
    }
  }, [isConnected]);

  const addComment = useCallback((content: string, position: { x: number; y: number }) => {
    if (!isConnected || !user) return null;

    return collaborationService.addComment({
      authorId: user.id,
      authorName: user.user_metadata?.display_name || user.email?.split('@')[0] || 'Anonymous',
      content,
      position,
      resolved: false,
      replies: []
    });
  }, [isConnected, user]);

  const replyToComment = useCallback((commentId: string, content: string) => {
    if (isConnected) {
      collaborationService.replyToComment(commentId, content);
    }
  }, [isConnected]);

  const resolveComment = useCallback((commentId: string) => {
    if (isConnected) {
      collaborationService.resolveComment(commentId);
    }
  }, [isConnected]);

  const generateShareableUrl = useCallback(() => {
    if (!designId) return '';
    const roomId = CollaborationService.generateRoomId(designId);
    return collaborationService.generateShareableUrl(roomId);
  }, [designId]);

  const getRoomAnalytics = useCallback(() => {
    return collaborationService.getRoomAnalytics();
  }, []);

  const exportRoomData = useCallback(() => {
    return collaborationService.exportRoomData();
  }, []);

  return {
    // State
    isConnected,
    connectionStatus,
    activeUsers,
    comments,
    roomEvents,
    isInitialized,
    isAvailable: collaborationService.isAvailable(),
    
    // Actions
    updateCursor,
    updateSelection,
    updateViewport,
    addComment,
    replyToComment,
    resolveComment,
    generateShareableUrl,
    getRoomAnalytics,
    exportRoomData,
    
    // Service instance (for advanced usage)
    collaborationService
  };
};