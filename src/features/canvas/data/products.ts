import { Product, ColorVariant } from '../types';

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
];

export const defaultProduct: Product = {
  id: 't-shirt-basic',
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
  image: '',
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

export const allProducts: Product[] = [defaultProduct];