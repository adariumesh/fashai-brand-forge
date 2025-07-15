import { PromptEngineering, AdvancedPromptEngine, PromptConfig } from '../promptEngineering';

/**
 * IMPORTANT: All prompts in this test file are TEST FIXTURES ONLY
 * These are NOT real user prompts or "surprise me" prompts
 * They are hardcoded test cases designed to validate the analysis logic
 * NO API CALLS are made - everything is mocked for testing
 */

describe('AdvancedPromptEngine', () => {
  describe('analyzeUserPrompt', () => {
    test('should detect style from user input', () => {
      const testCases = [
        { input: 'create a minimal cat logo', expected: { style: 'minimalist' } },
        { input: 'vintage retro motorcycle design', expected: { style: 'vintage' } },
        { input: 'artistic creative painting', expected: { style: 'artistic' } },
        { input: 'bold strong impact design', expected: { style: 'bold' } },
        { input: 'professional corporate logo', expected: { style: 'professional' } },
        { input: 'fun playful design', expected: { style: 'playful' } },
      ];

      testCases.forEach(({ input, expected }) => {
        const result = PromptEngineering.analyze(input);
        expect(result.style).toBe(expected.style);
      });
    });

    test('should detect category from user input', () => {
      const testCases = [
        { input: 'create text with typography', expected: { category: 'text' } },
        { input: 'design a company logo', expected: { category: 'logo' } },
        { input: 'repeating pattern design', expected: { category: 'pattern' } },
        { input: 'character mascot design', expected: { category: 'character' } },
        { input: 'abstract modern design', expected: { category: 'abstract' } },
      ];

      testCases.forEach(({ input, expected }) => {
        const result = PromptEngineering.analyze(input);
        expect(result.category).toBe(expected.category);
      });
    });

    test('should detect mood from user input', () => {
      const testCases = [
        { input: 'professional business card', expected: { mood: 'professional' } },
        { input: 'edgy rebellious punk rock', expected: { mood: 'edgy' } },
        { input: 'fun playful children design', expected: { mood: 'playful' } },
        { input: 'elegant luxury premium', expected: { mood: 'elegant' } },
        { input: 'energetic dynamic active', expected: { mood: 'energetic' } },
        { input: 'calm peaceful zen', expected: { mood: 'calm' } },
      ];

      testCases.forEach(({ input, expected }) => {
        const result = PromptEngineering.analyze(input);
        expect(result.mood).toBe(expected.mood);
      });
    });

    test('should detect target audience', () => {
      const testCases = [
        { input: 'kid friendly children design', expected: { targetAudience: 'kids' } },
        { input: 'teen youth trendy', expected: { targetAudience: 'teens' } },
        { input: 'corporate business professional', expected: { targetAudience: 'corporate' } },
      ];

      testCases.forEach(({ input, expected }) => {
        const result = PromptEngineering.analyze(input);
        expect(result.targetAudience).toBe(expected.targetAudience);
      });
    });

    test('should detect complexity indicators', () => {
      const testCases = [
        { input: 'simple minimal basic', expected: { complexity: 'simple' } },
        { input: 'detailed intricate complex', expected: { complexity: 'complex' } },
      ];

      testCases.forEach(({ input, expected }) => {
        const result = PromptEngineering.analyze(input);
        expect(result.complexity).toBe(expected.complexity);
      });
    });

    test('should detect quality requirements', () => {
      const testCases = [
        { input: 'premium high quality professional', expected: { printQuality: 'premium' } },
        { input: 'quick draft mockup', expected: { printQuality: 'draft' } },
      ];

      testCases.forEach(({ input, expected }) => {
        const result = PromptEngineering.analyze(input);
        expect(result.printQuality).toBe(expected.printQuality);
      });
    });

    test('should extract color mentions', () => {
      const input = 'create a red and blue design with some green accents';
      const result = PromptEngineering.analyze(input);

      expect(result.colors).toEqual(expect.arrayContaining(['red', 'blue', 'green']));
      expect(result.colors).toHaveLength(3);
    });

    test('should handle empty or minimal input', () => {
      const result = PromptEngineering.analyze('');
      
      expect(result).toEqual({});
    });
  });

  describe('enhanceForTShirtDesign', () => {
    test('should generate comprehensive enhanced prompt', () => {
      const config: PromptConfig = {
        userPrompt: 'cat logo',
        style: 'minimalist',
        category: 'logo',
        mood: 'professional',
        colors: ['blue', 'white'],
        complexity: 'simple',
        printQuality: 'premium',
        targetAudience: 'corporate',
      };

      const result = PromptEngineering.enhance(config);

      expect(result.enhancedPrompt).toContain('cat logo');
      expect(result.enhancedPrompt).toContain('minimalist');
      expect(result.enhancedPrompt).toContain('logo');
      expect(result.enhancedPrompt).toContain('professional');
      expect(result.enhancedPrompt).toContain('blue, white');
      expect(result.enhancedPrompt).toContain('transparent background');
      expect(result.enhancedPrompt).toContain('print-ready');
    });

    test('should include technical specifications', () => {
      const config: PromptConfig = {
        userPrompt: 'simple design',
        printQuality: 'premium',
      };

      const result = PromptEngineering.enhance(config);

      expect(result.enhancedPrompt).toContain('3000x3000 pixels');
      expect(result.enhancedPrompt).toContain('PNG format');
      expect(result.enhancedPrompt).toContain('alpha transparency');
      expect(result.enhancedPrompt).toContain('scalable');
    });

    test('should generate appropriate negative prompt', () => {
      const config: PromptConfig = {
        userPrompt: 'test design',
      };

      const result = PromptEngineering.enhance(config);

      expect(result.negativePrompt).toContain('background imagery');
      expect(result.negativePrompt).toContain('low resolution');
      expect(result.negativePrompt).toContain('pixelated');
      expect(result.negativePrompt).toContain('copyright material');
    });

    test('should recommend appropriate service based on complexity', () => {
      const simpleConfig: PromptConfig = {
        userPrompt: 'simple icon',
        complexity: 'simple',
        printQuality: 'draft',
      };

      const complexConfig: PromptConfig = {
        userPrompt: 'detailed illustration',
        complexity: 'complex',
        printQuality: 'premium',
      };

      const simpleResult = PromptEngineering.enhance(simpleConfig);
      const complexResult = PromptEngineering.enhance(complexConfig);

      expect(simpleResult.recommendedService).toBe('quick');
      expect(complexResult.recommendedService).toBe('dalle3');
    });

    test('should adjust quality modifiers based on print quality', () => {
      const draftConfig: PromptConfig = {
        userPrompt: 'test',
        printQuality: 'draft',
      };

      const premiumConfig: PromptConfig = {
        userPrompt: 'test',
        printQuality: 'premium',
      };

      const draftResult = PromptEngineering.enhance(draftConfig);
      const premiumResult = PromptEngineering.enhance(premiumConfig);

      expect(premiumResult.qualityModifiers).toContain('ultra high quality');
      expect(premiumResult.qualityModifiers).toContain('museum grade');
      expect(draftResult.qualityModifiers).not.toContain('ultra high quality');
    });
  });

  describe('analyzeComplexity', () => {
    test('should analyze complexity correctly', () => {
      const simpleConfig: PromptConfig = {
        userPrompt: 'cat',
        style: 'minimalist',
        category: 'logo',
        printQuality: 'draft',
      };

      const complexConfig: PromptConfig = {
        userPrompt: 'detailed intricate realistic cyberpunk cityscape with flying cars and neon lights',
        style: 'artistic',
        category: 'illustration',
        colors: ['red', 'blue', 'green', 'purple', 'yellow'],
        printQuality: 'premium',
      };

      const simpleResult = (AdvancedPromptEngine as any).analyzeComplexity(simpleConfig);
      const complexResult = (AdvancedPromptEngine as any).analyzeComplexity(complexConfig);

      expect(simpleResult).toBe('simple');
      expect(complexResult).toBe('complex');
    });

    test('should handle medium complexity', () => {
      // Score calculation: artistic(2) + logo(1) = 3 points = medium
      const mediumConfig: PromptConfig = {
        userPrompt: 'cat logo',
        style: 'artistic',
        category: 'logo',
        printQuality: 'standard',
      };

      const result = (AdvancedPromptEngine as any).analyzeComplexity(mediumConfig);
      expect(result).toBe('medium');
    });
  });

  describe('buildAIRequest', () => {
    test('should build correct AI request parameters', () => {
      const config: PromptConfig = {
        userPrompt: 'detailed intricate realistic cyberpunk cityscape with flying cars and neon lights reflecting in the rain',
        style: 'artistic',
        category: 'illustration',
        colors: ['red', 'blue', 'green', 'purple', 'yellow'],
        printQuality: 'premium',
      };

      const result = PromptEngineering.buildAIRequest(config);

      expect(result.type).toBe('text-to-image');
      expect(result.complexity).toBe('complex');
      expect(result.priority).toBe('high');
      expect(result.qualityRequirement).toBe(9);
    });

    test('should set priority based on print quality', () => {
      const standardConfig: PromptConfig = {
        userPrompt: 'test',
        printQuality: 'standard',
      };

      const premiumConfig: PromptConfig = {
        userPrompt: 'test',
        printQuality: 'premium',
      };

      const standardResult = PromptEngineering.buildAIRequest(standardConfig);
      const premiumResult = PromptEngineering.buildAIRequest(premiumConfig);

      expect(standardResult.priority).toBe('normal');
      expect(premiumResult.priority).toBe('high');
    });

    test('should set quality requirement based on print quality', () => {
      const draftConfig: PromptConfig = {
        userPrompt: 'test',
        printQuality: 'draft',
      };

      const premiumConfig: PromptConfig = {
        userPrompt: 'test',
        printQuality: 'premium',
      };

      const draftResult = PromptEngineering.buildAIRequest(draftConfig);
      const premiumResult = PromptEngineering.buildAIRequest(premiumConfig);

      expect(draftResult.qualityRequirement).toBe(7);
      expect(premiumResult.qualityRequirement).toBe(9);
    });
  });

  describe('Integration with PromptEngineering exports', () => {
    test('should export convenience functions', () => {
      expect(typeof PromptEngineering.enhance).toBe('function');
      expect(typeof PromptEngineering.analyze).toBe('function');
      expect(typeof PromptEngineering.buildAIRequest).toBe('function');
    });

    test('should maintain consistency between methods', () => {
      const userPrompt = 'artistic cat illustration for kids';
      
      const analysis = PromptEngineering.analyze(userPrompt);
      const config: PromptConfig = {
        userPrompt,
        ...analysis,
      };
      
      const enhanced = PromptEngineering.enhance(config);
      const aiRequest = PromptEngineering.buildAIRequest(config);

      expect(enhanced.estimatedComplexity).toBe(aiRequest.complexity);
      expect(enhanced.enhancedPrompt).toContain(userPrompt);
    });
  });

  describe('Edge Cases', () => {
    test('should handle undefined/null values gracefully', () => {
      const config: PromptConfig = {
        userPrompt: 'test',
        style: undefined as any,
        category: undefined as any,
        mood: undefined as any,
      };

      const result = PromptEngineering.enhance(config);

      expect(result.enhancedPrompt).toContain('test');
      expect(result.enhancedPrompt).toContain('modern'); // default style
      expect(result.enhancedPrompt).toContain('graphic'); // default category
    });

    test('should handle very long prompts', () => {
      const longPrompt = 'detailed intricate realistic photorealistic '.repeat(20);
      const config: PromptConfig = {
        userPrompt: longPrompt,
        style: 'artistic',
        printQuality: 'premium',
      };

      const result = PromptEngineering.enhance(config);

      expect(result.enhancedPrompt).toContain(longPrompt);
      expect(result.estimatedComplexity).toBe('complex'); // Long prompts should be complex
    });

    test('should handle special characters in prompts', () => {
      const specialPrompt = 'design with $pecial ch@racters & symbols!';
      const config: PromptConfig = {
        userPrompt: specialPrompt,
      };

      const result = PromptEngineering.enhance(config);

      expect(result.enhancedPrompt).toContain(specialPrompt);
      expect(result.negativePrompt).toBeTruthy();
    });
  });
});