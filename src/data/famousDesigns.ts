/**
 * Famous Designs Database
 * Comprehensive collection of iconic designs and masterpieces
 */

export interface FamousDesign {
  id: string;
  title: string;
  artist: string;
  period: string;
  movement: string;
  year: string;
  description: string;
  imageUrl: string;
  category: string;
  style: string;
  techniques: string[];
  colors: string[];
  inspiration: string;
  aiPrompt: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  popularity: number;
  likes: number;
  isIconic: boolean;
  isNew: boolean;
  tags: string[];
  context: {
    biography: string;
    historicalContext: string;
    impact: string;
    technique: string;
  };
  recreationGuide: {
    steps: string[];
    tips: string[];
    tools: string[];
  };
}

export const FAMOUS_DESIGNS: FamousDesign[] = [
  {
    id: 'starry-night',
    title: 'The Starry Night',
    artist: 'Vincent van Gogh',
    period: 'Post-Impressionism',
    movement: 'post-impressionism',
    year: '1889',
    description: 'Iconic swirling night sky with cypress tree and sleeping village',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'classic-art',
    style: 'Post-Impressionist',
    techniques: ['Impasto', 'Swirling brushstrokes', 'Expressive color', 'Dynamic movement'],
    colors: ['#1e3a8a', '#fbbf24', '#ffffff', '#374151', '#10b981'],
    inspiration: 'Night sky observation, emotional expression, movement in nature',
    aiPrompt: 'swirling night sky with bright stars, cypress tree silhouette, rolling hills, post-impressionist style, thick brushstrokes, vibrant blues and yellows',
    difficulty: 'intermediate',
    popularity: 98,
    likes: 1245,
    isIconic: true,
    isNew: false,
    tags: ['night', 'stars', 'swirls', 'landscape', 'expressionism'],
    context: {
      biography: 'Vincent van Gogh (1853-1890) was a Dutch post-impressionist painter known for his bold colors and dramatic, expressive brushwork.',
      historicalContext: 'Painted while Van Gogh was a patient at the Saint-Paul-de-Mausole asylum in France, representing his view from his window with imaginative elements.',
      impact: 'One of the most recognized paintings in the world, inspiring countless reproductions and interpretations in modern art and design.',
      technique: 'Van Gogh used thick layers of paint (impasto) and swirling brushstrokes to create movement and energy, applying paint directly from the tube in some areas.'
    },
    recreationGuide: {
      steps: [
        'Start with a dark blue background using broad brushstrokes',
        'Add the cypress tree as a dark silhouette on the left',
        'Create swirling patterns in the sky with various blue tones',
        'Add bright yellow stars and moon with thick paint',
        'Paint the village with warm colors and simple geometric shapes',
        'Add rolling hills in the foreground with rhythmic brushstrokes'
      ],
      tips: [
        'Use bold, confident brushstrokes - don\'t overwork the paint',
        'Layer colors while wet to create natural blending',
        'Exaggerate movement and rhythm in your strokes',
        'Focus on emotional expression over photographic accuracy'
      ],
      tools: ['Thick brushes', 'Palette knife', 'Acrylic or oil paints', 'Canvas or heavy paper']
    }
  },
  {
    id: 'warhol-marilyn',
    title: 'Marilyn Diptych',
    artist: 'Andy Warhol',
    period: 'Pop Art',
    movement: 'pop-art',
    year: '1962',
    description: 'Iconic screen print portraits with bold colors and repetition',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'modern-art',
    style: 'Pop Art',
    techniques: ['Screen printing', 'Color repetition', 'Commercial aesthetics', 'Celebrity imagery'],
    colors: ['#ff69b4', '#ffff00', '#00ffff', '#ff0000', '#000000'],
    inspiration: 'Mass media, celebrity culture, commercial printing techniques',
    aiPrompt: 'pop art portrait, bright contrasting colors, screen print style, repeated images, high contrast, commercial aesthetic, 1960s style',
    difficulty: 'beginner',
    popularity: 95,
    likes: 987,
    isIconic: true,
    isNew: false,
    tags: ['pop-art', 'celebrity', 'repetition', 'commercial', 'bright-colors'],
    context: {
      biography: 'Andy Warhol (1928-1987) was an American artist and leading figure in the pop art movement, known for exploring popular culture and commercial art.',
      historicalContext: 'Created shortly after Marilyn Monroe\'s death in 1962, representing the commodification of celebrity and the mass media\'s role in modern culture.',
      impact: 'Revolutionized fine art by incorporating commercial printing techniques and challenged traditional notions of originality and artistic value.',
      technique: 'Warhol used photographic silkscreen printing, allowing for exact reproduction and experimentation with color variations across multiple versions.'
    },
    recreationGuide: {
      steps: [
        'Choose a high-contrast black and white portrait photograph',
        'Create a screen or stencil for the main silhouette',
        'Apply base colors in bold, non-naturalistic tones',
        'Add contrasting colors for hair, lips, and shadows',
        'Repeat the image in a grid format',
        'Experiment with different color combinations for each repetition'
      ],
      tips: [
        'Use bold, saturated colors that wouldn\'t occur naturally',
        'Embrace imperfections and registration errors',
        'Focus on high contrast - eliminate middle tones',
        'Consider the commercial printing aesthetic'
      ],
      tools: ['Screen printing materials', 'Acrylic paints', 'Squeegee', 'Photography', 'Digital editing software']
    }
  },
  {
    id: 'picasso-demoiselles',
    title: 'Les Demoiselles d\'Avignon',
    artist: 'Pablo Picasso',
    period: 'Cubism',
    movement: 'cubism',
    year: '1907',
    description: 'Revolutionary fragmented forms and multiple perspectives',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'modern-art',
    style: 'Cubist',
    techniques: ['Geometric fragmentation', 'Multiple perspectives', 'Flattened forms', 'Abstract representation'],
    colors: ['#d97706', '#92400e', '#fbbf24', '#f3f4f6', '#374151'],
    inspiration: 'African art, Iberian sculpture, analytical breakdown of form',
    aiPrompt: 'cubist portrait, geometric shapes, fragmented faces, multiple perspectives, angular forms, earth tones, abstract figures',
    difficulty: 'advanced',
    popularity: 92,
    likes: 756,
    isIconic: true,
    isNew: false,
    tags: ['cubism', 'geometric', 'abstract', 'revolutionary', 'multiple-perspectives'],
    context: {
      biography: 'Pablo Picasso (1881-1973) was a Spanish painter and co-founder of Cubism, one of the most influential artists of the 20th century.',
      historicalContext: 'Painted in 1907, this work marked the beginning of Cubism and challenged 500 years of Western artistic tradition.',
      impact: 'Considered one of the most important paintings in the development of modern art, it influenced countless artists and movements.',
      technique: 'Picasso abandoned traditional perspective and modeling, instead representing subjects from multiple viewpoints simultaneously using geometric forms.'
    },
    recreationGuide: {
      steps: [
        'Start with basic geometric shapes to construct the composition',
        'Break down the subject into angular, fragmented planes',
        'Show multiple viewpoints of the same subject simultaneously',
        'Use earth tones and muted colors',
        'Flatten the forms, eliminating traditional depth',
        'Simplify features into basic geometric elements'
      ],
      tips: [
        'Think of the subject as a collection of geometric planes',
        'Don\'t worry about realistic proportions or perspective',
        'Study African masks and Iberian sculpture for inspiration',
        'Focus on the essence of the subject rather than surface appearance'
      ],
      tools: ['Charcoal', 'Oil paints', 'Canvas', 'Palette knife', 'Sketching materials']
    }
  },
  {
    id: 'hokusai-wave',
    title: 'The Great Wave off Kanagawa',
    artist: 'Katsushika Hokusai',
    period: 'Edo Period',
    movement: 'ukiyo-e',
    year: '1831',
    description: 'Iconic Japanese woodblock print with dramatic wave and Mount Fuji',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'classic-art',
    style: 'Ukiyo-e',
    techniques: ['Woodblock printing', 'Flat color areas', 'Strong outlines', 'Stylized natural forms'],
    colors: ['#1e40af', '#ffffff', '#fbbf24', '#6b7280', '#1f2937'],
    inspiration: 'Japanese natural phenomena, Mount Fuji, maritime culture',
    aiPrompt: 'great wave, foam fingers, Mount Fuji in background, Japanese woodblock print style, blue and white, dramatic composition, stylized water',
    difficulty: 'intermediate',
    popularity: 96,
    likes: 1356,
    isIconic: true,
    isNew: false,
    tags: ['wave', 'japanese', 'woodblock', 'nature', 'iconic'],
    context: {
      biography: 'Katsushika Hokusai (1760-1849) was a Japanese ukiyo-e artist known for his landscape prints and paintings, particularly the Thirty-six Views of Mount Fuji series.',
      historicalContext: 'Created during Japan\'s Edo period, part of the series "Thirty-six Views of Mount Fuji," representing the country\'s relationship with nature and the sacred mountain.',
      impact: 'Became one of the most recognizable images in world art, influencing Western artists and becoming a symbol of Japanese culture globally.',
      technique: 'Traditional Japanese woodblock printing technique involving carving separate blocks for each color and printing them in precise registration.'
    },
    recreationGuide: {
      steps: [
        'Sketch the basic composition with the large wave dominating the frame',
        'Add Mount Fuji as a small triangle in the background',
        'Create the characteristic foam "fingers" reaching toward the viewer',
        'Use flat color areas without gradients or shading',
        'Add strong, clean outlines to define all forms',
        'Include small boats to show the wave\'s massive scale'
      ],
      tips: [
        'Keep colors flat and bold without gradual transitions',
        'Use strong, confident line work for outlines',
        'Study the rhythmic patterns in the wave\'s foam',
        'Maintain the dramatic sense of scale and movement'
      ],
      tools: ['Woodblock carving tools', 'Water-based inks', 'Rice paper', 'Brushes', 'Digital design software']
    }
  },
  {
    id: 'bauhaus-poster',
    title: 'Bauhaus Exhibition Poster',
    artist: 'Herbert Bayer',
    period: 'Modernism',
    movement: 'bauhaus',
    year: '1923',
    description: 'Clean geometric typography and functional design principles',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'design-movements',
    style: 'Bauhaus',
    techniques: ['Sans-serif typography', 'Geometric shapes', 'Primary colors', 'Grid-based layout'],
    colors: ['#ef4444', '#3b82f6', '#fbbf24', '#000000', '#ffffff'],
    inspiration: 'Functional design, industrial aesthetics, geometric abstraction',
    aiPrompt: 'bauhaus poster design, clean typography, geometric shapes, primary colors, grid layout, modernist, minimalist, sans-serif fonts',
    difficulty: 'beginner',
    popularity: 88,
    likes: 654,
    isIconic: true,
    isNew: false,
    tags: ['bauhaus', 'typography', 'geometric', 'modernist', 'clean'],
    context: {
      biography: 'Herbert Bayer (1900-1985) was an Austrian-American graphic designer and photographer, and a key figure in the Bauhaus movement.',
      historicalContext: 'Created during the Bauhaus school period in Germany, representing the movement\'s philosophy of "form follows function" and integration of art with industrial design.',
      impact: 'Established fundamental principles of modern graphic design, influencing typography, layout, and visual communication for decades.',
      technique: 'Employed systematic grid systems, sans-serif typography, and geometric forms to create clear, functional communication design.'
    },
    recreationGuide: {
      steps: [
        'Establish a clear grid system for the layout',
        'Choose simple, sans-serif typefaces',
        'Use primary colors: red, blue, yellow, with black and white',
        'Create hierarchy through size and weight, not decoration',
        'Incorporate simple geometric shapes (circles, rectangles, lines)',
        'Maintain plenty of white space for clarity'
      ],
      tips: [
        'Less is more - eliminate unnecessary decorative elements',
        'Use consistent spacing and alignment',
        'Create clear visual hierarchy through scale and positioning',
        'Focus on functionality and readability above all'
      ],
      tools: ['Typography software', 'Grid systems', 'Vector graphics', 'Layout programs', 'Print production tools']
    }
  },
  {
    id: 'dali-persistence',
    title: 'The Persistence of Memory',
    artist: 'Salvador Dalí',
    period: 'Surrealism',
    movement: 'surrealism',
    year: '1931',
    description: 'Melting clocks in a dreamlike landscape',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'modern-art',
    style: 'Surrealist',
    techniques: ['Hyperrealistic rendering', 'Impossible imagery', 'Dream logic', 'Symbolic representation'],
    colors: ['#fbbf24', '#92400e', '#1e40af', '#f3f4f6', '#374151'],
    inspiration: 'Dreams, unconscious mind, Einstein\'s theory of relativity, Freudian psychology',
    aiPrompt: 'melting clocks, surreal landscape, hyperrealistic style, desert scene, impossible physics, dreamlike imagery, warm golden tones',
    difficulty: 'advanced',
    popularity: 94,
    likes: 1089,
    isIconic: true,
    isNew: false,
    tags: ['surrealism', 'melting', 'time', 'dreams', 'impossible'],
    context: {
      biography: 'Salvador Dalí (1904-1989) was a Spanish surrealist painter known for his technical skill and bizarre, dreamlike imagery.',
      historicalContext: 'Created during the height of the Surrealist movement, influenced by Freud\'s theories of the unconscious and Einstein\'s concepts of time and space.',
      impact: 'Became one of the most recognizable surrealist images, popularizing the movement and influencing popular culture representations of time and dreams.',
      technique: 'Dalí combined hyperrealistic painting techniques with impossible, dreamlike imagery, creating what he called "hand-painted dream photographs."'
    },
    recreationGuide: {
      steps: [
        'Create a realistic landscape base with careful attention to light and shadow',
        'Paint ordinary objects (clocks) with photographic precision',
        'Distort the objects in impossible ways (melting effect)',
        'Maintain realistic rendering even for impossible elements',
        'Add symbolic elements that don\'t follow normal logic',
        'Create a dreamlike atmosphere through lighting and composition'
      ],
      tips: [
        'Master realistic painting techniques first',
        'Study photographs for precise rendering',
        'Make the impossible seem believable through technical skill',
        'Think about the symbolic meaning behind distortions'
      ],
      tools: ['Oil paints', 'Fine brushes', 'Canvas', 'Photographic references', 'Magnifying glass']
    }
  },
  {
    id: 'cassandre-poster',
    title: 'Nord Express Travel Poster',
    artist: 'A.M. Cassandre',
    period: 'Art Deco',
    movement: 'art-deco',
    year: '1927',
    description: 'Stylized train poster with geometric forms and dynamic movement',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'posters',
    style: 'Art Deco',
    techniques: ['Geometric stylization', 'Bold typography', 'Simplified forms', 'Dynamic composition'],
    colors: ['#1e40af', '#fbbf24', '#ef4444', '#000000', '#f3f4f6'],
    inspiration: 'Speed, modernity, industrial design, luxury travel',
    aiPrompt: 'art deco travel poster, geometric train, bold typography, streamlined design, vintage poster style, geometric patterns, luxury travel',
    difficulty: 'intermediate',
    popularity: 89,
    likes: 543,
    isIconic: true,
    isNew: false,
    tags: ['art-deco', 'travel', 'train', 'geometric', 'vintage'],
    context: {
      biography: 'A.M. Cassandre (1901-1968) was a French poster artist known for his innovative approach to commercial art and his influence on graphic design.',
      historicalContext: 'Created during the Art Deco period between the world wars, representing the era\'s optimism about technology, speed, and modern transportation.',
      impact: 'Established new standards for poster design and commercial art, influencing advertising and graphic design throughout the 20th century.',
      technique: 'Cassandre simplified complex subjects into bold geometric forms, using strong typography and limited color palettes for maximum visual impact.'
    },
    recreationGuide: {
      steps: [
        'Simplify the subject (train) into basic geometric shapes',
        'Create strong diagonal lines to suggest movement and speed',
        'Use bold, sans-serif typography as a design element',
        'Apply a limited color palette for maximum impact',
        'Arrange elements to create dynamic, asymmetrical balance',
        'Add stylized background elements that support the theme'
      ],
      tips: [
        'Think in terms of shapes and patterns, not realistic details',
        'Use color to create depth and hierarchy',
        'Make typography part of the overall composition',
        'Create a sense of movement through diagonal lines and overlapping forms'
      ],
      tools: ['Vector graphics software', 'Typography tools', 'Color theory guides', 'Print production knowledge']
    }
  },
  {
    id: 'mondrian-composition',
    title: 'Composition with Red Blue and Yellow',
    artist: 'Piet Mondrian',
    period: 'De Stijl',
    movement: 'de-stijl',
    year: '1930',
    description: 'Pure geometric abstraction with primary colors and black lines',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'modern-art',
    style: 'Neo-Plasticism',
    techniques: ['Pure abstraction', 'Grid composition', 'Primary colors only', 'Asymmetrical balance'],
    colors: ['#ef4444', '#3b82f6', '#fbbf24', '#000000', '#ffffff'],
    inspiration: 'Universal harmony, spiritual abstraction, mathematical principles',
    aiPrompt: 'mondrian style, geometric grid, primary colors, black lines, white background, abstract composition, rectangular shapes',
    difficulty: 'beginner',
    popularity: 91,
    likes: 723,
    isIconic: true,
    isNew: false,
    tags: ['geometric', 'abstract', 'primary-colors', 'grid', 'minimal'],
    context: {
      biography: 'Piet Mondrian (1872-1944) was a Dutch painter and theorist who developed Neo-Plasticism, reducing art to its fundamental elements.',
      historicalContext: 'Created as part of the De Stijl movement in the Netherlands, seeking universal visual language through pure abstraction and geometric forms.',
      impact: 'Profoundly influenced modern art, architecture, and design, establishing principles still used in contemporary graphic design and visual arts.',
      technique: 'Mondrian used only primary colors (red, blue, yellow), non-colors (black, white, gray), and straight lines to create balanced compositions.'
    },
    recreationGuide: {
      steps: [
        'Start with a white canvas or background',
        'Create a grid using only horizontal and vertical black lines',
        'Vary the line thickness for visual interest',
        'Fill some rectangles with pure primary colors (red, blue, yellow)',
        'Leave most areas white for balance',
        'Adjust the composition until it feels balanced but not symmetrical'
      ],
      tips: [
        'Use only pure primary colors - no mixing or shading',
        'Create asymmetrical balance, not symmetrical',
        'Vary the sizes of rectangles for dynamic composition',
        'Less is more - use color sparingly for maximum impact'
      ],
      tools: ['Acrylic paints', 'Straight edge', 'Masking tape', 'Brushes', 'Digital design software']
    }
  },
  {
    id: 'lichtenstein-whaam',
    title: 'Whaam!',
    artist: 'Roy Lichtenstein',
    period: 'Pop Art',
    movement: 'pop-art',
    year: '1963',
    description: 'Comic book style painting with Ben-Day dots and bold graphics',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'modern-art',
    style: 'Pop Art',
    techniques: ['Ben-Day dots', 'Comic book aesthetics', 'Primary colors', 'Bold outlines'],
    colors: ['#ef4444', '#3b82f6', '#fbbf24', '#000000', '#ffffff'],
    inspiration: 'Comic books, mass media, commercial printing techniques',
    aiPrompt: 'comic book style, ben-day dots, pop art, bold outlines, primary colors, comic panels, onomatopoeia, retro comics',
    difficulty: 'intermediate',
    popularity: 87,
    likes: 612,
    isIconic: true,
    isNew: false,
    tags: ['pop-art', 'comic', 'dots', 'bold', 'retro'],
    context: {
      biography: 'Roy Lichtenstein (1923-1997) was an American pop artist known for his comic strip-inspired paintings and his use of Ben-Day dots.',
      historicalContext: 'Created during the height of Pop Art movement, challenging the distinction between high and low culture by elevating comic book imagery to fine art.',
      impact: 'Helped establish Pop Art as a major movement and influenced the perception of commercial art and mass media imagery in fine art contexts.',
      technique: 'Lichtenstein hand-painted Ben-Day dots and used stencils to recreate the mechanical printing process of comic books in fine art scale.'
    },
    recreationGuide: {
      steps: [
        'Create a clear, bold outline drawing in black',
        'Define areas for different colors using clean boundaries',
        'Apply flat, primary colors without gradients',
        'Add Ben-Day dots in areas that need shading or texture',
        'Include speech bubbles or sound effects if appropriate',
        'Maintain the clean, commercial printing aesthetic'
      ],
      tips: [
        'Study actual comic books for authentic color schemes and dot patterns',
        'Keep colors flat and bold - avoid realistic shading',
        'Use stencils or screens to create uniform dot patterns',
        'Embrace the mechanical, printed appearance'
      ],
      tools: ['Acrylic paints', 'Stencils', 'Ben-Day dot screens', 'Masking materials', 'Black outlining pens']
    }
  },
  {
    id: 'saul-bass-vertigo',
    title: 'Vertigo Movie Poster',
    artist: 'Saul Bass',
    period: 'Mid-Century Modern',
    movement: 'modernist-graphic-design',
    year: '1958',
    description: 'Iconic spiral design representing psychological themes',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'design-movements',
    style: 'Modernist Graphic Design',
    techniques: ['Symbolic imagery', 'Kinetic typography', 'Color psychology', 'Minimal composition'],
    colors: ['#ef4444', '#fbbf24', '#000000', '#ffffff', '#6b7280'],
    inspiration: 'Psychology, motion, film narrative, symbolic representation',
    aiPrompt: 'minimalist movie poster, spiral design, mid-century modern, bold typography, psychological themes, simple geometric forms, vintage poster',
    difficulty: 'intermediate',
    popularity: 85,
    likes: 467,
    isIconic: true,
    isNew: false,
    tags: ['movie-poster', 'spiral', 'minimalist', 'psychology', 'graphic-design'],
    context: {
      biography: 'Saul Bass (1920-1996) was an American graphic designer known for his movie posters and title sequences, revolutionizing film marketing design.',
      historicalContext: 'Created for Alfred Hitchcock\'s thriller "Vertigo," representing the film\'s themes of obsession and psychological instability through visual metaphor.',
      impact: 'Established new standards for movie poster design, moving away from photographic portraits to symbolic, conceptual imagery.',
      technique: 'Bass used simple geometric forms and symbolic imagery to communicate complex psychological and narrative themes, creating memorable visual metaphors.'
    },
    recreationGuide: {
      steps: [
        'Identify the core concept or emotion to communicate',
        'Choose a simple geometric form that represents this concept',
        'Create the design using minimal elements and strong contrast',
        'Use typography as an integral part of the composition',
        'Apply color psychology to enhance the emotional message',
        'Test the design at small sizes to ensure it reads clearly'
      ],
      tips: [
        'Focus on one strong visual idea rather than multiple elements',
        'Use negative space as an active design element',
        'Make sure the design works in black and white first',
        'Consider how the design will look at poster size and small print sizes'
      ],
      tools: ['Vector graphics software', 'Typography software', 'Color theory knowledge', 'Print production skills']
    }
  },
  {
    id: 'klimt-kiss',
    title: 'The Kiss',
    artist: 'Gustav Klimt',
    period: 'Art Nouveau',
    movement: 'art-nouveau',
    year: '1908',
    description: 'Golden decorative patterns and intimate embrace',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'classic-art',
    style: 'Art Nouveau',
    techniques: ['Gold leaf application', 'Decorative patterns', 'Flat color areas', 'Ornamental design'],
    colors: ['#fbbf24', '#92400e', '#000000', '#f3f4f6', '#ef4444'],
    inspiration: 'Byzantine mosaics, decorative arts, symbolism, love and intimacy',
    aiPrompt: 'art nouveau style, golden patterns, decorative embrace, ornamental clothing, byzantine influence, flat decorative style, gold leaf effect',
    difficulty: 'advanced',
    popularity: 93,
    likes: 1134,
    isIconic: true,
    isNew: false,
    tags: ['art-nouveau', 'gold', 'patterns', 'decorative', 'romantic'],
    context: {
      biography: 'Gustav Klimt (1862-1918) was an Austrian symbolist painter and a founding member of the Vienna Secession movement.',
      historicalContext: 'Created during Klimt\'s "Golden Period," influenced by Byzantine mosaics and representing the Art Nouveau movement\'s emphasis on decorative arts.',
      impact: 'Became one of the most popular and reproduced images in art history, symbolizing love and artistic beauty.',
      technique: 'Klimt combined realistic figuration with highly decorative, flat patterns, often incorporating real gold leaf for luminous effects.'
    },
    recreationGuide: {
      steps: [
        'Sketch the basic figures and composition',
        'Define areas for decorative patterns vs. realistic rendering',
        'Apply base colors for skin tones and basic forms',
        'Create intricate patterns for clothing and background',
        'Add gold leaf or metallic paint for highlighting',
        'Balance decorative elements with realistic details'
      ],
      tips: [
        'Study Byzantine mosaics and decorative arts for pattern inspiration',
        'Use gold sparingly but effectively for maximum impact',
        'Balance ornamental areas with simpler, realistic sections',
        'Focus on the contrast between decorative and naturalistic elements'
      ],
      tools: ['Oil paints', 'Gold leaf', 'Fine brushes', 'Pattern references', 'Adhesive for gold leaf']
    }
  },
  {
    id: 'swiss-typography',
    title: 'International Typographic Style',
    artist: 'Josef Müller-Brockmann',
    period: 'Swiss Design',
    movement: 'swiss-style',
    year: '1950s',
    description: 'Clean grid-based layout with sans-serif typography',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'typography',
    style: 'Swiss International Style',
    techniques: ['Grid systems', 'Sans-serif typography', 'Mathematical principles', 'Objective communication'],
    colors: ['#000000', '#ffffff', '#ef4444', '#3b82f6', '#6b7280'],
    inspiration: 'Mathematical precision, functional communication, objective design',
    aiPrompt: 'swiss design poster, clean typography, grid layout, minimal design, sans-serif fonts, mathematical precision, modernist poster',
    difficulty: 'beginner',
    popularity: 82,
    likes: 398,
    isIconic: true,
    isNew: false,
    tags: ['swiss-design', 'typography', 'grid', 'minimal', 'clean'],
    context: {
      biography: 'Josef Müller-Brockmann (1914-1996) was a Swiss graphic designer who helped develop the International Typographic Style, emphasizing clarity and objectivity.',
      historicalContext: 'Developed in Switzerland in the 1950s as a reaction against decorative design, emphasizing clear communication and systematic approaches.',
      impact: 'Established fundamental principles of modern graphic design, influencing corporate identity and information design worldwide.',
      technique: 'Used mathematical grid systems, limited color palettes, and objective typography to create clear, functional communication design.'
    },
    recreationGuide: {
      steps: [
        'Establish a clear mathematical grid system',
        'Choose clean, sans-serif typefaces (Helvetica, Univers)',
        'Create clear hierarchy through size and spacing only',
        'Use limited color palette, often just black and white with one accent color',
        'Align all elements to the grid precisely',
        'Eliminate decorative or subjective elements'
      ],
      tips: [
        'Precision is key - everything must align perfectly',
        'Use white space as an active design element',
        'Focus on clear communication over artistic expression',
        'Study mathematical proportions and modular systems'
      ],
      tools: ['Grid paper or digital grid systems', 'Typography software', 'Ruler and measuring tools', 'Sans-serif typefaces']
    }
  },
  {
    id: 'memphis-design',
    title: 'Memphis Group Pattern',
    artist: 'Ettore Sottsass',
    period: 'Postmodernism',
    movement: 'memphis-design',
    year: '1981',
    description: 'Bold geometric patterns with vibrant colors and playful forms',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'patterns',
    style: 'Memphis Design',
    techniques: ['Geometric patterns', 'Bright colors', 'Playful forms', 'Anti-functional aesthetics'],
    colors: ['#ff69b4', '#00ffff', '#ffff00', '#ff0000', '#000000'],
    inspiration: 'Pop culture, kitsch, anti-design rebellion, playful aesthetics',
    aiPrompt: 'memphis design pattern, bright geometric shapes, 1980s aesthetic, colorful patterns, postmodern design, playful geometry, vibrant colors',
    difficulty: 'intermediate',
    popularity: 78,
    likes: 321,
    isIconic: true,
    isNew: false,
    tags: ['memphis', '1980s', 'geometric', 'colorful', 'postmodern'],
    context: {
      biography: 'Ettore Sottsass (1917-2007) was an Italian architect and designer who founded the Memphis Group, challenging conventional design principles.',
      historicalContext: 'Emerged in 1980s Milan as a reaction against minimalist design, embracing color, pattern, and decorative elements.',
      impact: 'Influenced furniture, fashion, and graphic design, contributing to the postmodern movement and challenging modernist principles.',
      technique: 'Combined bold geometric forms with bright, often clashing colors and playful patterns, rejecting functional minimalism for expressive design.'
    },
    recreationGuide: {
      steps: [
        'Choose a palette of bright, saturated colors',
        'Create basic geometric shapes (triangles, circles, rectangles)',
        'Combine shapes in unexpected, playful ways',
        'Add bold patterns like dots, stripes, or squiggles',
        'Layer elements with contrasting colors',
        'Embrace visual noise and complexity'
      ],
      tips: [
        'Don\'t worry about color harmony - clash is good',
        'Mix different patterns and textures freely',
        'Make it playful and fun, not serious or minimal',
        'Reference 1980s pop culture and kitsch aesthetics'
      ],
      tools: ['Bright markers or paints', 'Vector graphics software', 'Pattern-making tools', 'Color printing capabilities']
    }
  },
  {
    id: 'mona-lisa',
    title: 'Mona Lisa',
    artist: 'Leonardo da Vinci',
    period: 'Renaissance',
    movement: 'renaissance',
    year: '1503-1519',
    description: 'Enigmatic portrait with subtle modeling and atmospheric perspective',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'classic-art',
    style: 'Renaissance',
    techniques: ['Sfumato', 'Chiaroscuro', 'Atmospheric perspective', 'Oil painting'],
    colors: ['#8b4513', '#daa520', '#2f4f4f', '#f5deb3', '#000000'],
    inspiration: 'Human psychology, naturalistic representation, Renaissance humanism',
    aiPrompt: 'renaissance portrait, subtle smile, atmospheric background, sfumato technique, oil painting style, mysterious expression, classical composition',
    difficulty: 'advanced',
    popularity: 100,
    likes: 2156,
    isIconic: true,
    isNew: false,
    tags: ['renaissance', 'portrait', 'mystery', 'classical', 'iconic'],
    context: {
      biography: 'Leonardo da Vinci (1452-1519) was an Italian Renaissance polymath known for his contributions to art, science, and engineering.',
      historicalContext: 'Painted during the High Renaissance, representing the period\'s ideals of humanism, naturalism, and technical mastery.',
      impact: 'Arguably the most famous painting in the world, setting standards for portraiture and becoming a cultural icon beyond the art world.',
      technique: 'Da Vinci pioneered sfumato (subtle gradations) and atmospheric perspective, creating unprecedented psychological depth and realism.'
    },
    recreationGuide: {
      steps: [
        'Create detailed preliminary drawings and studies',
        'Build up the painting in thin, transparent layers',
        'Use sfumato technique for soft transitions between tones',
        'Pay careful attention to the eyes and subtle smile',
        'Create atmospheric depth in the background landscape',
        'Balance warm and cool tones throughout the composition'
      ],
      tips: [
        'Work slowly with thin glazes rather than thick paint',
        'Study facial anatomy and proportion carefully',
        'Focus on subtle psychological expression',
        'Use atmospheric perspective to create depth'
      ],
      tools: ['Oil paints', 'Fine brushes', 'Canvas or wood panel', 'Drawing materials', 'Magnifying glass']
    }
  },
  {
    id: 'rothko-chapel',
    title: 'Red Study',
    artist: 'Mark Rothko',
    period: 'Abstract Expressionism',
    movement: 'abstract-expressionism',
    year: '1958',
    description: 'Large color field painting with emotional depth through color',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'modern-art',
    style: 'Color Field',
    techniques: ['Color field painting', 'Layered glazes', 'Emotional expression through color', 'Large scale'],
    colors: ['#dc2626', '#991b1b', '#fbbf24', '#92400e', '#1f2937'],
    inspiration: 'Spiritual experience, emotional expression, pure color relationships',
    aiPrompt: 'abstract color field, large rectangular forms, subtle color variations, emotional expression, spiritual art, soft edges, contemplative mood',
    difficulty: 'intermediate',
    popularity: 86,
    likes: 445,
    isIconic: true,
    isNew: false,
    tags: ['abstract', 'color-field', 'emotional', 'spiritual', 'minimalist'],
    context: {
      biography: 'Mark Rothko (1903-1970) was an American abstract expressionist painter known for his color field paintings that explored spiritual and emotional themes.',
      historicalContext: 'Created during the height of Abstract Expressionism in America, part of the movement that established New York as a major art center.',
      impact: 'Influenced generations of abstract painters and established color as a primary means of artistic expression and emotional communication.',
      technique: 'Rothko applied thin glazes of color in multiple layers, creating subtle variations and luminous effects that seem to glow from within.'
    },
    recreationGuide: {
      steps: [
        'Prepare a large canvas with neutral underpainting',
        'Mix colors with glazing medium for transparency',
        'Apply large rectangular color areas with soft edges',
        'Build up colors in multiple thin layers',
        'Create subtle variations within each color field',
        'Balance warm and cool colors for emotional resonance'
      ],
      tips: [
        'Work on a large scale for immersive experience',
        'Use soft, natural brushes for organic edges',
        'Allow each layer to dry before applying the next',
        'Focus on the emotional quality of color relationships'
      ],
      tools: ['Large canvas', 'Acrylic or oil paints', 'Glazing medium', 'Large soft brushes', 'Palette knife']
    }
  },
  {
    id: 'escher-stairs',
    title: 'Relativity',
    artist: 'M.C. Escher',
    period: 'Modern Art',
    movement: 'mathematical-art',
    year: '1953',
    description: 'Impossible architecture with multiple gravity orientations',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'modern-art',
    style: 'Mathematical Art',
    techniques: ['Impossible constructions', 'Mathematical precision', 'Perspective manipulation', 'Optical illusion'],
    colors: ['#6b7280', '#374151', '#f3f4f6', '#1f2937', '#9ca3af'],
    inspiration: 'Mathematics, optical illusions, impossible geometries, perspective studies',
    aiPrompt: 'impossible architecture, multiple perspectives, optical illusion, precise linework, mathematical art, impossible geometry, stairs and gravity',
    difficulty: 'advanced',
    popularity: 89,
    likes: 567,
    isIconic: true,
    isNew: false,
    tags: ['optical-illusion', 'impossible', 'mathematical', 'architecture', 'perspective'],
    context: {
      biography: 'M.C. Escher (1898-1972) was a Dutch graphic artist known for his mathematically inspired works featuring impossible constructions and optical illusions.',
      historicalContext: 'Created during the mid-20th century when artists began exploring mathematical concepts and psychological perception in visual art.',
      impact: 'Bridged art and mathematics, influencing both fields and inspiring countless works exploring perception and impossible geometries.',
      technique: 'Escher used precise draftsmanship and mathematical principles to create images that appear three-dimensional but contain logical impossibilities.'
    },
    recreationGuide: {
      steps: [
        'Study perspective and architectural drawing principles',
        'Plan the impossible elements carefully before drawing',
        'Use precise linear perspective for each section',
        'Connect impossible elements where viewers expect continuity',
        'Add figures to help establish scale and orientation',
        'Use consistent lighting despite impossible geometry'
      ],
      tips: [
        'Master traditional perspective before attempting impossible constructions',
        'Plan the entire composition to ensure the illusion works',
        'Use mathematical precision in your line work',
        'Study how the eye expects spaces to connect'
      ],
      tools: ['Precise drawing tools', 'Rulers and protractors', 'Graph paper', 'Technical pens', 'Mathematical references']
    }
  },
  {
    id: 'propaganda-poster',
    title: 'We Can Do It!',
    artist: 'J. Howard Miller',
    period: 'World War II',
    movement: 'propaganda-art',
    year: '1943',
    description: 'Iconic wartime propaganda poster with strong female figure',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'posters',
    style: 'Propaganda Art',
    techniques: ['Bold simplified forms', 'Strong colors', 'Direct messaging', 'Heroic representation'],
    colors: ['#1e40af', '#ef4444', '#fbbf24', '#ffffff', '#374151'],
    inspiration: 'Wartime morale, female empowerment, propaganda effectiveness',
    aiPrompt: 'propaganda poster style, strong female figure, bold colors, vintage poster, empowerment message, 1940s aesthetic, patriotic imagery',
    difficulty: 'beginner',
    popularity: 92,
    likes: 834,
    isIconic: true,
    isNew: false,
    tags: ['propaganda', 'empowerment', 'vintage', 'bold', 'patriotic'],
    context: {
      biography: 'J. Howard Miller (1918-2004) was an American graphic artist who created this poster for Westinghouse Electric Corporation during World War II.',
      historicalContext: 'Created during WWII to boost morale among female factory workers, later becoming a symbol of female empowerment and strength.',
      impact: 'Transcended its original purpose to become an enduring icon of female empowerment and strength, widely reproduced and referenced.',
      technique: 'Used simplified forms, bold colors, and direct visual communication typical of effective propaganda design.'
    },
    recreationGuide: {
      steps: [
        'Create a strong, simplified figure using basic shapes',
        'Use bold, contrasting colors for maximum impact',
        'Add clear, direct messaging with bold typography',
        'Simplify details to focus on the main message',
        'Use heroic poses and confident expressions',
        'Include patriotic or empowering color schemes'
      ],
      tips: [
        'Keep the message clear and immediately understandable',
        'Use bold, confident poses and expressions',
        'Simplify complex forms into strong, graphic elements',
        'Choose colors that convey the intended emotion'
      ],
      tools: ['Bold paints or markers', 'Typography materials', 'Simple drawing tools', 'Color reference guides']
    }
  },
  {
    id: 'art-nouveau-poster',
    title: 'Moulin Rouge La Goulue',
    artist: 'Henri de Toulouse-Lautrec',
    period: 'Art Nouveau',
    movement: 'art-nouveau',
    year: '1891',
    description: 'Elegant poster with flowing lines and decorative elements',
    imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop',
    category: 'posters',
    style: 'Art Nouveau',
    techniques: ['Flowing organic lines', 'Flat color areas', 'Decorative typography', 'Elegant composition'],
    colors: ['#dc2626', '#fbbf24', '#000000', '#f3f4f6', '#92400e'],
    inspiration: 'Parisian nightlife, Japanese prints, decorative arts, organic forms',
    aiPrompt: 'art nouveau poster, flowing lines, elegant figures, decorative typography, flat colors, belle epoque style, organic patterns',
    difficulty: 'intermediate',
    popularity: 84,
    likes: 378,
    isIconic: true,
    isNew: false,
    tags: ['art-nouveau', 'poster', 'elegant', 'flowing', 'decorative'],
    context: {
      biography: 'Henri de Toulouse-Lautrec (1864-1901) was a French painter known for his depictions of Parisian nightlife and his innovative poster designs.',
      historicalContext: 'Created during the Belle Époque period in Paris, representing the Art Nouveau movement\'s emphasis on decorative arts and organic forms.',
      impact: 'Revolutionized poster design by treating it as fine art, influencing commercial art and establishing posters as a legitimate art form.',
      technique: 'Combined Japanese print influences with Western perspective, using flat color areas and flowing lines to create elegant, decorative compositions.'
    },
    recreationGuide: {
      steps: [
        'Sketch flowing, organic compositions with elegant figures',
        'Use flat color areas without gradual shading',
        'Create decorative typography that integrates with the image',
        'Add ornamental elements inspired by natural forms',
        'Use a limited color palette for cohesive design',
        'Balance figurative elements with decorative patterns'
      ],
      tips: [
        'Study Japanese woodblock prints for flat color techniques',
        'Use flowing, organic lines throughout the composition',
        'Make typography part of the overall decorative scheme',
        'Focus on elegance and decorative beauty'
      ],
      tools: ['Lithographic materials', 'Flat brushes', 'Typography guides', 'Japanese print references']
    }
  }
];

// Helper functions for filtering and searching
export const getDesignsByMovement = (movement: string): FamousDesign[] => {
  return FAMOUS_DESIGNS.filter(design => design.movement === movement);
};

export const getDesignsByCategory = (category: string): FamousDesign[] => {
  return FAMOUS_DESIGNS.filter(design => design.category === category);
};

export const getDesignsByDifficulty = (difficulty: 'beginner' | 'intermediate' | 'advanced'): FamousDesign[] => {
  return FAMOUS_DESIGNS.filter(design => design.difficulty === difficulty);
};

export const getIconicDesigns = (): FamousDesign[] => {
  return FAMOUS_DESIGNS.filter(design => design.isIconic);
};

export const searchDesigns = (query: string): FamousDesign[] => {
  const lowercaseQuery = query.toLowerCase();
  return FAMOUS_DESIGNS.filter(design => 
    design.title.toLowerCase().includes(lowercaseQuery) ||
    design.artist.toLowerCase().includes(lowercaseQuery) ||
    design.movement.toLowerCase().includes(lowercaseQuery) ||
    design.tags.some(tag => tag.toLowerCase().includes(lowercaseQuery)) ||
    design.description.toLowerCase().includes(lowercaseQuery)
  );
};

export const getRandomDesigns = (count: number = 5): FamousDesign[] => {
  const shuffled = [...FAMOUS_DESIGNS].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

export default FAMOUS_DESIGNS;
