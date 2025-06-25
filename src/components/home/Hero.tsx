
import { Button } from '@/components/ui/button';
import { Sparkles, ArrowRight } from 'lucide-react';

interface HeroProps {
  onGetStarted: () => void;
}

export const Hero = ({ onGetStarted }: HeroProps) => {
  return (
    <section className="container mx-auto px-4 py-20 text-center">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-center mb-6">
          <Sparkles className="h-8 w-8 text-purple-400 mr-2" />
          <span className="text-purple-400 font-semibold">AI-Powered Design</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
          Create Stunning
          <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            {" "}Apparel Designs
          </span>
        </h1>
        
        <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto leading-relaxed">
          Transform your ideas into professional print-ready designs in seconds. 
          Our AI handles everything from concept to product mockup.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Button
            onClick={onGetStarted}
            size="lg"
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3 text-lg font-semibold"
          >
            Start Creating
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          
          <Button
            variant="outline"
            size="lg"
            className="border-purple-600 text-purple-400 hover:bg-purple-600 hover:text-white px-8 py-3 text-lg"
          >
            View Examples
          </Button>
        </div>
        
        <div className="mt-16 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl blur-3xl"></div>
          <div className="relative bg-slate-800/50 rounded-2xl p-8 backdrop-blur-sm border border-purple-800/30">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-3xl font-bold text-purple-400 mb-2">1</div>
                <h3 className="text-white font-semibold mb-1">Prompt</h3>
                <p className="text-gray-400 text-sm">Describe your vision</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-purple-400 mb-2">2</div>
                <h3 className="text-white font-semibold mb-1">Refine</h3>
                <p className="text-gray-400 text-sm">Perfect your design</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-purple-400 mb-2">3</div>
                <h3 className="text-white font-semibold mb-1">Place</h3>
                <p className="text-gray-400 text-sm">See it on products</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
