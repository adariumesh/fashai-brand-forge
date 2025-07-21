// PHASE 4: Marketplace Publishing Feature - Commented out for Phase 1
// Phase 1 focuses on core design workflow, marketplace comes in Phase 4
// Uncomment and restore in Phase 4 when creator economy features are implemented

/*
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Store, DollarSign, Users, TrendingUp } from 'lucide-react';

interface PublishButtonProps {
  designId: string;
  designTitle?: string;
  designPrompt?: string;
  assetUrl?: string;
}

export const PublishButton = ({ designId, designTitle, designPrompt, assetUrl }: PublishButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: designTitle || '',
    description: '',
    tags: '',
    category: 'apparel',
    basePrice: '19.99',
    creatorRoyalty: '25'
  });

  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const tagsArray = formData.tags.split(',').map(tag => tag.trim()).filter(Boolean);
      
      const { data, error } = await supabase.functions.invoke('storefront-api/publish', {
        body: {
          designId,
          title: formData.title,
          description: formData.description,
          tags: tagsArray,
          category: formData.category,
          basePrice: parseFloat(formData.basePrice),
          creatorRoyaltyPercent: parseFloat(formData.creatorRoyalty),
          availableProducts: ['basic-tshirt', 'premium-tshirt'],
          featuredProductId: 'basic-tshirt'
        }
      });

      if (error) throw error;

      toast({
        title: "Design Submitted!",
        description: "Your design has been submitted for review. You'll be notified when it's approved for the marketplace.",
      });

      setIsOpen(false);
      setFormData({
        title: '',
        description: '',
        tags: '',
        category: 'apparel',
        basePrice: '19.99',
        creatorRoyalty: '25'
      });

    } catch (error) {
      console.error('Error publishing design:', error);
      toast({
        title: "Publication Error",
        description: "Failed to submit design for publication. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const expectedRevenue = parseFloat(formData.basePrice) * (parseFloat(formData.creatorRoyalty) / 100);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-green-600 hover:bg-green-700 text-white">
          <Store className="h-4 w-4 mr-2" />
          Publish to Marketplace
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center text-xl">
            <Store className="h-5 w-5 mr-2 text-green-600" />
            Publish Design to Marketplace
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          
          {/* Design Preview */}
          {assetUrl && (
            <div className="flex gap-4 p-4 bg-slate-50 rounded-lg">
              <div className="w-24 h-24 bg-white rounded-lg overflow-hidden flex-shrink-0">
                <img src={assetUrl} alt="Design preview" className="w-full h-full object-cover" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-800">Design Preview</h3>
                <p className="text-sm text-slate-600 mt-1">{designPrompt}</p>
              </div>
            </div>
          )}

          {/* Benefits Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <DollarSign className="h-8 w-8 text-green-600 mx-auto mb-2" />
              <h4 className="font-semibold text-green-800">Earn Royalties</h4>
              <p className="text-sm text-green-600">Get paid for every sale</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <Users className="h-8 w-8 text-blue-600 mx-auto mb-2" />
              <h4 className="font-semibold text-blue-800">Reach Customers</h4>
              <p className="text-sm text-blue-600">Global marketplace exposure</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <TrendingUp className="h-8 w-8 text-purple-600 mx-auto mb-2" />
              <h4 className="font-semibold text-purple-800">Passive Income</h4>
              <p className="text-sm text-purple-600">Sell the same design multiple times</p>
            </div>
          </div>

          {/* Publication Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Design Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Give your design a catchy title"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="category">Category</Label>
                <select
                  id="category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                >
                  <option value="apparel">Apparel</option>
                  <option value="accessories">Accessories</option>
                  <option value="home">Home & Living</option>
                  <option value="art">Art Prints</option>
                </select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your design, inspiration, or style..."
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="minimalist, abstract, colorful, retro"
              />
              <p className="text-xs text-slate-500 mt-1">
                Help customers find your design with relevant keywords
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="basePrice">Base Price ($)</Label>
                <Input
                  id="basePrice"
                  type="number"
                  step="0.01"
                  min="5.00"
                  max="99.99"
                  value={formData.basePrice}
                  onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                />
              </div>
              
              <div>
                <Label htmlFor="creatorRoyalty">Your Royalty (%)</Label>
                <Input
                  id="creatorRoyalty"
                  type="number"
                  min="15"
                  max="40"
                  value={formData.creatorRoyalty}
                  onChange={(e) => setFormData({ ...formData, creatorRoyalty: e.target.value })}
                />
              </div>
            </div>

            {/* Revenue Calculation */}
            <div className="p-4 bg-yellow-50 rounded-lg">
              <h4 className="font-semibold text-yellow-800 mb-2">Revenue Breakdown</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Sale Price:</span>
                  <span>${formData.basePrice}</span>
                </div>
                <div className="flex justify-between text-green-600">
                  <span>Your Royalty ({formData.creatorRoyalty}%):</span>
                  <span>${expectedRevenue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Platform Fee (20%):</span>
                  <span>${(parseFloat(formData.basePrice) * 0.20).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Product Cost:</span>
                  <span>${(parseFloat(formData.basePrice) - expectedRevenue - (parseFloat(formData.basePrice) * 0.20)).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Terms and Conditions */}
            <div className="p-4 bg-slate-50 rounded-lg text-sm text-slate-600">
              <h5 className="font-semibold mb-2">Publication Terms:</h5>
              <ul className="space-y-1 list-disc list-inside">
                <li>Designs must be original and not infringe on copyrights</li>
                <li>All designs are subject to content moderation</li>
                <li>Approved designs will appear in the public marketplace</li>
                <li>Royalties are paid monthly for completed orders</li>
                <li>You retain ownership of your original design</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || !formData.title.trim()}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                {loading ? 'Submitting...' : 'Submit for Review'}
              </Button>
            </div>
          </form>

        </div>
      </DialogContent>
    </Dialog>
  );
};
*/

// PHASE 1: Simple Save Button
// Replace marketplace publishing with basic save functionality for Phase 1

import React from 'react';
import { Button } from '@/components/ui/button';
import { Save, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface PublishButtonProps {
  designId: string;
  designTitle?: string;
  designPrompt?: string;
  assetUrl?: string;
  onSave?: () => void;
  onExport?: () => void;
}

export const PublishButton: React.FC<PublishButtonProps> = ({
  designId,
  designTitle,
  onSave,
  onExport
}) => {
  const { toast } = useToast();

  const handleSave = () => {
    // Phase 1: Simple local save
    console.log(`Phase 1: Saving design ${designId} - ${designTitle}`);
    
    if (onSave) {
      onSave();
    }
    
    toast({
      title: "Design Saved",
      description: "Your design has been saved locally"
    });
  };

  const handleExport = () => {
    if (onExport) {
      onExport();
    }
  };

  return (
    <div className="flex gap-2">
      <Button onClick={handleSave} variant="outline">
        <Save className="w-4 h-4 mr-2" />
        Save Design
      </Button>
      <Button onClick={handleExport}>
        <Download className="w-4 h-4 mr-2" />
        Export
      </Button>
    </div>
  );
};