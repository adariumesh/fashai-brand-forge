
import { Zap, Palette, Download, Shield } from 'lucide-react';

export const Features = () => {
  const features = [
    {
      icon: Zap,
      title: "Lightning Fast",
      description: "Generate professional designs in seconds with our advanced AI technology"
    },
    {
      icon: Palette,
      title: "Transparent Backgrounds",
      description: "Perfect PNG outputs with transparent backgrounds, ready for any product"
    },
    {
      icon: Download,
      title: "Print Ready",
      description: "High-resolution files optimized for professional printing and merchandise"
    },
    {
      icon: Shield,
      title: "Your Library",
      description: "Save and organize all your designs in your personal creative library"
    }
  ];

  return (
    <section id="features" className="container mx-auto px-4 py-20">
      <div className="text-center mb-16">
        <h2 className="text-4xl font-bold text-slate-800 mb-4">Powerful Features</h2>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto">
          Everything you need to create professional apparel designs
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {features.map((feature, index) => (
          <div
            key={index}
            className="bg-white/60 backdrop-blur-sm rounded-xl p-6 border border-accent marble-shadow hover:gold-glow transition-all duration-300 hover:transform hover:scale-105"
          >
            <div className="bg-yellow-600/10 rounded-lg p-3 w-fit mb-4">
              <feature.icon className="h-6 w-6 text-yellow-600" />
            </div>
            <h3 className="text-slate-800 font-semibold mb-2">{feature.title}</h3>
            <p className="text-slate-600 text-sm">{feature.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
