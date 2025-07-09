import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { supabase } from '@/integrations/supabase/client';
import { 
  Search, 
  Filter, 
  X, 
  ChevronDown, 
  ChevronUp, 
  Star, 
  DollarSign,
  Tag,
  Grid,
  Palette,
  User,
  Calendar,
  TrendingUp,
  Eye,
  Heart,
  ShoppingCart
} from 'lucide-react';

interface SearchFilters {
  query: string;
  category: string;
  tags: string[];
  priceRange: [number, number];
  colors: string[];
  styles: string[];
  rating: number;
  sortBy: string;
  createdAfter?: string;
  createdBefore?: string;
  onlyFeatured: boolean;
  onlyTrending: boolean;
  minViews: number;
  minLikes: number;
  minPurchases: number;
  creators: string[];
}

interface Facets {
  categories: string[];
  tags: Array<{ tag: string; count: number }>;
  priceRanges: Array<{ label: string; min: number; max: number; count: number }>;
  totalDesigns: number;
}

interface AdvancedSearchPanelProps {
  onSearch: (filters: SearchFilters) => void;
  onClear: () => void;
  isLoading: boolean;
  resultsCount: number;
  isVisible: boolean;
  onToggle: () => void;
}

const defaultFilters: SearchFilters = {
  query: '',
  category: 'all',
  tags: [],
  priceRange: [0, 100],
  colors: [],
  styles: [],
  rating: 0,
  sortBy: 'relevance',
  onlyFeatured: false,
  onlyTrending: false,
  minViews: 0,
  minLikes: 0,
  minPurchases: 0,
  creators: []
};

export const AdvancedSearchPanel: React.FC<AdvancedSearchPanelProps> = ({
  onSearch,
  onClear,
  isLoading,
  resultsCount,
  isVisible,
  onToggle
}) => {
  const [filters, setFilters] = useState<SearchFilters>(defaultFilters);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['basic', 'price', 'popularity']));
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    loadFacets();
  }, []);

  useEffect(() => {
    if (filters.query.length >= 2) {
      loadSearchSuggestions();
    } else {
      setSearchSuggestions([]);
      setShowSuggestions(false);
    }
  }, [filters.query]);

  const loadFacets = async () => {
    try {
      const response = await fetch('/api/v1/advanced-marketplace-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'faceted-search',
          filters: {}
        })
      });

      if (!response.ok) throw new Error('Failed to load facets');
      
      const data = await response.json();
      if (data.success) {
        setFacets(data.facets);
      }
    } catch (error) {
      console.error('Error loading facets:', error);
    }
  };

  const loadSearchSuggestions = async () => {
    try {
      const response = await fetch('/api/v1/advanced-marketplace-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'autocomplete',
          filters: { query: filters.query, limit: 6 }
        })
      });

      if (!response.ok) throw new Error('Failed to load suggestions');
      
      const data = await response.json();
      if (data.success) {
        setSearchSuggestions(data.suggestions);
        setShowSuggestions(data.suggestions.length > 0);
      }
    } catch (error) {
      console.error('Error loading suggestions:', error);
    }
  };

  const updateFilter = (key: keyof SearchFilters, value: unknown) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const toggleTag = (tag: string) => {
    setFilters(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const toggleColor = (color: string) => {
    setFilters(prev => ({
      ...prev,
      colors: prev.colors.includes(color)
        ? prev.colors.filter(c => c !== color)
        : [...prev.colors, color]
    }));
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => {
      const newSections = new Set(prev);
      if (newSections.has(section)) {
        newSections.delete(section);
      } else {
        newSections.add(section);
      }
      return newSections;
    });
  };

  const handleSearch = () => {
    onSearch(filters);
  };

  const handleClear = () => {
    setFilters(defaultFilters);
    onClear();
  };

  const handleSuggestionClick = (suggestion: string) => {
    setFilters(prev => ({ ...prev, query: suggestion }));
    setShowSuggestions(false);
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.query) count++;
    if (filters.category !== 'all') count++;
    if (filters.tags.length > 0) count++;
    if (filters.priceRange[0] > 0 || filters.priceRange[1] < 100) count++;
    if (filters.colors.length > 0) count++;
    if (filters.styles.length > 0) count++;
    if (filters.rating > 0) count++;
    if (filters.onlyFeatured) count++;
    if (filters.onlyTrending) count++;
    if (filters.minViews > 0) count++;
    if (filters.minLikes > 0) count++;
    if (filters.minPurchases > 0) count++;
    return count;
  };

  const availableColors = [
    { name: 'Red', value: 'red', color: '#ef4444' },
    { name: 'Blue', value: 'blue', color: '#3b82f6' },
    { name: 'Green', value: 'green', color: '#10b981' },
    { name: 'Yellow', value: 'yellow', color: '#f59e0b' },
    { name: 'Purple', value: 'purple', color: '#8b5cf6' },
    { name: 'Orange', value: 'orange', color: '#f97316' },
    { name: 'Pink', value: 'pink', color: '#ec4899' },
    { name: 'Black', value: 'black', color: '#1f2937' },
    { name: 'White', value: 'white', color: '#f9fafb' },
    { name: 'Gray', value: 'gray', color: '#6b7280' }
  ];

  const sortOptions = [
    { value: 'relevance', label: 'Relevance', icon: <Search className="w-4 h-4" /> },
    { value: 'popular', label: 'Most Popular', icon: <TrendingUp className="w-4 h-4" /> },
    { value: 'newest', label: 'Newest', icon: <Calendar className="w-4 h-4" /> },
    { value: 'price_asc', label: 'Price: Low to High', icon: <DollarSign className="w-4 h-4" /> },
    { value: 'price_desc', label: 'Price: High to Low', icon: <DollarSign className="w-4 h-4" /> },
    { value: 'trending', label: 'Trending', icon: <TrendingUp className="w-4 h-4" /> }
  ];

  if (!isVisible) {
    return (
      <Button
        onClick={onToggle}
        variant="outline"
        className="flex items-center gap-2"
      >
        <Filter className="w-4 h-4" />
        Advanced Search
        {getActiveFiltersCount() > 0 && (
          <Badge variant="secondary" className="ml-1">
            {getActiveFiltersCount()}
          </Badge>
        )}
      </Button>
    );
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Advanced Search
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className="p-1"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        {resultsCount > 0 && (
          <p className="text-sm text-gray-600">
            {resultsCount.toLocaleString()} results found
          </p>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Search Query */}
        <div className="space-y-2">
          <Label htmlFor="search-query">Search Terms</Label>
          <div className="relative">
            <Input
              id="search-query"
              placeholder="Enter search terms..."
              value={filters.query}
              onChange={(e) => updateFilter('query', e.target.value)}
              className="pr-10"
            />
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            
            {showSuggestions && searchSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 bg-white border rounded-md shadow-lg z-50 mt-1">
                {searchSuggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="w-full px-3 py-2 text-left hover:bg-gray-100 first:rounded-t-md last:rounded-b-md"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Category Filter */}
        <div className="space-y-2">
          <Label>Category</Label>
          <Select value={filters.category} onValueChange={(value) => updateFilter('category', value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {facets?.categories?.map(category => (
                <SelectItem key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Sort By */}
        <div className="space-y-2">
          <Label>Sort By</Label>
          <Select value={filters.sortBy} onValueChange={(value) => updateFilter('sortBy', value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select sort option" />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  <div className="flex items-center gap-2">
                    {option.icon}
                    {option.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Price Range */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Price Range</Label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleSection('price')}
            >
              {expandedSections.has('price') ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          </div>
          
          {expandedSections.has('price') && (
            <div className="space-y-3">
              <div className="px-3">
                <Slider
                  value={filters.priceRange}
                  onValueChange={(value) => updateFilter('priceRange', value)}
                  max={100}
                  min={0}
                  step={5}
                  className="w-full"
                />
              </div>
              <div className="flex items-center justify-between text-sm text-gray-600">
                <span>${filters.priceRange[0]}</span>
                <span>${filters.priceRange[1]}</span>
              </div>
              
              {facets?.priceRanges && (
                <div className="space-y-2">
                  {facets.priceRanges.map((range, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <button
                        onClick={() => updateFilter('priceRange', [range.min, range.max])}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        {range.label}
                      </button>
                      <span className="text-xs text-gray-500">({range.count})</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tags */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Popular Tags</Label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleSection('tags')}
            >
              {expandedSections.has('tags') ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          </div>
          
          {expandedSections.has('tags') && (
            <div className="space-y-2">
              {filters.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {filters.tags.map(tag => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() => toggleTag(tag)}
                    >
                      {tag}
                      <X className="w-3 h-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              )}
              
              <div className="max-h-32 overflow-y-auto space-y-1">
                {facets?.tags?.map(({ tag, count }) => (
                  <div key={tag} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`tag-${tag}`}
                        checked={filters.tags.includes(tag)}
                        onCheckedChange={() => toggleTag(tag)}
                      />
                      <label
                        htmlFor={`tag-${tag}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                      >
                        {tag}
                      </label>
                    </div>
                    <span className="text-xs text-gray-500">({count})</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Colors */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Colors</Label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleSection('colors')}
            >
              {expandedSections.has('colors') ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          </div>
          
          {expandedSections.has('colors') && (
            <div className="grid grid-cols-5 gap-2">
              {availableColors.map(color => (
                <button
                  key={color.value}
                  onClick={() => toggleColor(color.value)}
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${
                    filters.colors.includes(color.value) ? 'border-blue-500' : 'border-gray-300'
                  }`}
                  style={{ backgroundColor: color.color }}
                  title={color.name}
                >
                  {filters.colors.includes(color.value) && (
                    <span className="text-white text-xs">✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Rating */}
        <div className="space-y-2">
          <Label>Minimum Rating</Label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map(rating => (
              <button
                key={rating}
                onClick={() => updateFilter('rating', rating === filters.rating ? 0 : rating)}
                className={`p-1 rounded ${
                  filters.rating >= rating ? 'text-yellow-500' : 'text-gray-300'
                }`}
              >
                <Star className="w-4 h-4 fill-current" />
              </button>
            ))}
            <span className="text-sm text-gray-600 ml-2">
              {filters.rating > 0 ? `${filters.rating}+ stars` : 'Any rating'}
            </span>
          </div>
        </div>

        {/* Popularity Filters */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Popularity</Label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleSection('popularity')}
            >
              {expandedSections.has('popularity') ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          </div>
          
          {expandedSections.has('popularity') && (
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="featured"
                  checked={filters.onlyFeatured}
                  onCheckedChange={(checked) => updateFilter('onlyFeatured', checked)}
                />
                <label htmlFor="featured" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
                  Featured designs only
                </label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="trending"
                  checked={filters.onlyTrending}
                  onCheckedChange={(checked) => updateFilter('onlyTrending', checked)}
                />
                <label htmlFor="trending" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
                  Trending designs only
                </label>
              </div>
              
              <div className="space-y-2">
                <Label className="text-xs">Minimum Views</Label>
                <Input
                  type="number"
                  value={filters.minViews}
                  onChange={(e) => updateFilter('minViews', parseInt(e.target.value) || 0)}
                  placeholder="0"
                  className="text-sm"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-xs">Minimum Likes</Label>
                <Input
                  type="number"
                  value={filters.minLikes}
                  onChange={(e) => updateFilter('minLikes', parseInt(e.target.value) || 0)}
                  placeholder="0"
                  className="text-sm"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-xs">Minimum Purchases</Label>
                <Input
                  type="number"
                  value={filters.minPurchases}
                  onChange={(e) => updateFilter('minPurchases', parseInt(e.target.value) || 0)}
                  placeholder="0"
                  className="text-sm"
                />
              </div>
            </div>
          )}
        </div>

        <Separator />

        {/* Action Buttons */}
        <div className="flex flex-col gap-2">
          <Button
            onClick={handleSearch}
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? 'Searching...' : 'Search'}
          </Button>
          
          <Button
            onClick={handleClear}
            variant="outline"
            className="w-full"
          >
            Clear All Filters
          </Button>
        </div>

        {/* Active Filters Summary */}
        {getActiveFiltersCount() > 0 && (
          <div className="text-xs text-gray-500 text-center">
            {getActiveFiltersCount()} active filter{getActiveFiltersCount() !== 1 ? 's' : ''}
          </div>
        )}
      </CardContent>
    </Card>
  );
};