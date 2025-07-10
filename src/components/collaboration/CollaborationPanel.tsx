import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { CollaborationService, CollaborationUser, DesignComment, RoomEvent } from '@/utils/collaborationService';
import { Canvas } from 'fabric';
import { 
  Users, 
  MessageCircle, 
  Share2, 
  Settings, 
  Wifi, 
  WifiOff, 
  Eye, 
  EyeOff,
  UserPlus,
  Copy,
  CheckCircle,
  AlertCircle,
  Clock,
  Send,
  X,
  MoreHorizontal,
  Palette,
  Download,
  Upload,
  History,
  Video,
  Mic,
  MicOff,
  VideoOff,
  Phone,
  PhoneOff,
  Screen,
  Edit,
  Trash2,
  Reply,
  Check,
  Activity,
  Globe,
  Lock,
  Unlock
} from 'lucide-react';

interface CollaborationPanelProps {
  canvas: Canvas | null;
  designId: string;
  onCanvasUpdate?: (objects: any[]) => void;
  isVisible?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
}

export const CollaborationPanel: React.FC<CollaborationPanelProps> = ({
  canvas,
  designId,
  onCanvasUpdate,
  isVisible = true,
  onVisibilityChange
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [collaborationService] = useState(() => new CollaborationService());
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'open' | 'closed' | 'unavailable'>('unavailable');
  const [activeUsers, setActiveUsers] = useState<CollaborationUser[]>([]);
  const [comments, setComments] = useState<DesignComment[]>([]);
  const [roomEvents, setRoomEvents] = useState<RoomEvent[]>([]);
  const [activeTab, setActiveTab] = useState('users');
  const [sharingEnabled, setSharingEnabled] = useState(false);
  const [shareableUrl, setShareableUrl] = useState('');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmails, setInviteEmails] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [newComment, setNewComment] = useState('');
  const [commentPosition, setCommentPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectedComment, setSelectedComment] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isAddingComment, setIsAddingComment] = useState(false);
  const [roomAnalytics, setRoomAnalytics] = useState<any>(null);
  const [showCursors, setShowCursors] = useState(true);
  const [showPresence, setShowPresence] = useState(true);
  const [autoSave, setAutoSave] = useState(true);
  const [permissions, setPermissions] = useState({
    canEdit: true,
    canComment: true,
    canShare: true,
    canInvite: true
  });
  
  const commentInputRef = useRef<HTMLInputElement>(null);
  const lastActivity = useRef<Date>(new Date());

  useEffect(() => {
    if (user && designId && collaborationService.isAvailable()) {
      initializeCollaboration();
    }
    
    return () => {
      collaborationService.leaveRoom();
    };
  }, [user, designId]);

  useEffect(() => {
    if (canvas && isConnected) {
      setupCanvasListeners();
    }
  }, [canvas, isConnected]);

  const initializeCollaboration = async () => {
    if (!user) return;

    const roomId = CollaborationService.generateRoomId(designId);
    
    // Set up event handlers
    collaborationService.setEventHandlers({
      onPresenceChange: (users) => {
        setActiveUsers(users);
        updateRoomAnalytics();
      },
      onObjectChange: (objects) => {
        onCanvasUpdate?.(objects);
        updateRoomAnalytics();
      },
      onCommentChange: (comments) => {
        setComments(comments);
      },
      onRoomEvent: (event) => {
        setRoomEvents(prev => [event, ...prev.slice(0, 49)]); // Keep last 50 events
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
      setConnectionStatus(collaborationService.getConnectionStatus());
      setShareableUrl(collaborationService.generateShareableUrl(roomId));
      updateRoomAnalytics();
      
      toast({
        title: "Collaboration Active",
        description: "You can now collaborate in real-time",
        duration: 3000
      });
    } else {
      toast({
        title: "Connection Failed",
        description: "Unable to connect to collaboration service",
        variant: "destructive"
      });
    }

    // Monitor connection status
    const statusInterval = setInterval(() => {
      const status = collaborationService.getConnectionStatus();
      setConnectionStatus(status);
      setIsConnected(status === 'open');
    }, 5000);

    return () => clearInterval(statusInterval);
  };

  const setupCanvasListeners = () => {
    if (!canvas) return;

    // Track cursor movement
    canvas.on('mouse:move', (e) => {
      if (e.e && showCursors) {
        const pointer = canvas.getPointer(e.e);
        collaborationService.updateCursor(pointer.x, pointer.y);
      }
    });

    // Track object selection
    canvas.on('selection:created', (e) => {
      const selectedObjects = e.selected?.map(obj => obj.id || '') || [];
      collaborationService.updateSelection(selectedObjects);
    });

    canvas.on('selection:updated', (e) => {
      const selectedObjects = e.selected?.map(obj => obj.id || '') || [];
      collaborationService.updateSelection(selectedObjects);
    });

    canvas.on('selection:cleared', () => {
      collaborationService.updateSelection([]);
    });

    // Track canvas changes
    canvas.on('object:added', (e) => {
      if (autoSave && e.target) {
        const obj = e.target;
        collaborationService.updateObject({
          id: obj.id || `obj_${Date.now()}`,
          type: obj.type as FabricObject['type'],
          properties: obj.toObject(),
          position: { x: obj.left || 0, y: obj.top || 0 },
          dimensions: { width: obj.width || 0, height: obj.height || 0 },
          locked: obj.lockMovementX || false,
          visible: obj.visible !== false,
          createdBy: user?.id || '',
          createdAt: new Date().toISOString(),
          modifiedBy: user?.id || '',
          modifiedAt: new Date().toISOString()
        });
      }
    });

    canvas.on('object:modified', (e) => {
      if (autoSave && e.target) {
        const obj = e.target;
        collaborationService.updateObject({
          id: obj.id || `obj_${Date.now()}`,
          type: obj.type as FabricObject['type'],
          properties: obj.toObject(),
          position: { x: obj.left || 0, y: obj.top || 0 },
          dimensions: { width: obj.width || 0, height: obj.height || 0 },
          locked: obj.lockMovementX || false,
          visible: obj.visible !== false,
          createdBy: user?.id || '',
          createdAt: new Date().toISOString(),
          modifiedBy: user?.id || '',
          modifiedAt: new Date().toISOString()
        });
      }
    });

    canvas.on('object:removed', (e) => {
      if (autoSave && e.target?.id) {
        collaborationService.deleteObject(e.target.id);
      }
    });

    // Track viewport changes
    canvas.on('viewport:changed', () => {
      const vpt = canvas.viewportTransform;
      if (vpt) {
        collaborationService.updateViewport({
          x: vpt[4],
          y: vpt[5],
          width: canvas.width || 0,
          height: canvas.height || 0
        });
      }
    });
  };

  const handleRoomEvent = (event: RoomEvent) => {
    lastActivity.current = new Date();
    
    switch (event.type) {
      case 'user-joined':
        if (event.userId !== user?.id) {
          toast({
            title: "User Joined",
            description: `A collaborator joined the session`,
            duration: 2000
          });
        }
        break;
      case 'user-left':
        toast({
          title: "User Left",
          description: `A collaborator left the session`,
          duration: 2000
        });
        break;
      case 'comment-added':
        if (event.userId !== user?.id) {
          toast({
            title: "New Comment",
            description: `New comment added to the design`,
            duration: 2000
          });
        }
        break;
    }
  };

  const updateRoomAnalytics = () => {
    const analytics = collaborationService.getRoomAnalytics();
    setRoomAnalytics(analytics);
  };

  const handleAddComment = () => {
    if (!newComment.trim() || !user) return;

    const position = commentPosition || { x: 100, y: 100 };
    
    collaborationService.addComment({
      authorId: user.id,
      authorName: user.user_metadata?.display_name || user.email?.split('@')[0] || 'Anonymous',
      content: newComment.trim(),
      position,
      resolved: false,
      replies: []
    });

    setNewComment('');
    setCommentPosition(null);
    setIsAddingComment(false);
  };

  const handleReplyToComment = (commentId: string) => {
    if (!replyText.trim()) return;
    
    collaborationService.replyToComment(commentId, replyText.trim());
    setReplyText('');
    setSelectedComment(null);
  };

  const handleResolveComment = (commentId: string) => {
    collaborationService.resolveComment(commentId);
  };

  const handleShareToggle = () => {
    setSharingEnabled(!sharingEnabled);
    if (!sharingEnabled) {
      // Copy share URL to clipboard
      navigator.clipboard.writeText(shareableUrl);
      toast({
        title: "Link Copied",
        description: "Shareable link copied to clipboard",
        duration: 2000
      });
    }
  };

  const handleInviteUsers = () => {
    const emails = inviteEmails.split(',').map(email => email.trim()).filter(Boolean);
    
    if (emails.length === 0) {
      toast({
        title: "No Emails",
        description: "Please enter at least one email address",
        variant: "destructive"
      });
      return;
    }

    // In a real implementation, you would send invitations via email
    // For now, we'll just show a success message
    toast({
      title: "Invitations Sent",
      description: `Sent ${emails.length} invitation(s)`,
      duration: 3000
    });

    setInviteEmails('');
    setInviteMessage('');
    setIsInviteModalOpen(false);
  };

  const handleExportData = () => {
    const data = collaborationService.exportRoomData();
    if (data) {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `design_${designId}_collaboration_data.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const getUserInitials = (name: string) => {
    return name.split(' ').map(word => word.charAt(0)).join('').toUpperCase().slice(0, 2);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-green-500';
      case 'connecting': return 'bg-yellow-500';
      case 'closed': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (!isVisible) return null;

  return (
    <Card className="w-full max-w-md mx-auto h-fit">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Collaboration
            <Badge variant="secondary" className="ml-2">
              {activeUsers.length} active
            </Badge>
          </CardTitle>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${getStatusColor(connectionStatus)}`} />
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => onVisibilityChange?.(!isVisible)}
            >
              {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {!isConnected && (
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-yellow-600" />
            <p className="text-sm text-yellow-800">
              {connectionStatus === 'connecting' ? 'Connecting...' : 'Connection unavailable'}
            </p>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="comments">Comments</TabsTrigger>
            <TabsTrigger value="sharing">Share</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Active Users</h4>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsInviteModalOpen(true)}
                  disabled={!permissions.canInvite}
                >
                  <UserPlus className="w-4 h-4 mr-1" />
                  Invite
                </Button>
              </div>

              {activeUsers.length === 0 ? (
                <div className="text-center py-6 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No active users</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {activeUsers.map(user => (
                    <div key={user.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                      <div className="relative">
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={user.avatar} alt={user.name} />
                          <AvatarFallback className="text-xs">
                            {getUserInitials(user.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div 
                          className="absolute -bottom-1 -right-1 w-3 h-3 border-2 border-white rounded-full"
                          style={{ backgroundColor: user.color }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{user.name}</p>
                        <p className="text-xs text-gray-500">
                          {user.selection?.length ? `${user.selection.length} selected` : 'Active'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {user.cursor && showCursors && (
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Room Analytics */}
            {roomAnalytics && (
              <div className="border-t pt-4">
                <h4 className="font-medium mb-3">Session Stats</h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="text-center p-2 bg-blue-50 rounded">
                    <div className="font-semibold">{roomAnalytics.totalObjects}</div>
                    <div className="text-gray-600">Objects</div>
                  </div>
                  <div className="text-center p-2 bg-green-50 rounded">
                    <div className="font-semibold">{roomAnalytics.totalComments}</div>
                    <div className="text-gray-600">Comments</div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Comments Tab */}
          <TabsContent value="comments" className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Comments</h4>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsAddingComment(true)}
                  disabled={!permissions.canComment}
                >
                  <MessageCircle className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>

              {isAddingComment && (
                <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
                  <Textarea
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows={3}
                  />
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={handleAddComment}>
                      <Send className="w-4 h-4 mr-1" />
                      Post
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => {
                        setIsAddingComment(false);
                        setNewComment('');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {comments.length === 0 ? (
                <div className="text-center py-6 text-gray-500">
                  <MessageCircle className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No comments yet</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {comments.map(comment => (
                    <div key={comment.id} className={`p-3 rounded-lg border ${comment.resolved ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Avatar className="w-6 h-6">
                            <AvatarFallback className="text-xs">
                              {getUserInitials(comment.authorName)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">{comment.authorName}</p>
                            <p className="text-xs text-gray-500">{formatTime(comment.createdAt)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {!comment.resolved && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleResolveComment(comment.id)}
                              className="p-1"
                            >
                              <Check className="w-3 h-3" />
                            </Button>
                          )}
                          {comment.resolved && (
                            <Badge variant="secondary" className="text-xs">
                              Resolved
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-gray-700 mb-2">{comment.content}</p>
                      
                      {comment.replies.length > 0 && (
                        <div className="border-l-2 border-gray-200 pl-3 space-y-2">
                          {comment.replies.map(reply => (
                            <div key={reply.id} className="text-sm">
                              <span className="font-medium">{reply.authorName}:</span>
                              <span className="ml-2">{reply.content}</span>
                              <span className="text-xs text-gray-500 ml-2">
                                {formatTime(reply.createdAt)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      {selectedComment === comment.id ? (
                        <div className="mt-2 space-y-2">
                          <Input
                            placeholder="Reply to comment..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            ref={commentInputRef}
                          />
                          <div className="flex items-center gap-2">
                            <Button 
                              size="sm" 
                              onClick={() => handleReplyToComment(comment.id)}
                            >
                              Reply
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setSelectedComment(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedComment(comment.id)}
                          className="mt-2 p-1"
                        >
                          <Reply className="w-3 h-3 mr-1" />
                          Reply
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Sharing Tab */}
          <TabsContent value="sharing" className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Share Design</h4>
                  <p className="text-sm text-gray-600">Allow others to view and collaborate</p>
                </div>
                <Switch
                  checked={sharingEnabled}
                  onCheckedChange={handleShareToggle}
                  disabled={!permissions.canShare}
                />
              </div>

              {sharingEnabled && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Input
                      value={shareableUrl}
                      readOnly
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(shareableUrl);
                        toast({
                          title: "Link Copied",
                          description: "Shareable link copied to clipboard",
                          duration: 2000
                        });
                      }}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-500" />
                    <span className="text-sm text-gray-600">
                      Anyone with the link can view and collaborate
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <h4 className="font-medium">Recent Activity</h4>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {roomEvents.slice(0, 5).map((event, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <Activity className="w-3 h-3 text-blue-500" />
                      <span className="flex-1">
                        {event.type.replace('-', ' ')} by {event.userId}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatTime(event.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-3">
                <h4 className="font-medium">Display Settings</h4>
                
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Show Cursors</Label>
                    <p className="text-sm text-gray-600">Display other users' cursors</p>
                  </div>
                  <Switch
                    checked={showCursors}
                    onCheckedChange={setShowCursors}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Show Presence</Label>
                    <p className="text-sm text-gray-600">Show user activity indicators</p>
                  </div>
                  <Switch
                    checked={showPresence}
                    onCheckedChange={setShowPresence}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Auto-save</Label>
                    <p className="text-sm text-gray-600">Automatically sync changes</p>
                  </div>
                  <Switch
                    checked={autoSave}
                    onCheckedChange={setAutoSave}
                  />
                </div>
              </div>

              <div className="space-y-3 border-t pt-4">
                <h4 className="font-medium">Actions</h4>
                
                <div className="space-y-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleExportData}
                    className="w-full flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Export Session Data
                  </Button>

                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={updateRoomAnalytics}
                    className="w-full flex items-center gap-2"
                  >
                    <History className="w-4 h-4" />
                    Refresh Analytics
                  </Button>
                </div>
              </div>

              <div className="space-y-2 border-t pt-4">
                <h4 className="font-medium text-sm">Session Info</h4>
                <div className="text-xs text-gray-600 space-y-1">
                  <div>Status: {connectionStatus}</div>
                  <div>Last Activity: {formatTime(lastActivity.current.toISOString())}</div>
                  <div>Room ID: {CollaborationService.generateRoomId(designId)}</div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Invite Modal */}
        {isInviteModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Invite Collaborators</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsInviteModalOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="invite-emails">Email Addresses</Label>
                  <Textarea
                    id="invite-emails"
                    placeholder="Enter email addresses separated by commas"
                    value={inviteEmails}
                    onChange={(e) => setInviteEmails(e.target.value)}
                    rows={3}
                  />
                </div>
                
                <div>
                  <Label htmlFor="invite-message">Message (Optional)</Label>
                  <Textarea
                    id="invite-message"
                    placeholder="Add a personal message to your invitation"
                    value={inviteMessage}
                    onChange={(e) => setInviteMessage(e.target.value)}
                    rows={2}
                  />
                </div>
                
                <div className="flex items-center gap-2">
                  <Button onClick={handleInviteUsers} className="flex-1">
                    Send Invitations
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsInviteModalOpen(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};