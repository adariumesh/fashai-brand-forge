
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
          <Sparkles className="h-8 w-8 text-yellow-600 mr-2" />
          <span className="text-yellow-600 font-semibold">AI-Powered Design</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold text-slate-800 mb-6 leading-tight">
          Create Stunning
          <span className="bg-gradient-to-r from-yellow-600 to-yellow-500 bg-clip-text text-transparent">
            {" "}Apparel Designs
          </span>
        </h1>
        
        <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto leading-relaxed">
          Transform your ideas into professional print-ready designs in seconds. 
          Our AI handles everything from concept to product mockup.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Button
            onClick={onGetStarted}
            size="lg"
            className="gold-gradient text-slate-800 hover:gold-glow px-8 py-3 text-lg font-semibold transition-all duration-300"
          >
            Start Creating
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
          
          <Button
            variant="outline"
            size="lg"
            className="border-yellow-600 text-yellow-600 hover:bg-yellow-50 hover:text-yellow-700 px-8 py-3 text-lg"
          >
            View Examples
          </Button>
        </div>
        
        <div className="mt-16 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-yellow-600/10 to-lavender-400/10 rounded-2xl blur-3xl"></div>
          <div className="relative bg-white/60 backdrop-blur-sm rounded-2xl p-8 border border-accent marble-shadow">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-3xl font-bold text-yellow-600 mb-2">1</div>
                <h3 className="text-slate-800 font-semibold mb-1">Prompt</h3>
                <p className="text-slate-600 text-sm">Describe your vision</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-yellow-600 mb-2">2</div>
                <h3 className="text-slate-800 font-semibold mb-1">Refine</h3>
                <p className="text-slate-600 text-sm">Perfect your design</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-yellow-600 mb-2">3</div>
                <h3 className="text-slate-800 font-semibold mb-1">Place</h3>
                <p className="text-slate-600 text-sm">See it on products</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
