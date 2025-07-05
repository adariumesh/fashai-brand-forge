import { useState, useEffect, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Crown, CheckCircle, XCircle, Clock, Eye, MessageSquare } from 'lucide-react';

interface Publication {
  id: string;
  created_at: string;
  design_id: string;
  user_id: string;
  status: 'pending_review' | 'approved' | 'rejected' | 'requires_changes';
  reviewer_notes?: string;
  reviewed_at?: string;
  publication_metadata: {
    title?: string;
    description?: string;
    tags?: string[];
    category?: string;
    original_prompt?: string;
    asset_url?: string;
  };
  designs?: {
    prompt: string;
    asset_url: string;
  };
}

const AdminDashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [selectedPublication, setSelectedPublication] = useState<Publication | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewAction, setReviewAction] = useState<'approved' | 'rejected' | 'requires_changes' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const fetchPublications = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('publications')
        .select(`
          *,
          designs (
            prompt,
            asset_url
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform the data to ensure proper typing
      const transformedData: Publication[] = (data || []).map(item => ({
        ...item,
        status: item.status as 'pending_review' | 'approved' | 'rejected' | 'requires_changes',
        publication_metadata: typeof item.publication_metadata === 'object' && item.publication_metadata 
          ? item.publication_metadata as Publication['publication_metadata']
          : {}
      }));
      
      setPublications(transformedData);
    } catch (error) {
      console.error('Error fetching publications:', error);
      toast({
        title: "Error",
        description: "Failed to load publications",
        variant: "destructive",
      });
    }
  }, [toast]);

  useEffect(() => {
    if (user) {
      fetchPublications();
    }
  }, [user, fetchPublications]);

  const handleReview = async (publicationId: string, status: string, notes: string) => {
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('publications')
        .update({
          status,
          reviewer_notes: notes,
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', publicationId);

      if (error) throw error;

      toast({
        title: "Review Submitted",
        description: `Publication ${status}`,
      });

      await fetchPublications();
      setSelectedPublication(null);
      setReviewNotes('');
      setReviewAction(null);
    } catch (error) {
      console.error('Error submitting review:', error);
      toast({
        title: "Error",
        description: "Failed to submit review",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_review': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'approved': return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      case 'requires_changes': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending_review': return <Clock className="h-4 w-4" />;
      case 'approved': return <CheckCircle className="h-4 w-4" />;
      case 'rejected': return <XCircle className="h-4 w-4" />;
      case 'requires_changes': return <MessageSquare className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen marble-texture divine-pattern flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-promptheos-gold"></div>
      </div>
    );
  }

  const pendingCount = publications.filter(p => p.status === 'pending_review').length;
  const approvedCount = publications.filter(p => p.status === 'approved').length;
  const rejectedCount = publications.filter(p => p.status === 'rejected').length;

  return (
    <div className="min-h-screen marble-texture divine-pattern">
      <Header user={user} />
      
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <Crown className="h-10 w-10 text-promptheos-gold mr-3" />
              <h1 className="text-4xl font-bold text-promptheos-charcoal">
                Admin Dashboard
              </h1>
            </div>
            <p className="text-xl text-promptheos-muted-blue">
              Review and manage design publications
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="marble-texture border-promptheos-gold/20">
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-promptheos-charcoal">{publications.length}</div>
                <div className="text-sm text-promptheos-muted-blue">Total Submissions</div>
              </CardContent>
            </Card>
            <Card className="marble-texture border-yellow-300">
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-yellow-600">{pendingCount}</div>
                <div className="text-sm text-promptheos-muted-blue">Pending Review</div>
              </CardContent>
            </Card>
            <Card className="marble-texture border-green-300">
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-green-600">{approvedCount}</div>
                <div className="text-sm text-promptheos-muted-blue">Approved</div>
              </CardContent>
            </Card>
            <Card className="marble-texture border-red-300">
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-red-600">{rejectedCount}</div>
                <div className="text-sm text-promptheos-muted-blue">Rejected</div>
              </CardContent>
            </Card>
          </div>

          {/* Publications List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="marble-texture border-promptheos-gold/20">
              <CardHeader>
                <CardTitle className="text-promptheos-charcoal">Publications Queue</CardTitle>
              </CardHeader>
              <CardContent className="max-h-[600px] overflow-y-auto">
                <div className="space-y-4">
                  {publications.map((publication) => (
                    <div
                      key={publication.id}
                      className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                        selectedPublication?.id === publication.id 
                          ? 'ring-2 ring-promptheos-gold bg-promptheos-gold/5' 
                          : 'bg-white/60 hover:bg-white/80'
                      }`}
                      onClick={() => setSelectedPublication(publication)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-promptheos-charcoal truncate">
                          {publication.publication_metadata.title || publication.designs?.prompt?.slice(0, 50) + '...'}
                        </h3>
                        <Badge className={`ml-2 flex items-center gap-1 ${getStatusColor(publication.status)}`}>
                          {getStatusIcon(publication.status)}
                          {publication.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-sm text-promptheos-muted-blue mb-2">
                        {publication.publication_metadata.description || publication.designs?.prompt}
                      </p>
                      <div className="flex items-center justify-between text-xs text-promptheos-muted-blue">
                        <span>Submitted: {new Date(publication.created_at).toLocaleDateString()}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-promptheos-gold hover:text-promptheos-gold-light"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Review
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Review Panel */}
            <Card className="marble-texture border-promptheos-gold/20">
              <CardHeader>
                <CardTitle className="text-promptheos-charcoal">
                  {selectedPublication ? 'Review Publication' : 'Select a Publication'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedPublication ? (
                  <div className="space-y-6">
                    {/* Design Preview */}
                    <div className="text-center">
                      <img
                        src={selectedPublication.designs?.asset_url || selectedPublication.publication_metadata.asset_url}
                        alt="Design preview"
                        className="max-w-full h-64 object-contain mx-auto rounded-lg ring-2 ring-promptheos-gold/20"
                      />
                    </div>

                    {/* Publication Details */}
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-semibold text-promptheos-charcoal">Title:</label>
                        <p className="text-promptheos-muted-blue">{selectedPublication.publication_metadata.title}</p>
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-promptheos-charcoal">Original Prompt:</label>
                        <p className="text-promptheos-muted-blue">{selectedPublication.designs?.prompt}</p>
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-promptheos-charcoal">Category:</label>
                        <p className="text-promptheos-muted-blue">{selectedPublication.publication_metadata.category}</p>
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-promptheos-charcoal">Tags:</label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedPublication.publication_metadata.tags?.map((tag, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Review Actions */}
                    {selectedPublication.status === 'pending_review' && (
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-semibold text-promptheos-charcoal block mb-2">
                            Review Notes:
                          </label>
                          <Textarea
                            value={reviewNotes}
                            onChange={(e) => setReviewNotes(e.target.value)}
                            placeholder="Add review notes (optional)..."
                            className="bg-white/80 border-promptheos-gold/30"
                          />
                        </div>

                        <div className="flex gap-3">
                          <Button
                            onClick={() => handleReview(selectedPublication.id, 'approved', reviewNotes)}
                            disabled={submitting}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Approve
                          </Button>
                          <Button
                            onClick={() => handleReview(selectedPublication.id, 'rejected', reviewNotes)}
                            disabled={submitting}
                            className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Reject
                          </Button>
                        </div>
                        <Button
                          onClick={() => handleReview(selectedPublication.id, 'requires_changes', reviewNotes)}
                          disabled={submitting}
                          variant="outline"
                          className="w-full border-promptheos-gold/30 text-promptheos-charcoal"
                        >
                          <MessageSquare className="h-4 w-4 mr-2" />
                          Request Changes
                        </Button>
                      </div>
                    )}

                    {/* Previous Review */}
                    {selectedPublication.status !== 'pending_review' && selectedPublication.reviewer_notes && (
                      <div className="bg-promptheos-cloud-grey/50 p-4 rounded-lg">
                        <h4 className="font-semibold text-promptheos-charcoal mb-2">Previous Review:</h4>
                        <p className="text-promptheos-muted-blue text-sm">{selectedPublication.reviewer_notes}</p>
                        <p className="text-xs text-promptheos-muted-blue mt-2">
                          Reviewed: {selectedPublication.reviewed_at ? new Date(selectedPublication.reviewed_at).toLocaleString() : 'N/A'}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Crown className="h-16 w-16 text-promptheos-gold/40 mx-auto mb-4" />
                    <p className="text-promptheos-muted-blue">
                      Select a publication from the list to review
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
