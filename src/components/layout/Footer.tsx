
import { Palette } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="border-t border-accent bg-white/80 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <Palette className="h-6 w-6 text-yellow-600" />
            <span className="text-xl font-bold text-slate-800">Promptheos</span>
          </div>
          
          <div className="text-slate-600 text-sm">
            © 2024 Promptheos. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
};
