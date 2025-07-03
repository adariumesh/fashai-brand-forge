import { useState, useEffect, useCallback } from 'react'
import { createDesignInsert, validateDesignInsert } from '@/lib/database-utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Save, 
  Edit3, 
  Archive, 
  Trash2, 
  Copy, 
  Eye, 
  Clock, 
  Search,
  FileText,
  Image,
  Tag
} from "lucide-react"
import { supabase } from '@/integrations/supabase/client'
import { useToast } from '@/hooks/use-toast'

interface Draft {
  id: string
  title?: string
  description?: string
  prompt: string
  asset_url?: string
  status: 'draft' | 'completed' | 'archived'
  tags: string[]
  created_at: string
  updated_at: string
  last_viewed_at: string
  design_metadata?: Record<string, unknown>
  ai_metadata?: Record<string, unknown>
  cost_estimate?: number
}

interface DraftManagerProps {
  onLoadDraft?: (draft: Draft) => void
  onCreateNew?: () => void
  currentDraft?: Draft | null
}

export const DraftManager = ({ onLoadDraft, onCreateNew, currentDraft }: DraftManagerProps) => {
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'draft' | 'completed' | 'archived'>('all')
  const [editingDraft, setEditingDraft] = useState<Draft | null>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const { toast } = useToast()

  const fetchDrafts = useCallback(async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('designs')
        .select('*')
        .order('updated_at', { ascending: false })

      if (selectedStatus !== 'all') {
        query = query.eq('status', selectedStatus)
      }

      const { data, error } = await query

      if (error) throw error
      
      // Transform the data to match Draft interface
      const transformedDrafts: Draft[] = (data || []).map(design => ({
        id: design.id,
        title: design.title || undefined,
        description: design.description || undefined,
        prompt: design.prompt,
        asset_url: design.asset_url,
        status: design.status as 'draft' | 'completed' | 'archived',
        tags: design.tags || [],
        created_at: design.created_at,
        updated_at: design.updated_at,
        last_viewed_at: design.last_viewed_at || design.created_at,
        design_metadata: design.design_metadata as Record<string, unknown> || {},
        ai_metadata: design.ai_metadata as Record<string, unknown> || {},
        cost_estimate: design.cost_estimate || undefined
      }))
      
      setDrafts(transformedDrafts)
    } catch (error) {
      console.error('Error fetching drafts:', error)
      toast({
        title: "Error",
        description: "Failed to load drafts. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [selectedStatus, toast])

  useEffect(() => {
    fetchDrafts()
  }, [fetchDrafts])

  const handleSaveDraft = async (draftData: Partial<Draft>) => {
    if (!editingDraft) return

    try {
      const { error } = await supabase
        .from('designs')
        .update({
          title: draftData.title,
          description: draftData.description,
          tags: draftData.tags,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingDraft.id)

      if (error) throw error

      await fetchDrafts()
      setIsEditDialogOpen(false)
      setEditingDraft(null)
      
      toast({
        title: "Success",
        description: "Draft updated successfully.",
      })
    } catch (error) {
      console.error('Error updating draft:', error)
      toast({
        title: "Error", 
        description: "Failed to update draft. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteDraft = async (draftId: string) => {
    if (!confirm('Are you sure you want to delete this draft? This action cannot be undone.')) {
      return
    }

    try {
      const { error } = await supabase
        .from('designs')
        .delete()
        .eq('id', draftId)

      if (error) throw error

      await fetchDrafts()
      toast({
        title: "Success",
        description: "Draft deleted successfully.",
      })
    } catch (error) {
      console.error('Error deleting draft:', error)
      toast({
        title: "Error",
        description: "Failed to delete draft. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleArchiveDraft = async (draftId: string) => {
    try {
      const { error } = await supabase
        .from('designs')
        .update({ 
          status: 'archived',
          updated_at: new Date().toISOString()
        })
        .eq('id', draftId)

      if (error) throw error

      await fetchDrafts()
      toast({
        title: "Success",
        description: "Draft archived successfully.",
      })
    } catch (error) {
      console.error('Error archiving draft:', error)
      toast({
        title: "Error",
        description: "Failed to archive draft. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDuplicateDraft = async (draft: Draft) => {
    try {
      // Get current user from auth context (assuming it's available in parent scope)
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        throw new Error('User not authenticated')
      }

      // Validate required fields
      const validation = validateDesignInsert({
        user_id: user.id,
        prompt: draft.prompt,
        asset_url: draft.asset_url
      })

      if (!validation.isValid) {
        throw new Error(`Invalid design data: ${validation.errors.join(', ')}`)
      }

      const designInsert = createDesignInsert({
        user_id: user.id,
        prompt: draft.prompt,
        title: `${draft.title || 'Untitled'} (Copy)`,
        description: draft.description,
        asset_url: draft.asset_url,
        placements: [],
        mockups: [],
        design_metadata: draft.design_metadata,
        ai_metadata: draft.ai_metadata,
        tags: draft.tags,
        status: 'draft'
      })

      const { error } = await supabase
        .from('designs')
        .insert(designInsert)

      if (error) throw error

      await fetchDrafts()
      toast({
        title: "Success",
        description: "Draft duplicated successfully.",
      })
    } catch (error) {
      console.error('Error duplicating draft:', error)
      toast({
        title: "Error",
        description: "Failed to duplicate draft. Please try again.",
        variant: "destructive",
      })
    }
  }

  const filteredDrafts = drafts.filter(draft => {
    if (!searchQuery) return true
    const query = searchQuery.toLowerCase()
    return (
      draft.title?.toLowerCase().includes(query) ||
      draft.description?.toLowerCase().includes(query) ||
      draft.prompt.toLowerCase().includes(query) ||
      draft.tags.some(tag => tag.toLowerCase().includes(query))
    )
  })

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'completed': return 'bg-green-100 text-green-800 border-green-200'
      case 'archived': return 'bg-gray-100 text-gray-800 border-gray-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Draft Manager</h2>
          <p className="text-slate-600">Manage your design drafts and saved work</p>
        </div>
        {onCreateNew && (
          <Button onClick={onCreateNew} className="bg-yellow-500 hover:bg-yellow-600">
            <FileText className="h-4 w-4 mr-2" />
            New Draft
          </Button>
        )}
      </div>

      {/* Current Draft Info */}
      {currentDraft && (
        <Alert className="border-blue-200 bg-blue-50">
          <FileText className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <div className="flex items-center justify-between">
              <span>Currently working on: <strong>{currentDraft.title || 'Untitled Draft'}</strong></span>
              <Badge className={getStatusColor(currentDraft.status)}>
                {currentDraft.status}
              </Badge>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search drafts by title, description, or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Tabs value={selectedStatus} onValueChange={(value) => setSelectedStatus(value as 'all' | 'draft' | 'completed' | 'archived')}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="draft">Drafts</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="archived">Archived</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Drafts Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                <div className="h-3 bg-slate-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-20 bg-slate-200 rounded mb-4"></div>
                <div className="flex gap-2">
                  <div className="h-6 bg-slate-200 rounded w-16"></div>
                  <div className="h-6 bg-slate-200 rounded w-16"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredDrafts.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-800 mb-2">No drafts found</h3>
            <p className="text-slate-600 mb-4">
              {searchQuery ? 'Try adjusting your search criteria.' : 'Create your first design draft to get started.'}
            </p>
            {onCreateNew && (
              <Button onClick={onCreateNew} variant="outline">
                Create New Draft
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDrafts.map((draft) => (
            <Card key={draft.id} className="group hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-sm font-medium truncate">
                      {draft.title || 'Untitled Draft'}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Updated {formatDate(draft.updated_at)}
                    </CardDescription>
                  </div>
                  <Badge className={`text-xs ${getStatusColor(draft.status)}`}>
                    {draft.status}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-3">
                {/* Preview */}
                {draft.asset_url && (
                  <div className="aspect-square bg-slate-100 rounded-lg overflow-hidden">
                    <img 
                      src={draft.asset_url} 
                      alt={draft.title || 'Draft preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                
                {/* Prompt excerpt */}
                <p className="text-sm text-slate-600 line-clamp-2">
                  {draft.prompt}
                </p>

                {/* Tags */}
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

                {/* Actions */}
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onLoadDraft?.(draft)}
                    className="flex-1"
                  >
                    <Eye className="h-3 w-3 mr-1" />
                    Open
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingDraft(draft)
                      setIsEditDialogOpen(true)
                    }}
                  >
                    <Edit3 className="h-3 w-3" />
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDuplicateDraft(draft)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                  
                  {draft.status !== 'archived' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleArchiveDraft(draft.id)}
                    >
                      <Archive className="h-3 w-3" />
                    </Button>
                  )}
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteDraft(draft.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Draft Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[525px]">
          <DialogHeader>
            <DialogTitle>Edit Draft</DialogTitle>
            <DialogDescription>
              Update the title, description, and tags for this draft.
            </DialogDescription>
          </DialogHeader>
          
          {editingDraft && (
            <DraftEditForm
              draft={editingDraft}
              onSave={handleSaveDraft}
              onCancel={() => setIsEditDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Draft Edit Form Component
interface DraftEditFormProps {
  draft: Draft
  onSave: (data: Partial<Draft>) => void
  onCancel: () => void
}

const DraftEditForm = ({ draft, onSave, onCancel }: DraftEditFormProps) => {
  const [title, setTitle] = useState(draft.title || '')
  const [description, setDescription] = useState(draft.description || '')
  const [tagsInput, setTagsInput] = useState(draft.tags.join(', '))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const tags = tagsInput
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)

    onSave({
      title: title.trim() || undefined,
      description: description.trim() || undefined,
      tags
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm font-medium text-slate-700">Title</label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter draft title..."
          className="mt-1"
        />
      </div>
      
      <div>
        <label className="text-sm font-medium text-slate-700">Description</label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter draft description..."
          rows={3}
          className="mt-1"
        />
      </div>
      
      <div>
        <label className="text-sm font-medium text-slate-700">Tags</label>
        <Input
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="Enter tags separated by commas..."
          className="mt-1"
        />
        <p className="text-xs text-slate-500 mt-1">
          Separate tags with commas (e.g., minimalist, logo, blue)
        </p>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </DialogFooter>
    </form>
  )
}
