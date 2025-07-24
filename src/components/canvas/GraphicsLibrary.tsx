// Graphics Library with SVG Icons and Shapes
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Shapes, 
  Search, 
  Star, 
  Heart, 
  Circle, 
  Square, 
  Triangle, 
  ArrowRight,
  Plus,
  Crown,
  Zap,
  Coffee,
  Camera,
  Music,
  Palette,
  Settings,
  Shield,
  Target,
  Trophy,
  Leaf,
  Sun,
  Moon
} from 'lucide-react';

// High-quality SVG shapes and icons
const SHAPE_CATEGORIES = {
  basic: {
    name: 'Basic Shapes',
    items: [
      {
        id: 'circle',
        name: 'Circle',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <circle cx="50" cy="50" r="40" fill="currentColor"/>
        </svg>`,
        icon: Circle
      },
      {
        id: 'square',
        name: 'Square',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="10" width="80" height="80" fill="currentColor"/>
        </svg>`,
        icon: Square
      },
      {
        id: 'triangle',
        name: 'Triangle',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <polygon points="50,10 90,80 10,80" fill="currentColor"/>
        </svg>`,
        icon: Triangle
      },
      {
        id: 'diamond',
        name: 'Diamond',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <polygon points="50,10 90,50 50,90 10,50" fill="currentColor"/>
        </svg>`,
        icon: Star
      },
      {
        id: 'hexagon',
        name: 'Hexagon',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <polygon points="50,5 85,25 85,75 50,95 15,75 15,25" fill="currentColor"/>
        </svg>`,
        icon: Target
      },
      {
        id: 'star',
        name: 'Star',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <polygon points="50,5 61,35 91,35 69,57 78,91 50,75 22,91 31,57 9,35 39,35" fill="currentColor"/>
        </svg>`,
        icon: Star
      }
    ]
  },
  arrows: {
    name: 'Arrows',
    items: [
      {
        id: 'arrow-right',
        name: 'Arrow Right',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <polygon points="10,30 10,70 60,70 60,85 90,50 60,15 60,30" fill="currentColor"/>
        </svg>`,
        icon: ArrowRight
      },
      {
        id: 'arrow-up',
        name: 'Arrow Up',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <polygon points="30,90 70,90 70,40 85,40 50,10 15,40 30,40" fill="currentColor"/>
        </svg>`,
        icon: ArrowRight
      },
      {
        id: 'curved-arrow',
        name: 'Curved Arrow',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M20,80 Q50,20 80,50 L70,60 L85,65 L90,50 L80,40" fill="currentColor"/>
        </svg>`,
        icon: ArrowRight
      }
    ]
  },
  icons: {
    name: 'Icons',
    items: [
      {
        id: 'heart',
        name: 'Heart',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M50,85 C50,85 20,60 20,40 C20,25 30,20 40,25 C45,15 55,15 60,25 C70,20 80,25 80,40 C80,60 50,85 50,85 Z" fill="currentColor"/>
        </svg>`,
        icon: Heart
      },
      {
        id: 'crown',
        name: 'Crown',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M15,70 L85,70 L80,40 L65,55 L50,25 L35,55 L20,40 Z M20,75 L80,75 L80,80 L20,80 Z" fill="currentColor"/>
        </svg>`,
        icon: Crown
      },
      {
        id: 'lightning',
        name: 'Lightning',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <polygon points="35,10 65,10 40,45 60,45 25,90 45,50 30,50" fill="currentColor"/>
        </svg>`,
        icon: Zap
      },
      {
        id: 'trophy',
        name: 'Trophy',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M30,20 L70,20 L70,45 C70,55 60,60 50,60 C40,60 30,55 30,45 Z M20,25 L25,25 L25,35 C25,40 20,40 15,35 L15,30 C15,27 17,25 20,25 Z M75,25 L80,25 C83,25 85,27 85,30 L85,35 C85,40 80,40 75,35 Z M45,65 L55,65 L55,70 L60,70 L60,80 L40,80 L40,70 L45,70 Z" fill="currentColor"/>
        </svg>`,
        icon: Trophy
      },
      {
        id: 'shield',
        name: 'Shield',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M50,10 L20,25 L20,55 C20,75 35,85 50,90 C65,85 80,75 80,55 L80,25 Z" fill="currentColor"/>
        </svg>`,
        icon: Shield
      },
      {
        id: 'leaf',
        name: 'Leaf',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M20,80 Q20,20 50,10 Q80,20 80,50 Q70,70 50,80 Q30,70 20,80 Z M30,50 Q40,30 50,40" fill="currentColor"/>
        </svg>`,
        icon: Leaf
      }
    ]
  },
  decorative: {
    name: 'Decorative',
    items: [
      {
        id: 'burst',
        name: 'Burst',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M50,15 L55,35 L75,30 L60,50 L80,55 L60,70 L75,85 L55,80 L50,95 L45,80 L25,85 L40,70 L20,55 L40,50 L25,30 L45,35 Z" fill="currentColor"/>
        </svg>`,
        icon: Sun
      },
      {
        id: 'flower',
        name: 'Flower',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <g>
            <circle cx="50" cy="30" r="12" fill="currentColor"/>
            <circle cx="70" cy="50" r="12" fill="currentColor"/>
            <circle cx="50" cy="70" r="12" fill="currentColor"/>
            <circle cx="30" cy="50" r="12" fill="currentColor"/>
            <circle cx="50" cy="50" r="8" fill="currentColor"/>
          </g>
        </svg>`,
        icon: Leaf
      },
      {
        id: 'badge',
        name: 'Badge',
        svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <circle cx="50" cy="50" r="35" fill="currentColor"/>
          <circle cx="50" cy="50" r="25" fill="white"/>
          <circle cx="50" cy="50" r="15" fill="currentColor"/>
        </svg>`,
        icon: Target
      }
    ]
  }
};

interface GraphicsLibraryProps {
  onAddGraphic: (svgContent: string, name: string) => void;
}

export const GraphicsLibrary: React.FC<GraphicsLibraryProps> = ({
  onAddGraphic
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedColor, setSelectedColor] = useState('#000000');
  const [activeCategory, setActiveCategory] = useState('basic');

  // Filter items based on search
  const getFilteredItems = (category: keyof typeof SHAPE_CATEGORIES) => {
    return SHAPE_CATEGORIES[category].items.filter(item =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const handleAddGraphic = (item: any) => {
    // Replace currentColor with selected color
    const coloredSVG = item.svg.replace(/currentColor/g, selectedColor);
    onAddGraphic(coloredSVG, item.name);
  };

  const renderGraphicItem = (item: any) => (
    <div
      key={item.id}
      className="group relative bg-white border border-gray-200 rounded-lg p-3 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
      onClick={() => handleAddGraphic(item)}
    >
      {/* SVG Preview */}
      <div 
        className="w-12 h-12 mx-auto mb-2 flex items-center justify-center"
        style={{ color: selectedColor }}
        dangerouslySetInnerHTML={{ __html: item.svg.replace(/currentColor/g, selectedColor) }}
      />
      
      {/* Name */}
      <div className="text-xs text-center text-gray-700 font-medium">
        {item.name}
      </div>
      
      {/* Add button overlay */}
      <div className="absolute inset-0 bg-blue-500 bg-opacity-0 group-hover:bg-opacity-10 rounded-lg flex items-center justify-center transition-all">
        <Plus className="w-6 h-6 text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Shapes className="w-5 h-5 text-gray-600" />
        <h3 className="font-semibold text-gray-900">Graphics</h3>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search graphics..."
          className="pl-10"
        />
      </div>

      {/* Color Picker */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700">Color:</label>
        <input
          type="color"
          value={selectedColor}
          onChange={(e) => setSelectedColor(e.target.value)}
          className="w-8 h-8 border border-gray-300 rounded cursor-pointer"
        />
        <Input
          value={selectedColor}
          onChange={(e) => setSelectedColor(e.target.value)}
          className="flex-1 font-mono text-sm"
          placeholder="#000000"
        />
      </div>

      {/* Categories */}
      <Tabs value={activeCategory} onValueChange={setActiveCategory}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="basic" className="text-xs">Basic</TabsTrigger>
          <TabsTrigger value="icons" className="text-xs">Icons</TabsTrigger>
        </TabsList>
        <TabsList className="grid w-full grid-cols-2 mt-1">
          <TabsTrigger value="arrows" className="text-xs">Arrows</TabsTrigger>
          <TabsTrigger value="decorative" className="text-xs">Decorative</TabsTrigger>
        </TabsList>

        {/* Basic Shapes */}
        <TabsContent value="basic" className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {getFilteredItems('basic').map(renderGraphicItem)}
          </div>
        </TabsContent>

        {/* Icons */}
        <TabsContent value="icons" className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {getFilteredItems('icons').map(renderGraphicItem)}
          </div>
        </TabsContent>

        {/* Arrows */}
        <TabsContent value="arrows" className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {getFilteredItems('arrows').map(renderGraphicItem)}
          </div>
        </TabsContent>

        {/* Decorative */}
        <TabsContent value="decorative" className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {getFilteredItems('decorative').map(renderGraphicItem)}
          </div>
        </TabsContent>
      </Tabs>

      {/* Quick Stats */}
      <Card className="p-3 bg-gray-50">
        <div className="text-xs text-gray-600 text-center">
          {Object.values(SHAPE_CATEGORIES).reduce((total, cat) => total + cat.items.length, 0)} graphics available
        </div>
      </Card>
    </div>
  );
};

export default GraphicsLibrary;