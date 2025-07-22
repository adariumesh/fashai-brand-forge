import React, { useState } from 'react';
import { Search, Filter, Heart, Download, Eye } from 'lucide-react';

interface Design {
  id: string;
  title: string;
  category: string;
  image: string;
  author: string;
  likes: number;
  views: number;
  height: string;
}

const sampleDesigns: Design[] = [
  {
    id: '1',
    title: 'Modern E-commerce Homepage',
    category: 'E-commerce',
    image: 'https://images.pexels.com/photos/196644/pexels-photo-196644.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Sarah Chen',
    likes: 124,
    views: 2847,
    height: 'h-64'
  },
  {
    id: '2',
    title: 'Minimalist Portfolio Layout',
    category: 'Portfolio',
    image: 'https://images.pexels.com/photos/326502/pexels-photo-326502.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Alex Rivera',
    likes: 89,
    views: 1923,
    height: 'h-80'
  },
  {
    id: '3',
    title: 'SaaS Landing Page Design',
    category: 'Landing Page',
    image: 'https://images.pexels.com/photos/270348/pexels-photo-270348.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Jordan Kim',
    likes: 156,
    views: 3421,
    height: 'h-56'
  },
  {
    id: '4',
    title: 'Mobile App Interface',
    category: 'Mobile',
    image: 'https://images.pexels.com/photos/392018/pexels-photo-392018.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Morgan Lee',
    likes: 203,
    views: 4156,
    height: 'h-72'
  },
  {
    id: '5',
    title: 'Dashboard Analytics UI',
    category: 'Dashboard',
    image: 'https://images.pexels.com/photos/590022/pexels-photo-590022.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Taylor Brown',
    likes: 167,
    views: 2934,
    height: 'h-96'
  },
  {
    id: '6',
    title: 'Creative Agency Website',
    category: 'Agency',
    image: 'https://images.pexels.com/photos/574071/pexels-photo-574071.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Casey Davis',
    likes: 98,
    views: 2187,
    height: 'h-60'
  },
  {
    id: '7',
    title: 'Blog Template Design',
    category: 'Blog',
    image: 'https://images.pexels.com/photos/265087/pexels-photo-265087.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Riley Johnson',
    likes: 142,
    views: 3298,
    height: 'h-88'
  },
  {
    id: '8',
    title: 'Restaurant Menu Layout',
    category: 'Restaurant',
    image: 'https://images.pexels.com/photos/616401/pexels-photo-616401.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Avery Wilson',
    likes: 115,
    views: 2654,
    height: 'h-52'
  },
  {
    id: '9',
    title: 'Fashion E-commerce Store',
    category: 'E-commerce',
    image: 'https://images.pexels.com/photos/934070/pexels-photo-934070.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Jamie Parker',
    likes: 189,
    views: 3847,
    height: 'h-76'
  },
  {
    id: '10',
    title: 'Tech Startup Landing',
    category: 'Landing Page',
    image: 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Sam Mitchell',
    likes: 234,
    views: 4521,
    height: 'h-64'
  },
  {
    id: '11',
    title: 'Photography Portfolio',
    category: 'Portfolio',
    image: 'https://images.pexels.com/photos/1779487/pexels-photo-1779487.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Chris Taylor',
    likes: 156,
    views: 2934,
    height: 'h-84'
  },
  {
    id: '12',
    title: 'Fitness App Dashboard',
    category: 'Mobile',
    image: 'https://images.pexels.com/photos/841130/pexels-photo-841130.jpeg?auto=compress&cs=tinysrgb&w=600',
    author: 'Alex Morgan',
    likes: 178,
    views: 3256,
    height: 'h-68'
  }
];

const categories = ['All', 'E-commerce', 'Portfolio', 'Landing Page', 'Mobile', 'Dashboard', 'Agency', 'Blog', 'Restaurant'];

export default function Library() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDesigns, setSelectedDesigns] = useState<Set<string>>(new Set());
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const filteredDesigns = sampleDesigns.filter(design => {
    const matchesSearch = design.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         design.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || design.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleDesignSelect = (designId: string) => {
    const newSelected = new Set(selectedDesigns);
    if (newSelected.has(designId)) {
      newSelected.delete(designId);
    } else {
      newSelected.add(designId);
    }
    setSelectedDesigns(newSelected);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white sticky top-0 z-10 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">Design Library</h1>
              <p className="text-gray-500 text-sm mt-1">Discover and select from your generated designs</p>
            </div>
            {selectedDesigns.size > 0 && (
              <div className="bg-red-50 text-red-700 px-3 py-1.5 rounded-full text-sm font-medium">
                {selectedDesigns.size} design{selectedDesigns.size !== 1 ? 's' : ''} selected
              </div>
            )}
          </div>

          {/* Search and Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search designs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-full focus:ring-2 focus:ring-red-500 focus:border-transparent bg-gray-50 focus:bg-white transition-colors text-sm"
              />
            </div>
            <div className="relative">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-full hover:bg-gray-50 transition-colors text-sm bg-gray-50"
              >
                <Filter className="h-4 w-4" />
                {selectedCategory}
              </button>
              {isFilterOpen && (
                <div className="absolute top-full mt-2 right-0 bg-white border border-gray-100 rounded-xl shadow-lg z-20 min-w-48 py-2">
                  {categories.map((category) => (
                    <button
                      key={category}
                      onClick={() => {
                        setSelectedCategory(category);
                        setIsFilterOpen(false);
                      }}
                      className={`block w-full text-left px-4 py-2 hover:bg-gray-50 text-sm transition-colors ${
                        selectedCategory === category ? 'bg-red-50 text-red-700 font-medium' : 'text-gray-700'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Results Count */}
        <div className="mb-4">
          <p className="text-gray-500 text-sm">
            {filteredDesigns.length} design{filteredDesigns.length !== 1 ? 's' : ''} found
          </p>
        </div>

        {/* Pinterest-style Masonry Grid */}
        <div className="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-4">
          {filteredDesigns.map((design) => (
            <div
              key={design.id}
              className="break-inside-avoid mb-4"
            >
              <div 
                className={`bg-white rounded-2xl overflow-hidden cursor-pointer group transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
                  selectedDesigns.has(design.id) ? 'ring-2 ring-red-500 shadow-lg' : 'shadow-sm'
                }`}
                onClick={() => handleDesignSelect(design.id)}
              >
                <div className="relative overflow-hidden">
                  <div className={`${design.height} bg-gray-100 overflow-hidden`}>
                    <img 
                      src={design.image} 
                      alt={design.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    
                    {/* Selection Indicator */}
                    {selectedDesigns.has(design.id) && (
                      <div className="absolute top-3 right-3 bg-red-500 text-white rounded-full p-1.5">
                        <Heart className="h-3 w-3 fill-current" />
                      </div>
                    )}
                    
                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-end">
                      <div className="w-full p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="flex items-center justify-between">
                          <div className="flex gap-2">
                            <button className="bg-white bg-opacity-90 backdrop-blur-sm p-2 rounded-full hover:bg-opacity-100 transition-colors">
                              <Eye className="h-4 w-4 text-gray-700" />
                            </button>
                            <button className="bg-white bg-opacity-90 backdrop-blur-sm p-2 rounded-full hover:bg-opacity-100 transition-colors">
                              <Download className="h-4 w-4 text-gray-700" />
                            </button>
                          </div>
                          <button className="bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors">
                            <Heart className={`h-4 w-4 ${selectedDesigns.has(design.id) ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="p-3">
                  <div className="mb-2">
                    <h3 className="font-medium text-gray-900 text-sm leading-tight line-clamp-2 group-hover:text-red-600 transition-colors">
                      {design.title}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                    <span className="font-medium text-gray-700">
                      {design.author}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">
                      {design.category}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3" />
                        {design.likes}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {design.views}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredDesigns.length === 0 && (
          <div className="text-center py-16">
            <div className="mx-auto h-16 w-16 text-gray-300">
              <Search className="h-full w-full" />
            </div>
            <h3 className="mt-4 text-lg font-medium text-gray-700">No designs found</h3>
            <p className="mt-2 text-gray-400 text-sm">Try adjusting your search terms or filters.</p>
          </div>
        )}
      </main>
    </div>
  );
}