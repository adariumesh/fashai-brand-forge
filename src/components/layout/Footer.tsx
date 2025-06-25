
import { Palette } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="border-t border-purple-800/30 bg-slate-900/90">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <Palette className="h-6 w-6 text-purple-400" />
            <span className="text-xl font-bold text-white">FashAI</span>
          </div>
          
          <div className="text-gray-400 text-sm">
            © 2024 FashAI. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
};
