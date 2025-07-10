import { createClient, LiveObject, LiveMap, LiveList } from '@liveblocks/client';
import type { Json } from '@liveblocks/client';

export interface CollaborationUser {
  id: string;
  name: string;
  avatar?: string;
  color: string;
  cursor?: {
    x: number;
    y: number;
  };
  selection?: string[]; // Array of object IDs
}

export interface CanvasObject {
  id: string;
  type: 'text' | 'image' | 'shape' | 'group';
  properties: Record<string, Json>;
  position: { x: number; y: number };
  dimensions: { width: number; height: number };
  locked: boolean;
  visible: boolean;
  createdBy: string;
  createdAt: string;
  modifiedBy: string;
  modifiedAt: string;
}

export interface DesignComment {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  position: { x: number; y: number };
  resolved: boolean;
  createdAt: string;
  replies: Array<{
    id: string;
    authorId: string;
    authorName: string;
    content: string;
    createdAt: string;
  }>;
}

export interface CanvasState {
  objects: LiveMap<string, CanvasObject>;
  comments: LiveMap<string, DesignComment>;
  canvasProperties: LiveObject<{
    width: number;
    height: number;
    backgroundColor: string;
    zoom: number;
    panX: number;
    panY: number;
  }>;
  designMetadata: LiveObject<{
    name: string;
    description: string;
    createdBy: string;
    createdAt: string;
    lastModified: string;
    version: number;
  }>;
}

export interface LiveblocksPresence {
  user: CollaborationUser;
  cursor: { x: number; y: number } | null;
  selection: string[] | null;
  isTyping: boolean;
  viewportBounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
}

export interface RoomEvent {
  type: 'object-created' | 'object-updated' | 'object-deleted' | 'comment-added' | 'user-joined' | 'user-left';
  userId: string;
  objectId?: string;
  timestamp: string;
  data?: any;
}

export class CollaborationService {
  private client: CollaborationService;
  private room: any = null;
  private publicApiKey: string;
  private currentUser: CollaborationUser | null = null;
  private onPresenceChange?: (users: CollaborationUser[]) => void;
  private onObjectChange?: (objects: CanvasObject[]) => void;
  private onCommentChange?: (comments: DesignComment[]) => void;
  private onRoomEvent?: (event: RoomEvent) => void;

  constructor() {
    this.publicApiKey = process.env.VITE_LIVEBLOCKS_PUBLIC_KEY || '';
    
    if (!this.publicApiKey) {
      console.warn('Liveblocks public key not configured. Collaboration features will be disabled.');
      return;
    }

    this.client = createClient({
      publicApiKey: this.publicApiKey,
      throttle: 16, // 60fps
    });
  }

  /**
   * Initialize collaboration for a design room
   */
  async joinRoom(roomId: string, user: Omit<CollaborationUser, 'color'>): Promise<boolean> {
    if (!this.client) {
      console.warn('Liveblocks client not initialized');
      return false;
    }

    try {
      // Assign a random color to the user
      const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
        '#DDA0DD', '#F0E68C', '#FFB6C1', '#87CEEB', '#DEB887'
      ];
      
      this.currentUser = {
        ...user,
        color: colors[Math.floor(Math.random() * colors.length)]
      };

      // Enter the room
      this.room = this.client.enterRoom(roomId, {
        initialPresence: {
          user: this.currentUser,
          cursor: null,
          selection: null,
          isTyping: false,
          viewportBounds: null
        },
        initialStorage: {
          objects: new LiveMap(),
          comments: new LiveMap(),
          canvasProperties: new LiveObject({
            width: 800,
            height: 600,
            backgroundColor: '#ffffff',
            zoom: 1,
            panX: 0,
            panY: 0
          }),
          designMetadata: new LiveObject({
            name: 'Untitled Design',
            description: '',
            createdBy: user.id,
            createdAt: new Date().toISOString(),
            lastModified: new Date().toISOString(),
            version: 1
          })
        }
      });

      // Set up event listeners
      this.setupEventListeners();

      return true;
    } catch (error) {
      console.error('Failed to join collaboration room:', error);
      return false;
    }
  }

  /**
   * Leave the current room
   */
  leaveRoom(): void {
    if (this.room) {
      this.room.leave();
      this.room = null;
      this.currentUser = null;
    }
  }

  /**
   * Update user cursor position
   */
  updateCursor(x: number, y: number): void {
    if (!this.room) return;

    this.room.updatePresence({
      cursor: { x, y }
    });
  }

  /**
   * Update user selection
   */
  updateSelection(objectIds: string[]): void {
    if (!this.room) return;

    this.room.updatePresence({
      selection: objectIds
    });
  }

  /**
   * Update user viewport bounds
   */
  updateViewport(bounds: { x: number; y: number; width: number; height: number }): void {
    if (!this.room) return;

    this.room.updatePresence({
      viewportBounds: bounds
    });
  }

  /**
   * Add or update canvas object
   */
  updateObject(object: CanvasObject): void {
    if (!this.room || !this.currentUser) return;

    const storage = this.room.getStorage();
    const objects = storage.get('objects');
    
    const updatedObject = {
      ...object,
      modifiedBy: this.currentUser.id,
      modifiedAt: new Date().toISOString()
    };

    objects.set(object.id, updatedObject);

    // Emit room event
    this.emitRoomEvent({
      type: object.id in objects ? 'object-updated' : 'object-created',
      userId: this.currentUser.id,
      objectId: object.id,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Delete canvas object
   */
  deleteObject(objectId: string): void {
    if (!this.room || !this.currentUser) return;

    const storage = this.room.getStorage();
    const objects = storage.get('objects');
    
    objects.delete(objectId);

    // Emit room event
    this.emitRoomEvent({
      type: 'object-deleted',
      userId: this.currentUser.id,
      objectId: objectId,
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Add comment to design
   */
  addComment(comment: Omit<DesignComment, 'id' | 'createdAt'>): string {
    if (!this.room || !this.currentUser) return '';

    const storage = this.room.getStorage();
    const comments = storage.get('comments');
    
    const commentId = `comment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newComment: DesignComment = {
      ...comment,
      id: commentId,
      createdAt: new Date().toISOString()
    };

    comments.set(commentId, newComment);

    // Emit room event
    this.emitRoomEvent({
      type: 'comment-added',
      userId: this.currentUser.id,
      objectId: commentId,
      timestamp: new Date().toISOString(),
      data: { content: comment.content, position: comment.position }
    });

    return commentId;
  }

  /**
   * Reply to comment
   */
  replyToComment(commentId: string, content: string): void {
    if (!this.room || !this.currentUser) return;

    const storage = this.room.getStorage();
    const comments = storage.get('comments');
    const comment = comments.get(commentId);
    
    if (!comment) return;

    const reply = {
      id: `reply_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      authorId: this.currentUser.id,
      authorName: this.currentUser.name,
      content: content,
      createdAt: new Date().toISOString()
    };

    const updatedComment = {
      ...comment,
      replies: [...comment.replies, reply]
    };

    comments.set(commentId, updatedComment);
  }

  /**
   * Resolve comment
   */
  resolveComment(commentId: string): void {
    if (!this.room) return;

    const storage = this.room.getStorage();
    const comments = storage.get('comments');
    const comment = comments.get(commentId);
    
    if (!comment) return;

    comments.set(commentId, { ...comment, resolved: true });
  }

  /**
   * Update canvas properties
   */
  updateCanvasProperties(properties: Partial<CanvasState['canvasProperties']['data']>): void {
    if (!this.room) return;

    const storage = this.room.getStorage();
    const canvasProps = storage.get('canvasProperties');
    
    Object.entries(properties).forEach(([key, value]) => {
      canvasProps.set(key as any, value);
    });
  }

  /**
   * Update design metadata
   */
  updateDesignMetadata(metadata: Partial<CanvasState['designMetadata']['data']>): void {
    if (!this.room) return;

    const storage = this.room.getStorage();
    const designMeta = storage.get('designMetadata');
    
    Object.entries(metadata).forEach(([key, value]) => {
      designMeta.set(key as any, value);
    });

    // Update version and last modified
    designMeta.set('lastModified', new Date().toISOString());
    designMeta.set('version', (designMeta.get('version') || 0) + 1);
  }

  /**
   * Get current room state
   */
  getRoomState(): {
    objects: CanvasObject[];
    comments: DesignComment[];
    canvasProperties: any;
    designMetadata: any;
    users: CollaborationUser[];
  } | null {
    if (!this.room) return null;

    const storage = this.room.getStorage();
    const presence = this.room.getPresence();
    
    return {
      objects: Array.from(storage.get('objects').entries()).map(([_, obj]) => obj),
      comments: Array.from(storage.get('comments').entries()).map(([_, comment]) => comment),
      canvasProperties: storage.get('canvasProperties').toObject(),
      designMetadata: storage.get('designMetadata').toObject(),
      users: Object.values(presence).map((p: any) => p.user)
    };
  }

  /**
   * Get room connection status
   */
  getConnectionStatus(): 'connecting' | 'open' | 'closed' | 'unavailable' {
    if (!this.room) return 'unavailable';
    return this.room.getStatus();
  }

  /**
   * Check if collaboration is available
   */
  isAvailable(): boolean {
    return !!this.client;
  }

  /**
   * Set event handlers
   */
  setEventHandlers(handlers: {
    onPresenceChange?: (users: CollaborationUser[]) => void;
    onObjectChange?: (objects: CanvasObject[]) => void;
    onCommentChange?: (comments: DesignComment[]) => void;
    onRoomEvent?: (event: RoomEvent) => void;
  }): void {
    this.onPresenceChange = handlers.onPresenceChange;
    this.onObjectChange = handlers.onObjectChange;
    this.onCommentChange = handlers.onCommentChange;
    this.onRoomEvent = handlers.onRoomEvent;
  }

  /**
   * Generate room ID for design
   */
  static generateRoomId(designId: string): string {
    return `design_${designId}`;
  }

  /**
   * Generate shareable room URL
   */
  generateShareableUrl(roomId: string): string {
    const baseUrl = window.location.origin;
    return `${baseUrl}/design/collaborate/${roomId}`;
  }

  /**
   * Export room data for backup
   */
  exportRoomData(): any {
    if (!this.room) return null;

    const storage = this.room.getStorage();
    return {
      objects: storage.get('objects').toObject(),
      comments: storage.get('comments').toObject(),
      canvasProperties: storage.get('canvasProperties').toObject(),
      designMetadata: storage.get('designMetadata').toObject(),
      exportedAt: new Date().toISOString()
    };
  }

  /**
   * Get room analytics
   */
  getRoomAnalytics(): {
    totalObjects: number;
    totalComments: number;
    activeUsers: number;
    sessionDuration: number;
    collaborationEvents: number;
  } | null {
    if (!this.room) return null;

    const storage = this.room.getStorage();
    const presence = this.room.getPresence();
    
    return {
      totalObjects: storage.get('objects').size,
      totalComments: storage.get('comments').size,
      activeUsers: Object.keys(presence).length,
      sessionDuration: Date.now() - (this.room.sessionStartTime || Date.now()),
      collaborationEvents: this.room.eventCount || 0
    };
  }

  // Private methods
  private setupEventListeners(): void {
    if (!this.room) return;

    // Listen for presence changes (users joining/leaving, cursor movements)
    this.room.subscribe('presence', (presence: any) => {
      const users: CollaborationUser[] = Object.values(presence).map((p: any) => ({
        ...p.user,
        cursor: p.cursor,
        selection: p.selection
      }));
      this.onPresenceChange?.(users);
    });

    // Listen for storage changes (objects, comments)
    this.room.subscribe('storage', (storage: any) => {
      const objects = Array.from(storage.objects.entries()).map(([_, obj]: any) => obj);
      const comments = Array.from(storage.comments.entries()).map(([_, comment]: any) => comment);
      
      this.onObjectChange?.(objects);
      this.onCommentChange?.(comments);
    });

    // Listen for connection status changes
    this.room.subscribe('status', (status: string) => {
      if (status === 'connected' && this.currentUser) {
        this.emitRoomEvent({
          type: 'user-joined',
          userId: this.currentUser.id,
          timestamp: new Date().toISOString()
        });
      }
    });
  }

  private emitRoomEvent(event: RoomEvent): void {
    this.onRoomEvent?.(event);
  }
}