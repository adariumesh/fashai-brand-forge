import { Product, ColorVariant } from '../types';

// TODO: Replace with Printify API integration
// Future implementation: Fetch products from Printify API
// API endpoint: GET https://api.printify.com/v1/catalog/blueprints.json
// Documentation: https://developers.printify.com/#get-all-blueprints

// Color variants for different product types
const tshirtColors: ColorVariant[] = [
  { id: 'white', name: 'White', hex: '#FFFFFF', available: true },
  { id: 'black', name: 'Black', hex: '#000000', available: true },
  { id: 'gray', name: 'Sport Grey', hex: '#8C8C8C', available: true },
  { id: 'navy', name: 'Navy', hex: '#1F2937', available: true },
  { id: 'red', name: 'Red', hex: '#DC2626', available: true },
  { id: 'blue', name: 'Royal Blue', hex: '#2563EB', available: true },
  { id: 'green', name: 'Forest Green', hex: '#059669', available: true },
  { id: 'purple', name: 'Purple', hex: '#7C3AED', available: true },
  { id: 'yellow', name: 'Gold', hex: '#D97706', available: true },
  { id: 'pink', name: 'Light Pink', hex: '#EC4899', available: true },
  { id: 'orange', name: 'Orange', hex: '#EA580C', available: false },
  { id: 'brown', name: 'Dark Chocolate', hex: '#92400E', available: true }
];

const mugColors: ColorVariant[] = [
  { id: 'white', name: 'White', hex: '#FFFFFF', available: true },
  { id: 'black', name: 'Black', hex: '#000000', available: true },
  { id: 'blue', name: 'Blue', hex: '#2563EB', available: true },
  { id: 'red', name: 'Red', hex: '#DC2626', available: true },
  { id: 'green', name: 'Green', hex: '#059669', available: false }
];

const hoodieColors: ColorVariant[] = [
  { id: 'black', name: 'Black', hex: '#000000', available: true },
  { id: 'gray', name: 'Dark Heather', hex: '#4B5563', available: true },
  { id: 'navy', name: 'Navy', hex: '#1F2937', available: true },
  { id: 'white', name: 'White', hex: '#FFFFFF', available: true },
  { id: 'red', name: 'Red', hex: '#DC2626', available: true },
  { id: 'green', name: 'Forest Green', hex: '#059669', available: true }
];

const posterColors: ColorVariant[] = [
  { id: 'white', name: 'White Paper', hex: '#FFFFFF', available: true },
  { id: 'cream', name: 'Cream Paper', hex: '#FEF7ED', available: true },
  { id: 'matte', name: 'Matte White', hex: '#F9FAFB', available: true }
];

const phoneColors: ColorVariant[] = [
  { id: 'clear', name: 'Clear', hex: '#FFFFFF', available: true },
  { id: 'black', name: 'Black', hex: '#000000', available: true },
  { id: 'white', name: 'White', hex: '#FFFFFF', available: true }
];

export const mockTshirt: Product = {
  id: '1',
  name: 'Unisex Ultra Cotton Long Sleeve Tee',
  brand: 'Gildan',
  model: '2400',
  basePrice: 12.58,
  printCost: 3.08,
  stockCount: 9,
  colors: tshirtColors,
  availableSides: ['front', 'back'],
  defaultZoomLevel: 100,
  printArea: {
    x: 160,
    y: 140,
    width: 80,
    height: 100
  },
  image: 'https://images.pexels.com/photos/8532616/pexels-photo-8532616.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
  displayType: 'svg',
  svgPathD: 'M80 120 L80 80 L100 60 L120 60 L140 80 L140 120 L160 140 L160 180 L160 360 L80 360 L80 180 L80 140 Z M240 120 L240 80 L260 60 L280 60 L300 80 L300 120 L320 140 L320 180 L320 360 L240 360 L240 180 L240 140 Z M140 80 L140 60 L260 60 L260 80 L260 120 L240 120 L240 140 L160 140 L140 120 Z',
  svgNeckEllipse: {
    cx: 200,
    cy: 80,
    rx: 30,
    ry: 20
  },
  canvasScale: 1,
  canvasOffsetX: 0,
  canvasOffsetY: 0
};

export const mockMug: Product = {
  id: '2',
  name: 'White Ceramic Mug',
  brand: 'Generic',
  model: 'MUG-001',
  basePrice: 8.99,
  printCost: 2.50,
  stockCount: 25,
  colors: mugColors,
  availableSides: ['front'],
  defaultZoomLevel: 80,
  printArea: {
    x: 180,
    y: 160,
    width: 120,
    height: 80
  },
  image: 'https://images.pexels.com/photos/6347888/pexels-photo-6347888.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
  displayType: 'image',
  canvasScale: 0.8,
  canvasOffsetX: 50,
  canvasOffsetY: 20
};

export const mockHoodie: Product = {
  id: '3',
  name: 'Unisex Heavy Blend Hooded Sweatshirt',
  brand: 'Gildan',
  model: '18500',
  basePrice: 24.99,
  printCost: 4.50,
  stockCount: 15,
  colors: hoodieColors,
  availableSides: ['front', 'back'],
  defaultZoomLevel: 90,
  printArea: {
    x: 150,
    y: 160,
    width: 100,
    height: 120
  },
  image: 'https://images.pexels.com/photos/7679720/pexels-photo-7679720.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
  displayType: 'svg',
  svgPathD: 'M70 140 L70 100 L90 80 L110 70 L130 70 L150 80 L150 100 L170 120 L170 160 L170 380 L70 380 L70 160 Z M250 140 L250 100 L270 80 L290 70 L310 70 L330 80 L330 100 L350 120 L350 160 L350 380 L250 380 L250 160 Z M150 100 L150 70 L270 70 L270 100 L270 120 L250 120 L250 160 L170 160 L150 120 Z M90 80 L90 60 L110 50 L130 50 L150 60 L150 80 M270 80 L270 60 L290 50 L310 50 L330 60 L330 80',
  svgNeckEllipse: {
    cx: 210,
    cy: 90,
    rx: 35,
    ry: 25
  },
  canvasScale: 0.95,
  canvasOffsetX: 10,
  canvasOffsetY: -10
};

export const mockPoster: Product = {
  id: '4',
  name: 'Premium Matte Poster',
  brand: 'PrintShop',
  model: 'POSTER-18x24',
  basePrice: 15.99,
  printCost: 5.00,
  stockCount: 50,
  colors: posterColors,
  availableSides: ['front'],
  defaultZoomLevel: 70,
  printArea: {
    x: 120,
    y: 80,
    width: 160,
    height: 240
  },
  image: 'https://images.pexels.com/photos/6069112/pexels-photo-6069112.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
  displayType: 'svg',
  svgPathD: 'M120 80 L280 80 L280 320 L120 320 Z',
  canvasScale: 1,
  canvasOffsetX: 0,
  canvasOffsetY: 0
};

export const mockPhoneCase: Product = {
  id: '5',
  name: 'iPhone 14 Tough Case',
  brand: 'CaseMate',
  model: 'TOUGH-IP14',
  basePrice: 19.99,
  printCost: 3.75,
  stockCount: 30,
  colors: phoneColors,
  availableSides: ['back'],
  defaultZoomLevel: 120,
  printArea: {
    x: 170,
    y: 120,
    width: 60,
    height: 120
  },
  image: 'https://images.pexels.com/photos/788946/pexels-photo-788946.jpeg?auto=compress&cs=tinysrgb&w=200&h=200&dpr=1',
  displayType: 'svg',
  svgPathD: 'M170 120 L230 120 Q235 120 235 125 L235 235 Q235 240 230 240 L170 240 Q165 240 165 235 L165 125 Q165 120 170 120 Z M175 130 L225 130 L225 230 L175 230 Z',
  canvasScale: 1.2,
  canvasOffsetX: -20,
  canvasOffsetY: 10
};

export const allProducts: Product[] = [
  mockTshirt,
  mockMug,
  mockHoodie,
  mockPoster,
  mockPhoneCase
];

// TODO: Replace with Printify API integration
// Future implementation: Fetch color variants from Printify API
// API endpoint: GET https://api.printify.com/v1/catalog/blueprints/{blueprint_id}/print_providers/{print_provider_id}/variants.json
// Documentation: https://developers.printify.com/#get-variants

// Legacy export for backward compatibility - now derived from selected product
export const colorVariants: ColorVariant[] = tshirtColors;