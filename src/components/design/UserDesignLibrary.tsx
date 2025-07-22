
// User Design Library - View and manage saved designs
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Heart, 
  Search, 
  Eye, 
  Share2, 
  Download,
  Grid,
  List,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { designService, type SavedDesign } from '@/lib/designService';
import { toast } from 'sonner';

export const UserDesignLibrary: React.FC = () => {
  const { user } = useAuth();
  const [designs, setDesigns] = useState<SavedDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  useEffect(() => {
    loadDesigns();
  }, [user, showFavoritesOnly]);

  const loadDesigns = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const userDesigns = showFavoritesOnly 
        ? await designService.getFavoriteDesigns()
        : await designService.getUserDesigns();
      
      setDesigns(userDesigns);
    } catch (error) {
      console.error('Failed to load designs:', error);
      toast.error('Failed to load your designs');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!user || !searchQuery.trim()) return;

    try {
      setLoading(true);
      const searchResults = await designService.searchDesigns(searchQuery.trim());
      setDesigns(searchResults);
    } catch (error) {
      console.error('Search failed:', error);
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async (designId: string, currentFavoriteState: boolean) => {
    try {
      const newFavoriteState = !currentFavoriteState;
      await designService.toggleFavorite(designId);
      
      // Update local state
      setDesigns(designs.map(design => 
        design.id === designId 
          ? { ...design, is_favorite: newFavoriteState }
          : design
      ));
      
      toast.success(newFavoriteState ? 'Added to favorites' : 'Removed from favorites');
    } catch (error) {
      toast.error('Failed to update favorite status');
    }
  };

  const handleDeleteDesign = async (designId: string) => {
    if (!user) return;
    
    if (!confirm('Are you sure you want to delete this design?')) return;

    try {
      await designService.deleteDesign(designId);
      setDesigns(designs.filter(design => design.id !== designId));
      toast.success('Design deleted successfully');
    } catch (error) {
      toast.error('Failed to delete design');
    }
  };

  const handleDownload = async (imageUrl: string, prompt: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${prompt.slice(0, 30).replace(/[^a-zA-Z0-9]/g, '-')}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Design downloaded!');
    } catch (error) {
      toast.error('Failed to download design');
    }
  };

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-promptheos-muted-blue">
          Please sign in to view your design library
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-promptheos-charcoal">
            Your Design Library
          </h2>
          <p className="text-promptheos-muted-blue">
            {designs.length} design{designs.length !== 1 ? 's' : ''} created
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('grid')}
          >
            <Grid className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('list')}
          >
            <List className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 flex gap-2">
              <Input
                placeholder="Search your designs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="flex-1"
              />
              <Button onClick={handleSearch} variant="outline">
                <Search className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="flex gap-2">
              <Button
                variant={showFavoritesOnly ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              >
                <Heart className={`w-4 h-4 mr-2 ${showFavoritesOnly ? 'fill-current' : ''}`} />
                Favorites
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={loadDesigns}
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Designs Grid/List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-promptheos-gold mx-auto mb-4"></div>
          <p className="text-promptheos-muted-blue">Loading your designs...</p>
        </div>
      ) : designs.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-promptheos-muted-blue mb-4">
            {showFavoritesOnly ? 'No favorite designs yet' : 'No designs created yet'}
          </p>
          <Button 
            onClick={() => window.location.href = '/design'}
            className="bg-promptheos-gold hover:bg-promptheos-gold/90"
          >
            Create Your First Design
          </Button>
        </div>
      ) : (
        <div className={
          viewMode === 'grid' 
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            : 'space-y-4'
        }>
          {designs.map((design) => (
            <Card 
              key={design.id} 
              className={`overflow-hidden hover:shadow-lg transition-shadow ${
                viewMode === 'list' ? 'p-0' : ''
              }`}
            >
              <CardContent className={viewMode === 'list' ? 'p-4' : 'p-0'}>
                {viewMode === 'grid' ? (
                  // Grid View
                  <div>
                    <div className="aspect-square relative">
                      <img
                        src={design.asset_url}
                        alt={design.prompt}
                        className="w-full h-full object-cover"
                      />
                      
                      {/* Overlay Actions */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleToggleFavorite(design.id, design.is_favorite)}
                        >
                          <Heart className={`w-4 h-4 ${design.is_favorite ? 'fill-current text-red-500' : ''}`} />
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleDownload(design.asset_url, design.prompt)}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteDesign(design.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      {/* Confidence Badge */}
                      <div className="absolute top-2 right-2">
                        <Badge className="bg-green-500/90 text-white">
                          {Math.round(design.confidence_score * 100)}%
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="p-4">
                      <h3 className="font-medium text-promptheos-charcoal truncate">
                        {design.prompt}
                      </h3>
                      <p className="text-sm text-promptheos-muted-blue mt-1">
                        {design.style} • {new Date(design.created_at).toLocaleDateString()}
                      </p>
                      <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {design.view_count}
                        </span>
                        <span className="flex items-center gap-1">
                          <Share2 className="w-3 h-3" />
                          {design.view_count} {/* Use view_count as share placeholder */}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  // List View
                  <div className="flex gap-4">
                    <div className="w-20 h-20 flex-shrink-0">
                      <img
                        src={design.asset_url}
                        alt={design.prompt}
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-promptheos-charcoal truncate">
                        {design.prompt}
                      </h3>
                      <p className="text-sm text-promptheos-muted-blue mt-1">
                        {design.style} • {new Date(design.created_at).toLocaleDateString()}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {design.view_count}
                        </span>
                        <span className="flex items-center gap-1">
                          <Share2 className="w-3 h-3" />
                          {design.view_count} {/* Use view_count as share placeholder */}
                        </span>
                        <Badge className="bg-green-500/10 text-green-700">
                          {Math.round(design.confidence_score * 100)}%
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleFavorite(design.id, design.is_favorite)}
                      >
                        <Heart className={`w-4 h-4 ${design.is_favorite ? 'fill-current text-red-500' : ''}`} />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownload(design.asset_url, design.prompt)}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteDesign(design.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
