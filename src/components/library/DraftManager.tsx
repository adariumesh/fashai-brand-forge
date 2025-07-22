
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Trash2, 
  Edit, 
  Save, 
  RefreshCw, 
  Plus,
  Palette,
  History,
  Star
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface Draft {
  id: string;
  title: string;
  prompt: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
  status: 'draft' | 'completed' | 'archived';
  tags: string[];
}

const SAMPLE_DRAFTS: Draft[] = [
  {
    id: '1',
    title: 'Dragon Design Draft',
    prompt: 'Majestic dragon breathing fire with medieval castle background',
    imageUrl: '/api/placeholder/200/200',
    createdAt: '2024-01-15T10:30:00Z',
    updatedAt: '2024-01-15T10:30:00Z',
    status: 'draft',
    tags: ['fantasy', 'dragon', 'medieval']
  },
  {
    id: '2',
    title: 'Vintage Sunset Complete',
    prompt: 'Retro sunset with palm trees and synthwave aesthetic',
    imageUrl: '/api/placeholder/200/200',
    createdAt: '2024-01-14T15:45:00Z',
    updatedAt: '2024-01-14T16:20:00Z',
    status: 'completed',
    tags: ['vintage', 'sunset', 'retro']
  },
  {
    id: '3',
    title: 'Geometric Pattern',
    prompt: 'Abstract geometric mandala with sacred geometry elements',
    createdAt: '2024-01-13T09:15:00Z',
    updatedAt: '2024-01-13T09:15:00Z',
    status: 'draft',
    tags: ['abstract', 'geometric', 'mandala']
  }
];

export const DraftManager = () => {
  const [drafts, setDrafts] = useState<Draft[]>(SAMPLE_DRAFTS);
  const [selectedDraft, setSelectedDraft] = useState<Draft | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const { user } = useAuth();

  useEffect(() => {
    // Load drafts from localStorage or API
    loadDrafts();
  }, [user]);

  const loadDrafts = async () => {
    // In a real app, this would load from an API
    // For now, we'll use localStorage
    try {
      const savedDrafts = localStorage.getItem('design-drafts');
      if (savedDrafts) {
        setDrafts(JSON.parse(savedDrafts));
      }
    } catch (error) {
      console.error('Failed to load drafts:', error);
    }
  };

  const saveDrafts = (updatedDrafts: Draft[]) => {
    setDrafts(updatedDrafts);
    localStorage.setItem('design-drafts', JSON.stringify(updatedDrafts));
  };

  const filteredDrafts = drafts.filter(draft => {
    switch (activeTab) {
      case 'draft':
        return draft.status === 'draft';
      case 'completed':
        return draft.status === 'completed';
      case 'archived':
        return draft.status === 'archived';
      default:
        return true;
    }
  });

  const handleDeleteDraft = (draftId: string) => {
    const updatedDrafts = drafts.filter(draft => draft.id !== draftId);
    saveDrafts(updatedDrafts);
    toast.success('Draft deleted successfully');
  };

  const handleEditDraft = (draft: Draft) => {
    // Navigate to design page with draft data
    window.location.href = `/design?prompt=${encodeURIComponent(draft.prompt)}`;
  };

  const handleContinueDraft = (draft: Draft) => {
    // Continue working on the draft
    window.location.href = `/design?prompt=${encodeURIComponent(draft.prompt)}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'archived': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-promptheos-charcoal">
            Draft Manager
          </h2>
          <p className="text-promptheos-muted-blue">
            Manage your design drafts and work-in-progress
          </p>
        </div>
        
        <Button 
          className="gold-gradient text-promptheos-charcoal"
          onClick={() => window.location.href = '/design'}
        >
          <Plus className="w-4 h-4 mr-2" />
          New Draft
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="all" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            All ({drafts.length})
          </TabsTrigger>
          <TabsTrigger value="draft" className="flex items-center gap-2">
            <Edit className="w-4 h-4" />
            Drafts ({drafts.filter(d => d.status === 'draft').length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="flex items-center gap-2">
            <Star className="w-4 h-4" />
            Completed ({drafts.filter(d => d.status === 'completed').length})
          </TabsTrigger>
          <TabsTrigger value="archived" className="flex items-center gap-2">
            <History className="w-4 h-4" />
            Archived ({drafts.filter(d => d.status === 'archived').length})
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          {filteredDrafts.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-500 mb-2">
                  No drafts found
                </h3>
                <p className="text-gray-400 mb-4">
                  Start creating designs to see your drafts here
                </p>
                <Button 
                  className="gold-gradient text-promptheos-charcoal"
                  onClick={() => window.location.href = '/design'}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create First Draft
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDrafts.map((draft) => (
                <Card key={draft.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-2">{draft.title}</CardTitle>
                        <Badge className={`text-xs ${getStatusColor(draft.status)}`}>
                          {draft.status}
                        </Badge>
                      </div>
                      {draft.imageUrl && (
                        <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden ml-3">
                          <img 
                            src={draft.imageUrl} 
                            alt={draft.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {draft.prompt}
                      </p>
                    </div>

                    {draft.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {draft.tags.slice(0, 3).map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {draft.tags.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{draft.tags.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}

                    <div className="text-xs text-gray-500 space-y-1">
                      <div>Created: {formatDate(draft.createdAt)}</div>
                      <div>Updated: {formatDate(draft.updatedAt)}</div>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        onClick={() => handleContinueDraft(draft)}
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white"
                      >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Continue
                      </Button>
                      
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditDraft(draft)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteDraft(draft.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </Tabs>
    </div>
  );
};
