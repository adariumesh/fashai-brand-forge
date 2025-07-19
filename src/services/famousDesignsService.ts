
import { FAMOUS_DESIGNS, FamousDesign } from '@/data/famousDesigns';

export class FamousDesignsService {
  private designs: FamousDesign[] = [...FAMOUS_DESIGNS];

  async getFamousDesigns(): Promise<FamousDesign[]> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500));
    return this.designs;
  }

  async likeDesign(designId: string): Promise<void> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const designIndex = this.designs.findIndex(design => design.id === designId);
    if (designIndex !== -1) {
      this.designs[designIndex].likes += 1;
    }
  }

  async getDesignById(id: string): Promise<FamousDesign | null> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return this.designs.find(design => design.id === id) || null;
  }

  async searchDesigns(query: string): Promise<FamousDesign[]> {
    await new Promise(resolve => setTimeout(resolve, 400));
    const lowercaseQuery = query.toLowerCase();
    return this.designs.filter(design => 
      design.title.toLowerCase().includes(lowercaseQuery) ||
      design.artist.toLowerCase().includes(lowercaseQuery) ||
      design.movement.toLowerCase().includes(lowercaseQuery) ||
      design.tags.some(tag => tag.toLowerCase().includes(lowercaseQuery)) ||
      design.description.toLowerCase().includes(lowercaseQuery)
    );
  }

  async getDesignsByMovement(movement: string): Promise<FamousDesign[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return this.designs.filter(design => design.movement === movement);
  }

  async getDesignsByCategory(category: string): Promise<FamousDesign[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return this.designs.filter(design => design.category === category);
  }

  async getDesignsByDifficulty(difficulty: 'beginner' | 'intermediate' | 'advanced'): Promise<FamousDesign[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return this.designs.filter(design => design.difficulty === difficulty);
  }

  async getIconicDesigns(): Promise<FamousDesign[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    return this.designs.filter(design => design.isIconic);
  }

  async getRandomDesigns(count: number = 5): Promise<FamousDesign[]> {
    await new Promise(resolve => setTimeout(resolve, 300));
    const shuffled = [...this.designs].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }
}

export const famousDesignsService = new FamousDesignsService();
