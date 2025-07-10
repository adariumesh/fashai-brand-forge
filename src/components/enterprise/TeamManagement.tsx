import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { 
  Users,
  UserPlus,
  Crown,
  Shield,
  Eye,
  Edit,
  Settings,
  Mail,
  Phone,
  Calendar,
  Clock,
  MoreHorizontal,
  Search,
  Filter,
  Download,
  Upload,
  Share,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Star,
  Award,
  Target,
  BarChart,
  PieChart,
  TrendingUp,
  Activity,
  FileText,
  Folder,
  Image,
  Layers,
  Palette,
  Type,
  Grid,
  List,
  Plus,
  Minus,
  ArrowUpDown,
  Copy,
  Trash2,
  RefreshCw,
  ExternalLink,
  Building,
  Globe,
  Zap,
  Database,
  Server,
  Cpu
} from 'lucide-react';

interface TeamManagementProps {
  organizationId?: string;
  currentUserRole?: TeamRole;
  onTeamUpdate?: (team: Team) => void;
  onMemberInvite?: (invitation: TeamInvitation) => void;
}

interface TeamMember {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: TeamRole;
  status: 'active' | 'invited' | 'suspended' | 'inactive';
  joinedAt: string;
  lastActive: string;
  permissions: Permission[];
  stats: {
    designsCreated: number;
    templatesShared: number;
    collaborations: number;
    storageUsed: number; // in MB
  };
  department?: string;
  location?: string;
  timezone?: string;
}

interface Team {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  plan: 'free' | 'pro' | 'enterprise';
  members: TeamMember[];
  settings: TeamSettings;
  usage: TeamUsage;
  createdAt: string;
  updatedAt: string;
}

interface TeamSettings {
  allowInvites: boolean;
  requireApproval: boolean;
  defaultRole: TeamRole;
  maxMembers: number;
  enableSSO: boolean;
  allowExternalSharing: boolean;
  enforceWatermarks: boolean;
  brandingRequired: boolean;
  auditLogging: boolean;
}

interface TeamUsage {
  totalMembers: number;
  activeMembers: number;
  storageUsed: number; // in GB
  storageLimit: number; // in GB
  designsCreated: number;
  templatesShared: number;
  apiCalls: number;
  monthlyActiveUsers: number;
}

interface TeamInvitation {
  email: string;
  role: TeamRole;
  message?: string;
  expiresAt: string;
}

interface Permission {
  id: string;
  name: string;
  description: string;
  category: 'design' | 'admin' | 'collaboration' | 'export';
}

type TeamRole = 'owner' | 'admin' | 'editor' | 'viewer' | 'guest';

export const TeamManagement: React.FC<TeamManagementProps> = ({
  organizationId,
  currentUserRole = 'viewer',
  onTeamUpdate,
  onMemberInvite
}) => {
  const { user } = useAuth();
  const { toast } = useToast();

  // State management
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<TeamMember[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<TeamRole | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [inviteForm, setInviteForm] = useState<TeamInvitation>({
    email: '',
    role: 'editor',
    message: '',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  });

  // Sample data
  const sampleTeam: Team = {
    id: 'team-1',
    name: 'FashAI Design Team',
    description: 'Creative team focused on brand design and marketing materials',
    ownerId: 'user-1',
    plan: 'enterprise',
    members: [],
    settings: {
      allowInvites: true,
      requireApproval: false,
      defaultRole: 'editor',
      maxMembers: 50,
      enableSSO: true,
      allowExternalSharing: true,
      enforceWatermarks: false,
      brandingRequired: true,
      auditLogging: true
    },
    usage: {
      totalMembers: 12,
      activeMembers: 9,
      storageUsed: 24.5,
      storageLimit: 100,
      designsCreated: 284,
      templatesShared: 67,
      apiCalls: 1250,
      monthlyActiveUsers: 11
    },
    createdAt: '2024-10-01',
    updatedAt: '2024-12-15'
  };

  const sampleMembers: TeamMember[] = [
    {
      id: 'member-1',
      email: 'sarah.chen@company.com',
      name: 'Sarah Chen',
      avatar: '/avatars/sarah.jpg',
      role: 'owner',
      status: 'active',
      joinedAt: '2024-10-01',
      lastActive: '2024-12-15T10:30:00Z',
      permissions: ['design.create', 'design.edit', 'admin.manage', 'export.download'],
      stats: {
        designsCreated: 45,
        templatesShared: 12,
        collaborations: 23,
        storageUsed: 2400
      },
      department: 'Design',
      location: 'San Francisco, CA',
      timezone: 'PST'
    },
    {
      id: 'member-2',
      email: 'alex.rodriguez@company.com',
      name: 'Alex Rodriguez',
      avatar: '/avatars/alex.jpg',
      role: 'admin',
      status: 'active',
      joinedAt: '2024-10-05',
      lastActive: '2024-12-14T16:45:00Z',
      permissions: ['design.create', 'design.edit', 'admin.manage'],
      stats: {
        designsCreated: 38,
        templatesShared: 8,
        collaborations: 19,
        storageUsed: 1800
      },
      department: 'Marketing',
      location: 'New York, NY',
      timezone: 'EST'
    },
    {
      id: 'member-3',
      email: 'maya.patel@company.com',
      name: 'Maya Patel',
      avatar: '/avatars/maya.jpg',
      role: 'editor',
      status: 'active',
      joinedAt: '2024-10-12',
      lastActive: '2024-12-15T09:15:00Z',
      permissions: ['design.create', 'design.edit'],
      stats: {
        designsCreated: 52,
        templatesShared: 15,
        collaborations: 31,
        storageUsed: 3200
      },
      department: 'Design',
      location: 'London, UK',
      timezone: 'GMT'
    },
    {
      id: 'member-4',
      email: 'david.kim@company.com',
      name: 'David Kim',
      avatar: '/avatars/david.jpg',
      role: 'editor',
      status: 'active',
      joinedAt: '2024-11-01',
      lastActive: '2024-12-13T14:20:00Z',
      permissions: ['design.create', 'design.edit'],
      stats: {
        designsCreated: 29,
        templatesShared: 6,
        collaborations: 15,
        storageUsed: 1600
      },
      department: 'Product',
      location: 'Seoul, KR',
      timezone: 'KST'
    },
    {
      id: 'member-5',
      email: 'emma.johnson@company.com',
      name: 'Emma Johnson',
      avatar: '/avatars/emma.jpg',
      role: 'viewer',
      status: 'invited',
      joinedAt: '2024-12-10',
      lastActive: '',
      permissions: ['design.view'],
      stats: {
        designsCreated: 0,
        templatesShared: 0,
        collaborations: 0,
        storageUsed: 0
      },
      department: 'Sales',
      location: 'Toronto, CA',
      timezone: 'EST'
    }
  ];

  const rolePermissions = {
    owner: ['design.create', 'design.edit', 'design.delete', 'admin.manage', 'admin.billing', 'export.download', 'collaboration.invite'],
    admin: ['design.create', 'design.edit', 'admin.manage', 'export.download', 'collaboration.invite'],
    editor: ['design.create', 'design.edit', 'export.download', 'collaboration.share'],
    viewer: ['design.view', 'collaboration.comment'],
    guest: ['design.view']
  };

  // Filter members
  useEffect(() => {
    let filtered = [...members];

    if (searchQuery) {
      filtered = filtered.filter(member =>
        member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.department?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedRole !== 'all') {
      filtered = filtered.filter(member => member.role === selectedRole);
    }

    if (selectedStatus !== 'all') {
      filtered = filtered.filter(member => member.status === selectedStatus);
    }

    setFilteredMembers(filtered);
  }, [members, searchQuery, selectedRole, selectedStatus]);

  // Load sample data
  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      setTeam(sampleTeam);
      setMembers(sampleMembers);
      setLoading(false);
    }, 1000);
  }, []);

  const handleInviteMember = () => {
    if (!inviteForm.email || !inviteForm.role) {
      toast({
        title: "Invalid Input",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    // Check if member already exists
    const existingMember = members.find(m => m.email === inviteForm.email);
    if (existingMember) {
      toast({
        title: "Member Exists",
        description: "This user is already a team member",
        variant: "destructive"
      });
      return;
    }

    const newMember: TeamMember = {
      id: `member-${Date.now()}`,
      email: inviteForm.email,
      name: inviteForm.email.split('@')[0],
      role: inviteForm.role,
      status: 'invited',
      joinedAt: new Date().toISOString(),
      lastActive: '',
      permissions: rolePermissions[inviteForm.role] || [],
      stats: {
        designsCreated: 0,
        templatesShared: 0,
        collaborations: 0,
        storageUsed: 0
      }
    };

    setMembers([...members, newMember]);
    setShowInviteModal(false);
    setInviteForm({
      email: '',
      role: 'editor',
      message: '',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    });

    if (onMemberInvite) {
      onMemberInvite(inviteForm);
    }

    toast({
      title: "Invitation Sent",
      description: `Invited ${inviteForm.email} as ${inviteForm.role}`,
      duration: 3000
    });
  };

  const handleRemoveMember = (memberId: string) => {
    setMembers(members.filter(m => m.id !== memberId));
    toast({
      title: "Member Removed",
      description: "Team member has been removed successfully",
      duration: 3000
    });
  };

  const handleRoleChange = (memberId: string, newRole: TeamRole) => {
    setMembers(members.map(m => 
      m.id === memberId 
        ? { ...m, role: newRole, permissions: rolePermissions[newRole] || [] }
        : m
    ));
    toast({
      title: "Role Updated",
      description: `Member role changed to ${newRole}`,
      duration: 3000
    });
  };

  const formatStorageSize = (sizeInMB: number) => {
    if (sizeInMB >= 1024) {
      return `${(sizeInMB / 1024).toFixed(1)} GB`;
    }
    return `${sizeInMB} MB`;
  };

  const formatLastActive = (dateString: string) => {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  const getRoleBadgeColor = (role: TeamRole) => {
    switch (role) {
      case 'owner': return 'bg-purple-100 text-purple-800';
      case 'admin': return 'bg-blue-100 text-blue-800';
      case 'editor': return 'bg-green-100 text-green-800';
      case 'viewer': return 'bg-gray-100 text-gray-800';
      case 'guest': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'invited': return 'bg-yellow-100 text-yellow-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const canManageMembers = currentUserRole === 'owner' || currentUserRole === 'admin';
  const canInviteMembers = canManageMembers && team?.settings.allowInvites;

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6" />
            Team Management
          </h1>
          <p className="text-gray-600">{team?.name} • {team?.plan} plan</p>
        </div>

        {canInviteMembers && (
          <Button onClick={() => setShowInviteModal(true)}>
            <UserPlus className="w-4 h-4 mr-2" />
            Invite Member
          </Button>
        )}
      </div>

      {/* Usage Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="w-4 h-4" />
              Total Members
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{team?.usage.totalMembers}</div>
            <p className="text-xs text-gray-600">
              {team?.usage.activeMembers} active this month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Database className="w-4 h-4" />
              Storage Used
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {team?.usage.storageUsed}GB
            </div>
            <p className="text-xs text-gray-600">
              of {team?.usage.storageLimit}GB limit
            </p>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div 
                className="bg-blue-500 h-2 rounded-full" 
                style={{ 
                  width: `${((team?.usage.storageUsed || 0) / (team?.usage.storageLimit || 1)) * 100}%` 
                }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Layers className="w-4 h-4" />
              Designs Created
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{team?.usage.designsCreated}</div>
            <p className="text-xs text-gray-600">
              {team?.usage.templatesShared} templates shared
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="w-4 h-4" />
              API Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{team?.usage.apiCalls}</div>
            <p className="text-xs text-gray-600">calls this month</p>
          </CardContent>
        </Card>
      </div>

      {/* Team Members */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Team Members ({filteredMembers.length})
            </CardTitle>
            {canManageMembers && (
              <Button variant="outline" size="sm" onClick={() => setShowSettingsModal(true)}>
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search members..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedRole} onValueChange={(value: any) => setSelectedRole(value)}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="owner">Owner</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="editor">Editor</SelectItem>
                <SelectItem value="viewer">Viewer</SelectItem>
                <SelectItem value="guest">Guest</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="invited">Invited</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Members List */}
          <div className="space-y-3">
            {filteredMembers.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                <div className="flex items-center gap-4">
                  <Avatar>
                    <AvatarImage src={member.avatar} />
                    <AvatarFallback>
                      {member.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{member.name}</h3>
                      {member.role === 'owner' && (
                        <Crown className="w-4 h-4 text-yellow-500" />
                      )}
                      {member.role === 'admin' && (
                        <Shield className="w-4 h-4 text-blue-500" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600">{member.email}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500 mt-1">
                      {member.department && (
                        <span>{member.department}</span>
                      )}
                      {member.location && (
                        <span>{member.location}</span>
                      )}
                      <span>Last active: {formatLastActive(member.lastActive)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="text-right text-sm">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge className={getRoleBadgeColor(member.role)}>
                        {member.role}
                      </Badge>
                      <Badge className={getStatusBadgeColor(member.status)}>
                        {member.status}
                      </Badge>
                    </div>
                    <div className="text-xs text-gray-500">
                      {member.stats.designsCreated} designs • {formatStorageSize(member.stats.storageUsed)}
                    </div>
                  </div>
                  
                  {canManageMembers && member.id !== user?.id && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedMember(member);
                          setShowMemberModal(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveMember(member.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {filteredMembers.length === 0 && (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600">No team members found</p>
              <p className="text-sm text-gray-500">Try adjusting your search or filters</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invite Member Modal */}
      <Dialog open={showInviteModal} onOpenChange={setShowInviteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>
              Send an invitation to join your team with specified role and permissions.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Email Address</label>
              <Input
                type="email"
                placeholder="member@company.com"
                value={inviteForm.email}
                onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">Role</label>
              <Select value={inviteForm.role} onValueChange={(value: TeamRole) => setInviteForm({ ...inviteForm, role: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin - Full team management</SelectItem>
                  <SelectItem value="editor">Editor - Create and edit designs</SelectItem>
                  <SelectItem value="viewer">Viewer - View designs only</SelectItem>
                  <SelectItem value="guest">Guest - Limited access</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">Personal Message (Optional)</label>
              <Textarea
                placeholder="Welcome to our design team!"
                value={inviteForm.message}
                onChange={(e) => setInviteForm({ ...inviteForm, message: e.target.value })}
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowInviteModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleInviteMember}>
              Send Invitation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Member Details Modal */}
      <Dialog open={showMemberModal} onOpenChange={setShowMemberModal}>
        <DialogContent className="max-w-2xl">
          {selectedMember && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Avatar>
                    <AvatarImage src={selectedMember.avatar} />
                    <AvatarFallback>
                      {selectedMember.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  {selectedMember.name}
                </DialogTitle>
                <DialogDescription>
                  {selectedMember.email} • {selectedMember.department}
                </DialogDescription>
              </DialogHeader>
              
              <Tabs defaultValue="details" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="permissions">Permissions</TabsTrigger>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                </TabsList>
                
                <TabsContent value="details" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Role</label>
                      <Select 
                        value={selectedMember.role} 
                        onValueChange={(value: TeamRole) => handleRoleChange(selectedMember.id, value)}
                        disabled={!canManageMembers}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="editor">Editor</SelectItem>
                          <SelectItem value="viewer">Viewer</SelectItem>
                          <SelectItem value="guest">Guest</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium mb-2 block">Status</label>
                      <Badge className={getStatusBadgeColor(selectedMember.status)}>
                        {selectedMember.status}
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium mb-2">Statistics</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Designs Created:</span>
                          <span>{selectedMember.stats.designsCreated}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Templates Shared:</span>
                          <span>{selectedMember.stats.templatesShared}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Collaborations:</span>
                          <span>{selectedMember.stats.collaborations}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Storage Used:</span>
                          <span>{formatStorageSize(selectedMember.stats.storageUsed)}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-medium mb-2">Info</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Joined:</span>
                          <span>{new Date(selectedMember.joinedAt).toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Last Active:</span>
                          <span>{formatLastActive(selectedMember.lastActive)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Location:</span>
                          <span>{selectedMember.location || 'Not set'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Timezone:</span>
                          <span>{selectedMember.timezone || 'Not set'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="permissions" className="space-y-4">
                  <div className="space-y-3">
                    {rolePermissions[selectedMember.role]?.map((permission) => (
                      <div key={permission} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span className="text-sm">{permission}</span>
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="activity" className="space-y-4">
                  <div className="text-center py-8">
                    <Activity className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">Activity tracking coming soon</p>
                  </div>
                </TabsContent>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Team Settings Modal */}
      <Dialog open={showSettingsModal} onOpenChange={setShowSettingsModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Team Settings</DialogTitle>
            <DialogDescription>
              Configure team permissions and security settings.
            </DialogDescription>
          </DialogHeader>
          
          {team && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-medium">Member Management</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Allow Invitations</p>
                      <p className="text-sm text-gray-600">Members can invite new team members</p>
                    </div>
                    <Switch 
                      checked={team.settings.allowInvites}
                      onCheckedChange={(checked) => {
                        setTeam({
                          ...team,
                          settings: { ...team.settings, allowInvites: checked }
                        });
                      }}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Require Approval</p>
                      <p className="text-sm text-gray-600">New members need admin approval</p>
                    </div>
                    <Switch 
                      checked={team.settings.requireApproval}
                      onCheckedChange={(checked) => {
                        setTeam({
                          ...team,
                          settings: { ...team.settings, requireApproval: checked }
                        });
                      }}
                    />
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="font-medium">Security</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Enable SSO</p>
                      <p className="text-sm text-gray-600">Single sign-on authentication</p>
                    </div>
                    <Switch 
                      checked={team.settings.enableSSO}
                      onCheckedChange={(checked) => {
                        setTeam({
                          ...team,
                          settings: { ...team.settings, enableSSO: checked }
                        });
                      }}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Audit Logging</p>
                      <p className="text-sm text-gray-600">Track team member activities</p>
                    </div>
                    <Switch 
                      checked={team.settings.auditLogging}
                      onCheckedChange={(checked) => {
                        setTeam({
                          ...team,
                          settings: { ...team.settings, auditLogging: checked }
                        });
                      }}
                    />
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="font-medium">Branding</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Enforce Watermarks</p>
                      <p className="text-sm text-gray-600">Add watermarks to exported designs</p>
                    </div>
                    <Switch 
                      checked={team.settings.enforceWatermarks}
                      onCheckedChange={(checked) => {
                        setTeam({
                          ...team,
                          settings: { ...team.settings, enforceWatermarks: checked }
                        });
                      }}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Branding Required</p>
                      <p className="text-sm text-gray-600">Require company branding on designs</p>
                    </div>
                    <Switch 
                      checked={team.settings.brandingRequired}
                      onCheckedChange={(checked) => {
                        setTeam({
                          ...team,
                          settings: { ...team.settings, brandingRequired: checked }
                        });
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSettingsModal(false)}>
              Cancel
            </Button>
            <Button onClick={() => {
              setShowSettingsModal(false);
              toast({
                title: "Settings Saved",
                description: "Team settings have been updated successfully",
                duration: 3000
              });
            }}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};