import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Canvas, Object as FabricObject, Path, Rect, Circle, Triangle, Polygon } from 'fabric';
import { useToast } from '@/hooks/use-toast';
import { 
  Square,
  Circle as CircleIcon,
  Triangle as TriangleIcon,
  Star,
  Heart,
  Diamond,
  Hexagon,
  Pentagon,
  Octagon,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
  ArrowUpLeft,
  ArrowDownRight,
  ArrowDownLeft,
  Minus,
  Plus,
  X,
  Check,
  AlertTriangle,
  Info,
  Play,
  Pause,
  Stop,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  Search,
  Download,
  Upload,
  Settings,
  User,
  Users,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  Globe,
  Wifi,
  Battery,
  Zap,
  Shield,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Share,
  Bookmark,
  Tag,
  Flag,
  Award,
  Trophy,
  Crown,
  Gift,
  ShoppingCart,
  CreditCard,
  DollarSign,
  TrendingUp,
  TrendingDown,
  BarChart,
  PieChart,
  Activity,
  Target,
  Crosshair,
  Navigation,
  Map,
  Camera,
  Image,
  Film,
  Music,
  Headphones,
  Mic,
  Speaker,
  Monitor,
  Smartphone,
  Tablet,
  Laptop,
  Printer,
  HardDrive,
  Server,
  Database,
  Cpu,
  MemoryStick,
  Wifi as WifiIcon,
  Bluetooth,
  Palette,
  Brush,
  Pen,
  PenTool,
  Edit,
  Copy,
  Scissors,
  Layers,
  Grid,
  Move,
  RotateCw,
  Flip,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  RefreshCw,
  Home,
  Building,
  Store,
  Factory,
  School,
  Hospital,
  Church,
  Plane,
  Car,
  Truck,
  Bus,
  Train,
  Ship,
  Bike,
  Scooter,
  Fuel,
  ParkingCircle,
  Utensils,
  Coffee,
  Pizza,
  Apple,
  Grape,
  Cherry,
  Cake,
  IceCream,
  Sandwich,
  Wine,
  Beer,
  GlassWater,
  TreePine,
  Flower,
  Leaf,
  Sun,
  Moon,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Rainbow,
  Snowflake,
  Droplets,
  Wind,
  Thermometer,
  Umbrella,
  Mountain,
  Waves,
  Sunrise,
  Sunset
} from 'lucide-react';

interface ShapeLibraryProps {
  canvas: Canvas | null;
  onShapeAdd?: (shape: FabricObject) => void;
}

interface ShapeDefinition {
  id: string;
  name: string;
  category: string;
  icon: React.ReactNode;
  path?: string;
  type: 'basic' | 'icon' | 'custom' | 'arrow' | 'symbol';
  preview?: string;
  color?: string;
  size?: { width: number; height: number };
}

interface ElementCategory {
  id: string;
  name: string;
  description: string;
  shapes: ShapeDefinition[];
}

export const ShapeLibrary: React.FC<ShapeLibraryProps> = ({
  canvas,
  onShapeAdd
}) => {
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('basic');
  const [shapeColor, setShapeColor] = useState('#3b82f6');
  const [strokeColor, setStrokeColor] = useState('#000000');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [fillEnabled, setFillEnabled] = useState(true);
  const [strokeEnabled, setStrokeEnabled] = useState(true);

  // Define shape categories and elements
  const shapeCategories: ElementCategory[] = [
    {
      id: 'basic',
      name: 'Basic Shapes',
      description: 'Fundamental geometric shapes',
      shapes: [
        {
          id: 'rectangle',
          name: 'Rectangle',
          category: 'basic',
          icon: <Square className="w-6 h-6" />,
          type: 'basic'
        },
        {
          id: 'circle',
          name: 'Circle',
          category: 'basic',
          icon: <CircleIcon className="w-6 h-6" />,
          type: 'basic'
        },
        {
          id: 'triangle',
          name: 'Triangle',
          category: 'basic',
          icon: <TriangleIcon className="w-6 h-6" />,
          type: 'basic'
        },
        {
          id: 'star',
          name: 'Star',
          category: 'basic',
          icon: <Star className="w-6 h-6" />,
          type: 'custom'
        },
        {
          id: 'heart',
          name: 'Heart',
          category: 'basic',
          icon: <Heart className="w-6 h-6" />,
          type: 'custom',
          path: 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z'
        },
        {
          id: 'diamond',
          name: 'Diamond',
          category: 'basic',
          icon: <Diamond className="w-6 h-6" />,
          type: 'custom'
        },
        {
          id: 'hexagon',
          name: 'Hexagon',
          category: 'basic',
          icon: <Hexagon className="w-6 h-6" />,
          type: 'custom'
        },
        {
          id: 'pentagon',
          name: 'Pentagon',
          category: 'basic',
          icon: <Pentagon className="w-6 h-6" />,
          type: 'custom'
        }
      ]
    },
    {
      id: 'arrows',
      name: 'Arrows & Directions',
      description: 'Directional arrows and pointers',
      shapes: [
        {
          id: 'arrow-right',
          name: 'Arrow Right',
          category: 'arrows',
          icon: <ArrowRight className="w-6 h-6" />,
          type: 'arrow'
        },
        {
          id: 'arrow-left',
          name: 'Arrow Left',
          category: 'arrows',
          icon: <ArrowLeft className="w-6 h-6" />,
          type: 'arrow'
        },
        {
          id: 'arrow-up',
          name: 'Arrow Up',
          category: 'arrows',
          icon: <ArrowUp className="w-6 h-6" />,
          type: 'arrow'
        },
        {
          id: 'arrow-down',
          name: 'Arrow Down',
          category: 'arrows',
          icon: <ArrowDown className="w-6 h-6" />,
          type: 'arrow'
        },
        {
          id: 'arrow-up-right',
          name: 'Arrow Up Right',
          category: 'arrows',
          icon: <ArrowUpRight className="w-6 h-6" />,
          type: 'arrow'
        },
        {
          id: 'arrow-up-left',
          name: 'Arrow Up Left',
          category: 'arrows',
          icon: <ArrowUpLeft className="w-6 h-6" />,
          type: 'arrow'
        },
        {
          id: 'arrow-down-right',
          name: 'Arrow Down Right',
          category: 'arrows',
          icon: <ArrowDownRight className="w-6 h-6" />,
          type: 'arrow'
        },
        {
          id: 'arrow-down-left',
          name: 'Arrow Down Left',
          category: 'arrows',
          icon: <ArrowDownLeft className="w-6 h-6" />,
          type: 'arrow'
        }
      ]
    },
    {
      id: 'symbols',
      name: 'Symbols & Signs',
      description: 'Common symbols and signs',
      shapes: [
        {
          id: 'plus',
          name: 'Plus',
          category: 'symbols',
          icon: <Plus className="w-6 h-6" />,
          type: 'symbol'
        },
        {
          id: 'minus',
          name: 'Minus',
          category: 'symbols',
          icon: <Minus className="w-6 h-6" />,
          type: 'symbol'
        },
        {
          id: 'x',
          name: 'X / Close',
          category: 'symbols',
          icon: <X className="w-6 h-6" />,
          type: 'symbol'
        },
        {
          id: 'check',
          name: 'Checkmark',
          category: 'symbols',
          icon: <Check className="w-6 h-6" />,
          type: 'symbol'
        },
        {
          id: 'warning',
          name: 'Warning',
          category: 'symbols',
          icon: <AlertTriangle className="w-6 h-6" />,
          type: 'symbol'
        },
        {
          id: 'info',
          name: 'Information',
          category: 'symbols',
          icon: <Info className="w-6 h-6" />,
          type: 'symbol'
        },
        {
          id: 'crown',
          name: 'Crown',
          category: 'symbols',
          icon: <Crown className="w-6 h-6" />,
          type: 'symbol'
        },
        {
          id: 'trophy',
          name: 'Trophy',
          category: 'symbols',
          icon: <Trophy className="w-6 h-6" />,
          type: 'symbol'
        }
      ]
    },
    {
      id: 'interface',
      name: 'Interface Icons',
      description: 'User interface elements',
      shapes: [
        {
          id: 'play',
          name: 'Play',
          category: 'interface',
          icon: <Play className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'pause',
          name: 'Pause',
          category: 'interface',
          icon: <Pause className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'stop',
          name: 'Stop',
          category: 'interface',
          icon: <Stop className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'settings',
          name: 'Settings',
          category: 'interface',
          icon: <Settings className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'search',
          name: 'Search',
          category: 'interface',
          icon: <Search className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'download',
          name: 'Download',
          category: 'interface',
          icon: <Download className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'upload',
          name: 'Upload',
          category: 'interface',
          icon: <Upload className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'lock',
          name: 'Lock',
          category: 'interface',
          icon: <Lock className="w-6 h-6" />,
          type: 'icon'
        }
      ]
    },
    {
      id: 'social',
      name: 'Social & Communication',
      description: 'Social media and communication icons',
      shapes: [
        {
          id: 'user',
          name: 'User',
          category: 'social',
          icon: <User className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'users',
          name: 'Users',
          category: 'social',
          icon: <Users className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'mail',
          name: 'Mail',
          category: 'social',
          icon: <Mail className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'phone',
          name: 'Phone',
          category: 'social',
          icon: <Phone className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'message-circle',
          name: 'Message',
          category: 'social',
          icon: <MessageCircle className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'share',
          name: 'Share',
          category: 'social',
          icon: <Share className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'thumbs-up',
          name: 'Thumbs Up',
          category: 'social',
          icon: <ThumbsUp className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'thumbs-down',
          name: 'Thumbs Down',
          category: 'social',
          icon: <ThumbsDown className="w-6 h-6" />,
          type: 'icon'
        }
      ]
    },
    {
      id: 'business',
      name: 'Business & Finance',
      description: 'Business and financial icons',
      shapes: [
        {
          id: 'shopping-cart',
          name: 'Shopping Cart',
          category: 'business',
          icon: <ShoppingCart className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'credit-card',
          name: 'Credit Card',
          category: 'business',
          icon: <CreditCard className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'dollar-sign',
          name: 'Dollar Sign',
          category: 'business',
          icon: <DollarSign className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'trending-up',
          name: 'Trending Up',
          category: 'business',
          icon: <TrendingUp className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'trending-down',
          name: 'Trending Down',
          category: 'business',
          icon: <TrendingDown className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'bar-chart',
          name: 'Bar Chart',
          category: 'business',
          icon: <BarChart className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'pie-chart',
          name: 'Pie Chart',
          category: 'business',
          icon: <PieChart className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'target',
          name: 'Target',
          category: 'business',
          icon: <Target className="w-6 h-6" />,
          type: 'icon'
        }
      ]
    },
    {
      id: 'nature',
      name: 'Nature & Weather',
      description: 'Natural elements and weather icons',
      shapes: [
        {
          id: 'sun',
          name: 'Sun',
          category: 'nature',
          icon: <Sun className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'moon',
          name: 'Moon',
          category: 'nature',
          icon: <Moon className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'cloud',
          name: 'Cloud',
          category: 'nature',
          icon: <Cloud className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'cloud-rain',
          name: 'Rain',
          category: 'nature',
          icon: <CloudRain className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'snowflake',
          name: 'Snowflake',
          category: 'nature',
          icon: <Snowflake className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'tree',
          name: 'Tree',
          category: 'nature',
          icon: <TreePine className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'flower',
          name: 'Flower',
          category: 'nature',
          icon: <Flower className="w-6 h-6" />,
          type: 'icon'
        },
        {
          id: 'leaf',
          name: 'Leaf',
          category: 'nature',
          icon: <Leaf className="w-6 h-6" />,
          type: 'icon'
        }
      ]
    }
  ];

  // Get current category shapes
  const currentCategoryShapes = shapeCategories.find(cat => cat.id === selectedCategory)?.shapes || [];
  
  // Filter shapes based on search query
  const filteredShapes = currentCategoryShapes.filter(shape =>
    shape.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addShapeToCanvas = (shapeDef: ShapeDefinition) => {
    if (!canvas) return;

    let shape: FabricObject;
    const centerX = canvas.getWidth() / 2;
    const centerY = canvas.getHeight() / 2;
    const baseStyle = {
      left: centerX,
      top: centerY,
      fill: fillEnabled ? shapeColor : 'transparent',
      stroke: strokeEnabled ? strokeColor : undefined,
      strokeWidth: strokeEnabled ? strokeWidth : 0,
      originX: 'center' as const,
      originY: 'center' as const
    };

    switch (shapeDef.type) {
      case 'basic':
        shape = createBasicShape(shapeDef.id, baseStyle);
        break;
      case 'custom':
        shape = createCustomShape(shapeDef.id, baseStyle);
        break;
      case 'arrow':
        shape = createArrowShape(shapeDef.id, baseStyle);
        break;
      case 'symbol':
      case 'icon':
        shape = createIconShape(shapeDef.id, baseStyle);
        break;
      default:
        shape = createBasicShape('rectangle', baseStyle);
    }

    canvas.add(shape);
    canvas.setActiveObject(shape);
    canvas.renderAll();

    if (onShapeAdd) {
      onShapeAdd(shape);
    }

    toast({
      title: "Shape Added",
      description: `${shapeDef.name} has been added to the canvas`,
      duration: 2000
    });
  };

  const createBasicShape = (shapeId: string, style: Record<string, unknown>): FabricObject => {
    switch (shapeId) {
      case 'rectangle':
        return new Rect({
          ...style,
          width: 100,
          height: 60
        });
      case 'circle':
        return new Circle({
          ...style,
          radius: 40
        });
      case 'triangle':
        return new Triangle({
          ...style,
          width: 80,
          height: 80
        });
      default:
        return new Rect({ ...style, width: 100, height: 60 });
    }
  };

  const createCustomShape = (shapeId: string, style: Record<string, unknown>): FabricObject => {
    let pathData: string;
    
    switch (shapeId) {
      case 'star':
        pathData = createStarPath(40, 20, 5);
        break;
      case 'heart':
        pathData = 'M12,21.35l-1.45-1.32C5.4,15.36,2,12.28,2,8.5 C2,5.42,4.42,3,7.5,3c1.74,0,3.41,0.81,4.5,2.09C13.09,3.81,14.76,3,16.5,3 C19.58,3,22,5.42,22,8.5c0,3.78-3.4,6.86-8.55,11.54L12,21.35z';
        break;
      case 'diamond':
        pathData = 'M12 2 L22 12 L12 22 L2 12 Z';
        break;
      case 'hexagon':
        pathData = createPolygonPath(40, 6);
        break;
      case 'pentagon':
        pathData = createPolygonPath(40, 5);
        break;
      default:
        pathData = 'M0 0 L50 0 L50 50 L0 50 Z';
    }

    return new Path(pathData, {
      ...style,
      scaleX: 2,
      scaleY: 2
    });
  };

  const createArrowShape = (shapeId: string, style: Record<string, unknown>): FabricObject => {
    let pathData: string;
    
    switch (shapeId) {
      case 'arrow-right':
        pathData = 'M5 12 L15 12 M12 9 L15 12 L12 15';
        break;
      case 'arrow-left':
        pathData = 'M19 12 L9 12 M12 15 L9 12 L12 9';
        break;
      case 'arrow-up':
        pathData = 'M12 19 L12 9 M15 12 L12 9 L9 12';
        break;
      case 'arrow-down':
        pathData = 'M12 5 L12 15 M9 12 L12 15 L15 12';
        break;
      case 'arrow-up-right':
        pathData = 'M7 17 L17 7 M10 7 L17 7 L17 14';
        break;
      case 'arrow-up-left':
        pathData = 'M17 17 L7 7 M14 7 L7 7 L7 14';
        break;
      case 'arrow-down-right':
        pathData = 'M7 7 L17 17 M10 17 L17 17 L17 10';
        break;
      case 'arrow-down-left':
        pathData = 'M17 7 L7 17 M14 17 L7 17 L7 10';
        break;
      default:
        pathData = 'M5 12 L15 12 M12 9 L15 12 L12 15';
    }

    return new Path(pathData, {
      ...style,
      fill: 'transparent',
      stroke: strokeColor,
      strokeWidth: strokeWidth + 1,
      strokeLineCap: 'round',
      strokeLineJoin: 'round',
      scaleX: 3,
      scaleY: 3
    });
  };

  const createIconShape = (shapeId: string, style: Record<string, unknown>): FabricObject => {
    // For simplicity, create basic representations of icons
    // In a real implementation, you'd use actual SVG paths
    let pathData: string;
    
    switch (shapeId) {
      case 'plus':
        pathData = 'M12 5 L12 19 M5 12 L19 12';
        break;
      case 'minus':
        pathData = 'M5 12 L19 12';
        break;
      case 'x':
        pathData = 'M18 6 L6 18 M6 6 L18 18';
        break;
      case 'check':
        pathData = 'M20 6 L9 17 L4 12';
        break;
      default:
        // Create a simple circle as default icon representation
        return new Circle({
          ...style,
          radius: 20,
          fill: 'transparent',
          stroke: strokeColor,
          strokeWidth: 2
        });
    }

    return new Path(pathData, {
      ...style,
      fill: 'transparent',
      stroke: strokeColor,
      strokeWidth: strokeWidth,
      strokeLineCap: 'round',
      strokeLineJoin: 'round',
      scaleX: 2,
      scaleY: 2
    });
  };

  const createStarPath = (outerRadius: number, innerRadius: number, points: number): string => {
    const angle = Math.PI / points;
    let path = '';
    
    for (let i = 0; i < 2 * points; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const x = radius * Math.cos(i * angle - Math.PI / 2);
      const y = radius * Math.sin(i * angle - Math.PI / 2);
      path += (i === 0 ? 'M' : 'L') + x + ',' + y;
    }
    return path + 'Z';
  };

  const createPolygonPath = (radius: number, sides: number): string => {
    const angle = (2 * Math.PI) / sides;
    let path = '';
    
    for (let i = 0; i < sides; i++) {
      const x = radius * Math.cos(i * angle - Math.PI / 2);
      const y = radius * Math.sin(i * angle - Math.PI / 2);
      path += (i === 0 ? 'M' : 'L') + x + ',' + y;
    }
    return path + 'Z';
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Layers className="w-5 h-5" />
          Shape Library
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search and Category Selection */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search shapes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {shapeCategories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Style Controls */}
        <Tabs defaultValue="appearance" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="appearance">Style</TabsTrigger>
            <TabsTrigger value="library">Library</TabsTrigger>
          </TabsList>

          <TabsContent value="appearance" className="space-y-4">
            {/* Fill Color */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">Fill</label>
                <Button
                  variant={fillEnabled ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFillEnabled(!fillEnabled)}
                >
                  {fillEnabled ? 'On' : 'Off'}
                </Button>
              </div>
              {fillEnabled && (
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={shapeColor}
                    onChange={(e) => setShapeColor(e.target.value)}
                    className="w-12 h-8 rounded border"
                  />
                  <Input
                    type="text"
                    value={shapeColor}
                    onChange={(e) => setShapeColor(e.target.value)}
                    className="flex-1"
                  />
                </div>
              )}
            </div>

            {/* Stroke */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">Stroke</label>
                <Button
                  variant={strokeEnabled ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStrokeEnabled(!strokeEnabled)}
                >
                  {strokeEnabled ? 'On' : 'Off'}
                </Button>
              </div>
              {strokeEnabled && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={strokeColor}
                      onChange={(e) => setStrokeColor(e.target.value)}
                      className="w-12 h-8 rounded border"
                    />
                    <Input
                      type="text"
                      value={strokeColor}
                      onChange={(e) => setStrokeColor(e.target.value)}
                      className="flex-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600 mb-1 block">
                      Width: {strokeWidth}px
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={strokeWidth}
                      onChange={(e) => setStrokeWidth(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="library" className="space-y-4">
            {/* Category Info */}
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <h3 className="font-medium text-gray-900">
                {shapeCategories.find(cat => cat.id === selectedCategory)?.name}
              </h3>
              <p className="text-sm text-gray-600">
                {shapeCategories.find(cat => cat.id === selectedCategory)?.description}
              </p>
              <Badge variant="outline" className="mt-2">
                {filteredShapes.length} shapes
              </Badge>
            </div>

            {/* Shape Grid */}
            <div className="grid grid-cols-3 gap-3 max-h-80 overflow-y-auto">
              {filteredShapes.map((shape) => (
                <Button
                  key={shape.id}
                  variant="outline"
                  className="h-16 flex flex-col items-center gap-1 hover:bg-blue-50 hover:border-blue-300"
                  onClick={() => addShapeToCanvas(shape)}
                >
                  <div className="text-blue-600">
                    {shape.icon}
                  </div>
                  <span className="text-xs font-medium truncate w-full">
                    {shape.name}
                  </span>
                </Button>
              ))}
            </div>

            {filteredShapes.length === 0 && (
              <div className="text-center py-8">
                <Search className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600">No shapes found</p>
                <p className="text-sm text-gray-500">Try a different search term or category</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
