import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { CollaborationUser } from '@/utils/collaborationService';
import { 
  Shield, 
  Users, 
  Lock, 
  Unlock, 
  Eye, 
  Edit, 
  MessageCircle, 
  Share2, 
  UserPlus, 
  UserMinus, 
  Crown, 
  Settings,
  AlertTriangle,
  CheckCircle,
  X,
  MoreHorizontal
} from 'lucide-react';

interface UserPermission {
  userId: string;
  userName: string;
  userAvatar?: string;
  role: 'owner' | 'editor' | 'viewer' | 'commenter';
  canEdit: boolean;
  canComment: boolean;
  canShare: boolean;
  canInvite: boolean;
  canDelete: boolean;
  canChangePermissions: boolean;
  joinedAt: string;
  lastActive: string;
  isActive: boolean;
}

interface CollaborationPermissionsProps {
  designId: string;
  activeUsers: CollaborationUser[];
  currentUserId: string;
  isOwner: boolean;
  onPermissionChange?: (userId: string, permissions: Partial<UserPermission>) => void;
  onUserRemove?: (userId: string) => void;
  onRoleChange?: (userId: string, role: UserPermission['role']) => void;
}

export const CollaborationPermissions: React.FC<CollaborationPermissionsProps> = ({
  designId,
  activeUsers,
  currentUserId,
  isOwner,
  onPermissionChange,
  onUserRemove,
  onRoleChange
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [permissions, setPermissions] = useState<UserPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalSettings, setGlobalSettings] = useState({
    publicAccess: false,
    allowComments: true,
    allowSharing: true,
    requireApproval: false,
    maxUsers: 10,
    sessionTimeout: 30 // minutes
  });
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [bulkAction, setBulkAction] = useState<'none' | 'change-role' | 'remove'>('none');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [newRole, setNewRole] = useState<UserPermission['role']>('viewer');

  useEffect(() => {
    if (designId) {
      loadPermissions();
      loadGlobalSettings();
    }
  }, [designId]);

  const loadPermissions = async () => {
    try {
      setLoading(true);
      
      // In a real implementation, this would fetch from your database
      // For now, we'll simulate with active users
      const mockPermissions: UserPermission[] = activeUsers.map(user => ({
        userId: user.id,
        userName: user.name,
        userAvatar: user.avatar,
        role: user.id === currentUserId ? 'owner' : 'editor',
        canEdit: user.id === currentUserId,
        canComment: true,
        canShare: user.id === currentUserId,
        canInvite: user.id === currentUserId,
        canDelete: user.id === currentUserId,
        canChangePermissions: user.id === currentUserId,
        joinedAt: new Date().toISOString(),
        lastActive: new Date().toISOString(),
        isActive: true
      }));

      setPermissions(mockPermissions);
    } catch (error) {
      console.error('Error loading permissions:', error);
      toast({
        title: "Error",
        description: "Failed to load collaboration permissions",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadGlobalSettings = async () => {
    try {
      // In a real implementation, this would fetch from your database
      const { data, error } = await supabase
        .from('collaboration_settings')
        .select('*')
        .eq('design_id', designId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        setGlobalSettings(data.settings);
      }
    } catch (error) {
      console.error('Error loading global settings:', error);
    }
  };

  const updatePermission = async (userId: string, updates: Partial<UserPermission>) => {
    try {
      const updatedPermissions = permissions.map(p => 
        p.userId === userId ? { ...p, ...updates } : p
      );
      
      setPermissions(updatedPermissions);
      onPermissionChange?.(userId, updates);
      
      // In a real implementation, save to database
      toast({
        title: "Permissions Updated",
        description: "User permissions have been updated successfully",
        duration: 2000
      });
    } catch (error) {
      console.error('Error updating permissions:', error);
      toast({
        title: "Error",
        description: "Failed to update permissions",
        variant: "destructive"
      });
    }
  };

  const updateRole = async (userId: string, newRole: UserPermission['role']) => {
    const rolePermissions = getRolePermissions(newRole);
    await updatePermission(userId, { role: newRole, ...rolePermissions });
    onRoleChange?.(userId, newRole);
  };

  const removeUser = async (userId: string) => {
    try {
      const updatedPermissions = permissions.filter(p => p.userId !== userId);
      setPermissions(updatedPermissions);
      onUserRemove?.(userId);
      
      toast({
        title: "User Removed",
        description: "User has been removed from the collaboration",
        duration: 2000
      });
    } catch (error) {
      console.error('Error removing user:', error);
      toast({
        title: "Error",
        description: "Failed to remove user",
        variant: "destructive"
      });
    }
  };

  const updateGlobalSettings = async (updates: Partial<typeof globalSettings>) => {
    try {
      const newSettings = { ...globalSettings, ...updates };
      setGlobalSettings(newSettings);
      
      // In a real implementation, save to database
      await supabase
        .from('collaboration_settings')
        .upsert({
          design_id: designId,
          settings: newSettings
        });
      
      toast({
        title: "Settings Updated",
        description: "Collaboration settings have been updated",
        duration: 2000
      });
    } catch (error) {
      console.error('Error updating global settings:', error);
      toast({
        title: "Error",
        description: "Failed to update settings",
        variant: "destructive"
      });
    }
  };

  const getRolePermissions = (role: UserPermission['role']) => {
    switch (role) {
      case 'owner':
        return {
          canEdit: true,
          canComment: true,
          canShare: true,
          canInvite: true,
          canDelete: true,
          canChangePermissions: true
        };
      case 'editor':
        return {
          canEdit: true,
          canComment: true,
          canShare: false,
          canInvite: false,
          canDelete: false,
          canChangePermissions: false
        };
      case 'commenter':
        return {
          canEdit: false,
          canComment: true,
          canShare: false,
          canInvite: false,
          canDelete: false,
          canChangePermissions: false
        };
      case 'viewer':
        return {
          canEdit: false,
          canComment: false,
          canShare: false,
          canInvite: false,
          canDelete: false,
          canChangePermissions: false
        };
      default:
        return {
          canEdit: false,
          canComment: false,
          canShare: false,
          canInvite: false,
          canDelete: false,
          canChangePermissions: false
        };
    }
  };

  const getRoleIcon = (role: UserPermission['role']) => {
    switch (role) {
      case 'owner':
        return <Crown className="w-4 h-4 text-yellow-500" />;
      case 'editor':
        return <Edit className="w-4 h-4 text-blue-500" />;
      case 'commenter':
        return <MessageCircle className="w-4 h-4 text-green-500" />;
      case 'viewer':
        return <Eye className="w-4 h-4 text-gray-500" />;
      default:
        return <Users className="w-4 h-4 text-gray-500" />;
    }
  };

  const getRoleColor = (role: UserPermission['role']) => {
    switch (role) {
      case 'owner':
        return 'bg-yellow-100 text-yellow-800';
      case 'editor':
        return 'bg-blue-100 text-blue-800';
      case 'commenter':
        return 'bg-green-100 text-green-800';
      case 'viewer':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleBulkAction = async () => {
    if (bulkAction === 'change-role') {
      for (const userId of selectedUsers) {
        await updateRole(userId, newRole);
      }
    } else if (bulkAction === 'remove') {
      for (const userId of selectedUsers) {
        await removeUser(userId);
      }
    }
    
    setSelectedUsers([]);
    setBulkAction('none');
  };

  const getUserInitials = (name: string) => {
    return name.split(' ').map(word => word.charAt(0)).join('').toUpperCase().slice(0, 2);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Permissions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-10 h-10 bg-gray-200 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5" />
          Permissions & Access Control
          <Badge variant="secondary" className="ml-2">
            {permissions.length} user{permissions.length === 1 ? '' : 's'}
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Global Settings */}
        {isOwner && (
          <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-medium flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Global Settings
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Public Access</Label>
                  <p className="text-sm text-gray-600">Anyone with link can view</p>
                </div>
                <Switch
                  checked={globalSettings.publicAccess}
                  onCheckedChange={(checked) => updateGlobalSettings({ publicAccess: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Allow Comments</Label>
                  <p className="text-sm text-gray-600">Enable commenting by default</p>
                </div>
                <Switch
                  checked={globalSettings.allowComments}
                  onCheckedChange={(checked) => updateGlobalSettings({ allowComments: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Allow Sharing</Label>
                  <p className="text-sm text-gray-600">Users can share the design</p>
                </div>
                <Switch
                  checked={globalSettings.allowSharing}
                  onCheckedChange={(checked) => updateGlobalSettings({ allowSharing: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Require Approval</Label>
                  <p className="text-sm text-gray-600">New users need approval</p>
                </div>
                <Switch
                  checked={globalSettings.requireApproval}
                  onCheckedChange={(checked) => updateGlobalSettings({ requireApproval: checked })}
                />
              </div>
            </div>
          </div>
        )}

        {/* Bulk Actions */}
        {isOwner && selectedUsers.length > 0 && (
          <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
            <span className="text-sm font-medium">
              {selectedUsers.length} user{selectedUsers.length === 1 ? '' : 's'} selected
            </span>
            <Select value={bulkAction} onValueChange={setBulkAction}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="change-role">Change Role</SelectItem>
                <SelectItem value="remove">Remove</SelectItem>
              </SelectContent>
            </Select>
            
            {bulkAction === 'change-role' && (
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="commenter">Commenter</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            )}
            
            <Button size="sm" onClick={handleBulkAction}>
              Apply
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                setSelectedUsers([]);
                setBulkAction('none');
              }}
            >
              Cancel
            </Button>
          </div>
        )}

        {/* User List */}
        <div className="space-y-3">
          <h3 className="font-medium">Users & Permissions</h3>
          
          {permissions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>No users in this collaboration</p>
            </div>
          ) : (
            <div className="space-y-2">
              {permissions.map(permission => (
                <div
                  key={permission.userId}
                  className={`flex items-center gap-3 p-3 rounded-lg border ${
                    selectedUsers.includes(permission.userId) ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200'
                  }`}
                >
                  {/* Selection Checkbox */}
                  {isOwner && permission.role !== 'owner' && (
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(permission.userId)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedUsers([...selectedUsers, permission.userId]);
                        } else {
                          setSelectedUsers(selectedUsers.filter(id => id !== permission.userId));
                        }
                      }}
                      className="w-4 h-4 text-blue-600 rounded"
                    />
                  )}

                  {/* User Info */}
                  <div className="flex items-center gap-3 flex-1">
                    <div className="relative">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={permission.userAvatar} alt={permission.userName} />
                        <AvatarFallback>
                          {getUserInitials(permission.userName)}
                        </AvatarFallback>
                      </Avatar>
                      {permission.isActive && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{permission.userName}</h4>
                        <Badge variant="secondary" className={getRoleColor(permission.role)}>
                          {getRoleIcon(permission.role)}
                          <span className="ml-1 capitalize">{permission.role}</span>
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        {permission.isActive ? 'Active now' : `Last active ${formatTime(permission.lastActive)}`}
                      </p>
                    </div>
                  </div>

                  {/* Permission Controls */}
                  <div className="flex items-center gap-2">
                    {/* Role Selector */}
                    {isOwner && permission.role !== 'owner' && (
                      <Select
                        value={permission.role}
                        onValueChange={(role) => updateRole(permission.userId, role as UserPermission['role'])}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="editor">Editor</SelectItem>
                          <SelectItem value="commenter">Commenter</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                        </SelectContent>
                      </Select>
                    )}

                    {/* Individual Permission Toggles */}
                    {selectedUser === permission.userId && (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => updatePermission(permission.userId, { canEdit: !permission.canEdit })}
                          className={permission.canEdit ? 'text-green-600' : 'text-gray-400'}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => updatePermission(permission.userId, { canComment: !permission.canComment })}
                          className={permission.canComment ? 'text-green-600' : 'text-gray-400'}
                        >
                          <MessageCircle className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => updatePermission(permission.userId, { canShare: !permission.canShare })}
                          className={permission.canShare ? 'text-green-600' : 'text-gray-400'}
                        >
                          <Share2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedUser(selectedUser === permission.userId ? null : permission.userId)}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                      
                      {isOwner && permission.role !== 'owner' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeUser(permission.userId)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <UserMinus className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Permission Summary */}
        <div className="border-t pt-4">
          <h4 className="font-medium mb-3">Permission Summary</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="text-center">
              <div className="font-semibold">{permissions.filter(p => p.canEdit).length}</div>
              <div className="text-gray-600">Can Edit</div>
            </div>
            <div className="text-center">
              <div className="font-semibold">{permissions.filter(p => p.canComment).length}</div>
              <div className="text-gray-600">Can Comment</div>
            </div>
            <div className="text-center">
              <div className="font-semibold">{permissions.filter(p => p.canShare).length}</div>
              <div className="text-gray-600">Can Share</div>
            </div>
            <div className="text-center">
              <div className="font-semibold">{permissions.filter(p => p.isActive).length}</div>
              <div className="text-gray-600">Active Now</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};