
import { MessageSquare, Wand2, Shirt } from 'lucide-react';

export const HowItWorks = () => {
  const steps = [
    {
      icon: MessageSquare,
      title: "Describe Your Vision",
      description: "Enter a creative prompt describing the design you want. Be as detailed or simple as you like.",
      example: '"A cyberpunk owl wearing headphones, vector art, neon glow"'
    },
    {
      icon: Wand2,
      title: "AI Creates Your Design",
      description: "Our AI generates a high-quality, transparent background design ready for printing.",
      example: "Review on light & dark backgrounds"
    },
    {
      icon: Shirt,
      title: "Place on Products",
      description: "Choose front, back, or both placements and see realistic product mockups instantly.",
      example: "T-shirts, hoodies, and more"
    }
  ];

  return (
    <section id="how-it-works" className="container mx-auto px-4 py-20">
      <div className="text-center mb-16">
        <h2 className="text-4xl font-bold text-white mb-4">How It Works</h2>
        <p className="text-xl text-gray-300 max-w-2xl mx-auto">
          From concept to product in three simple steps
        </p>
      </div>

      <div className="max-w-4xl mx-auto">
        {steps.map((step, index) => (
          <div
            key={index}
            className="flex flex-col md:flex-row items-center mb-16 last:mb-0"
          >
            <div className={`md:w-1/2 ${index % 2 === 1 ? 'md:order-2' : ''}`}>
              <div className="bg-slate-800/50 rounded-xl p-8 border border-purple-800/30">
                <div className="flex items-center mb-4">
                  <div className="bg-purple-600/20 rounded-lg p-3 mr-4">
                    <step.icon className="h-6 w-6 text-purple-400" />
                  </div>
                  <div className="text-purple-400 font-bold text-sm">STEP {index + 1}</div>
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">{step.title}</h3>
                <p className="text-gray-300 mb-4 leading-relaxed">{step.description}</p>
                <div className="bg-slate-900/50 rounded-lg p-3">
                  <p className="text-purple-400 text-sm italic">{step.example}</p>
                </div>
              </div>
            </div>
            
            <div className={`md:w-1/2 flex justify-center ${index % 2 === 1 ? 'md:order-1' : ''}`}>
              <div className="w-64 h-64 bg-gradient-to-br from-purple-600/20 to-pink-600/20 rounded-full flex items-center justify-center border border-purple-800/30">
                <step.icon className="h-24 w-24 text-purple-400" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
