import React from 'react';
import { X, ChevronDown } from 'lucide-react';
import { Product } from '../types';

interface ProductInfoProps {
  product: Product;
  isVisible: boolean;
  onClose: () => void;
}

export const ProductInfo: React.FC<ProductInfoProps> = ({ product, isVisible, onClose }) => {
  if (!isVisible) return null;

  return (
    <div className="w-80 bg-white border-r border-gray-200 h-full overflow-y-auto">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Important product information</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <h3 className="font-medium text-gray-900">{product.name}</h3>
        
        <div className="flex space-x-3">
          <img
            src={product.image}
            alt={product.name}
            className="w-20 h-20 object-cover rounded-lg bg-gray-100"
          />
          <div className="flex-1 space-y-1">
            <p className="text-sm text-gray-600">{product.brand} - {product.model}</p>
            <p className="text-sm text-gray-600">Fulfilled by Printify Choice</p>
            <p className="text-sm text-gray-600">{product.stockCount} of 121 out of stock</p>
            <button className="text-sm text-blue-600 hover:text-blue-700 underline">
              See details
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <div className="border border-gray-200 rounded-lg">
            <button className="w-full p-3 flex items-center justify-between text-left hover:bg-gray-50 transition-colors">
              <span className="font-medium text-gray-900">
                Production cost: USD {product.basePrice.toFixed(2)}-{(product.basePrice + product.printCost).toFixed(2)}
              </span>
              <ChevronDown className="w-4 h-4 text-gray-500" />
            </button>
          </div>

          <div className="border border-gray-200 rounded-lg">
            <button className="w-full p-3 flex items-center justify-between text-left hover:bg-gray-50 transition-colors">
              <span className="font-medium text-gray-900">
                Print area size: {product.printArea.width} × {product.printArea.height} px
              </span>
              <ChevronDown className="w-4 h-4 text-gray-500" />
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="hide-info"
            className="rounded border-gray-300 text-olive-600 focus:ring-olive-500"
          />
          <label htmlFor="hide-info" className="text-sm text-gray-600">
            Hide this info in the future.
          </label>
        </div>
      </div>
    </div>
  );
};