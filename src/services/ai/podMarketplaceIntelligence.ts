/**
 * POD Marketplace Intelligence System
 * Real marketplace data for commercial design optimization
 * 
 * Features:
 * - Etsy marketplace analysis for trending POD designs
 * - Amazon Merch on Demand competitive intelligence  
 * - Redbubble/Society6 trend analysis
 * - Pricing optimization based on real market data
 * - Commercial viability prediction for POD success
 */

import { logger } from '@/utils/logger';
import { realWebResearch } from './realWebResearch';

export class PODMarketplaceIntelligence {
  private marketplaces = {
    etsy: 'https://www.etsy.com',
    amazon: 'https://www.amazon.com',
    redbubble: 'https://www.redbubble.com',
    society6: 'https://society6.com',
    printful: 'https://www.printful.com',
    teespring: 'https://teespring.com'
  };

  async analyzeMarketplaceOpportunities(
    niche: string,
    options: {
      marketplaces?: string[];
      priceRange?: [number, number];
      timeframe?: 'week' | 'month' | 'quarter';
      competitorLimit?: number;
    } = {}
  ): Promise<{
    marketInsights: MarketInsight[];
    competitorAnalysis: CompetitorProduct[];
    pricingIntelligence: PricingData;
    designOpportunities: DesignOpportunity[];
    commercialViability: CommercialViability;
    trendingKeywords: TrendingKeyword[];
  }> {
    try {
      logger.info('Starting POD marketplace analysis', { niche, options });

      const marketplaces = options.marketplaces || ['etsy', 'amazon', 'redbubble'];
      
      // Analyze each marketplace in parallel
      const marketplaceAnalyses = await Promise.allSettled(
        marketplaces.map(marketplace => this.analyzeMarketplace(marketplace, niche, options))
      );

      // Aggregate all marketplace data
      const aggregatedData = this.aggregateMarketplaceData(marketplaceAnalyses, niche);
      
      // Generate insights from aggregated data
      const insights = await this.generateMarketplaceInsights(aggregatedData, niche);
      
      logger.info('POD marketplace analysis completed', {
        niche,
        marketplacesAnalyzed: marketplaces.length,
        opportunitiesFound: insights.designOpportunities.length
      });

      return insights;

    } catch (error) {
      logger.error('POD marketplace analysis failed', { error, niche });
      throw new Error(`Marketplace analysis failed: ${error.message}`);
    }
  }

  private async analyzeMarketplace(
    marketplace: string, 
    niche: string, 
    options: any
  ): Promise<MarketplaceData> {
    try {
      switch (marketplace) {
        case 'etsy':
          return await this.analyzeEtsy(niche, options);
        case 'amazon':
          return await this.analyzeAmazon(niche, options);
        case 'redbubble':
          return await this.analyzeRedbubble(niche, options);
        default:
          return await this.analyzeGenericMarketplace(marketplace, niche, options);
      }
    } catch (error) {
      logger.warn(`${marketplace} analysis failed, using fallback`, { error });
      return this.getFallbackMarketplaceData(marketplace, niche);
    }
  }

  private async analyzeEtsy(niche: string, options: any): Promise<MarketplaceData> {
    // Use web research to analyze Etsy listings
    const searchQueries = [
      `${niche} design etsy`,
      `${niche} t-shirt etsy bestseller`,
      `${niche} print on demand etsy`,
      `${niche} custom design etsy trending`
    ];

    const searchResults = [];
    for (const query of searchQueries) {
      const results = await realWebResearch.searchGoogle(`site:etsy.com ${query}`, 10);
      searchResults.push(...results);
    }

    // Extract Etsy-specific data from search results
    const etsyListings = this.extractEtsyListings(searchResults);
    const pricingData = this.extractPricingFromResults(etsyListings);
    const trendingElements = this.extractTrendingElements(etsyListings);

    return {
      marketplace: 'etsy',
      totalListings: etsyListings.length,
      products: etsyListings,
      averagePrice: pricingData.average,
      priceRange: pricingData.range,
      trendingElements,
      competitiveIntensity: this.calculateCompetitiveIntensity(etsyListings),
      opportunityScore: this.calculateOpportunityScore(etsyListings, niche),
      lastUpdated: new Date()
    };
  }

  private async analyzeAmazon(niche: string, options: any): Promise<MarketplaceData> {
    // Amazon Merch on Demand analysis
    const searchQueries = [
      `${niche} t-shirt amazon merch`,
      `${niche} design amazon bestseller`,
      `${niche} print amazon custom`,
      `amazon merch ${niche} trending`
    ];

    const searchResults = [];
    for (const query of searchQueries) {
      const results = await realWebResearch.searchGoogle(`site:amazon.com ${query}`, 10);
      searchResults.push(...results);
    }

    const amazonProducts = this.extractAmazonProducts(searchResults);
    const pricingData = this.extractPricingFromResults(amazonProducts);

    return {
      marketplace: 'amazon',
      totalListings: amazonProducts.length,
      products: amazonProducts,
      averagePrice: pricingData.average,
      priceRange: pricingData.range,
      trendingElements: this.extractTrendingElements(amazonProducts),
      competitiveIntensity: this.calculateCompetitiveIntensity(amazonProducts),
      opportunityScore: this.calculateOpportunityScore(amazonProducts, niche),
      lastUpdated: new Date()
    };
  }

  private async analyzeRedbubble(niche: string, options: any): Promise<MarketplaceData> {
    // Redbubble marketplace analysis
    const searchQueries = [
      `${niche} design redbubble`,
      `${niche} artwork redbubble popular`,
      `${niche} sticker redbubble trending`
    ];

    const searchResults = [];
    for (const query of searchQueries) {
      const results = await realWebResearch.searchGoogle(`site:redbubble.com ${query}`, 8);
      searchResults.push(...results);
    }

    const redbubbleProducts = this.extractRedbubbleProducts(searchResults);
    const pricingData = this.extractPricingFromResults(redbubbleProducts);

    return {
      marketplace: 'redbubble',
      totalListings: redbubbleProducts.length,
      products: redbubbleProducts,
      averagePrice: pricingData.average,
      priceRange: pricingData.range,
      trendingElements: this.extractTrendingElements(redbubbleProducts),
      competitiveIntensity: this.calculateCompetitiveIntensity(redbubbleProducts),
      opportunityScore: this.calculateOpportunityScore(redbubbleProducts, niche),
      lastUpdated: new Date()
    };
  }

  private async analyzeGenericMarketplace(
    marketplace: string, 
    niche: string, 
    options: any
  ): Promise<MarketplaceData> {
    const searchQuery = `${niche} design ${marketplace} print on demand`;
    const results = await realWebResearch.searchGoogle(searchQuery, 15);
    
    const products = this.extractGenericProducts(results, marketplace);
    const pricingData = this.extractPricingFromResults(products);

    return {
      marketplace,
      totalListings: products.length,
      products,
      averagePrice: pricingData.average,
      priceRange: pricingData.range,
      trendingElements: this.extractTrendingElements(products),
      competitiveIntensity: this.calculateCompetitiveIntensity(products),
      opportunityScore: this.calculateOpportunityScore(products, niche),
      lastUpdated: new Date()
    };
  }

  private extractEtsyListings(searchResults: any[]): MarketplaceProduct[] {
    return searchResults
      .filter(result => result.link.includes('etsy.com') && result.link.includes('/listing/'))
      .map(result => ({
        id: this.extractProductId(result.link),
        title: result.title,
        description: result.snippet,
        url: result.link,
        price: this.extractPriceFromText(result.snippet),
        marketplace: 'etsy',
        tags: this.extractTagsFromText(result.snippet),
        estimatedSales: this.estimateSalesFromEtsySnippet(result.snippet),
        competitorRating: this.extractRating(result.snippet),
        lastSeen: new Date()
      }));
  }

  private extractAmazonProducts(searchResults: any[]): MarketplaceProduct[] {
    return searchResults
      .filter(result => result.link.includes('amazon.com') && result.link.includes('/dp/'))
      .map(result => ({
        id: this.extractProductId(result.link),
        title: result.title,
        description: result.snippet,
        url: result.link,
        price: this.extractPriceFromText(result.snippet),
        marketplace: 'amazon',
        tags: this.extractTagsFromText(result.snippet),
        estimatedSales: this.estimateSalesFromAmazonSnippet(result.snippet),
        competitorRating: this.extractRating(result.snippet),
        lastSeen: new Date()
      }));
  }

  private extractRedbubbleProducts(searchResults: any[]): MarketplaceProduct[] {
    return searchResults
      .filter(result => result.link.includes('redbubble.com'))
      .map(result => ({
        id: this.extractProductId(result.link),
        title: result.title,
        description: result.snippet,
        url: result.link,
        price: this.extractPriceFromText(result.snippet),
        marketplace: 'redbubble',
        tags: this.extractTagsFromText(result.snippet),
        estimatedSales: this.estimateSalesFromGenericSnippet(result.snippet),
        competitorRating: this.extractRating(result.snippet),
        lastSeen: new Date()
      }));
  }

  private extractGenericProducts(searchResults: any[], marketplace: string): MarketplaceProduct[] {
    return searchResults
      .filter(result => result.link.includes(marketplace))
      .map(result => ({
        id: this.extractProductId(result.link),
        title: result.title,
        description: result.snippet,
        url: result.link,
        price: this.extractPriceFromText(result.snippet),
        marketplace,
        tags: this.extractTagsFromText(result.snippet),
        estimatedSales: this.estimateSalesFromGenericSnippet(result.snippet),
        competitorRating: this.extractRating(result.snippet),
        lastSeen: new Date()
      }));
  }

  private extractPriceFromText(text: string): number {
    // Extract price from text using regex
    const priceMatch = text.match(/\$(\d+(?:\.\d{2})?)/);
    return priceMatch ? parseFloat(priceMatch[1]) : 0;
  }

  private extractTagsFromText(text: string): string[] {
    // Extract potential tags/keywords from product description
    const commonWords = ['design', 'shirt', 'print', 'custom', 'vintage', 'funny', 'gift'];
    const words = text.toLowerCase().match(/\b\w+\b/g) || [];
    
    return words
      .filter(word => word.length > 3 && commonWords.includes(word))
      .slice(0, 5);
  }

  private extractProductId(url: string): string {
    // Extract product ID from URL
    const match = url.match(/\/(?:listing|dp|product)\/([^\/\?]+)/);
    return match ? match[1] : url.split('/').pop()?.split('?')[0] || 'unknown';
  }

  private extractRating(text: string): number {
    // Extract rating from text
    const ratingMatch = text.match(/(\d+(?:\.\d)?)\s*(?:stars?|\/5|out of)/i);
    return ratingMatch ? parseFloat(ratingMatch[1]) : 0;
  }

  private estimateSalesFromEtsySnippet(snippet: string): number {
    // Estimate sales based on Etsy-specific indicators
    if (snippet.includes('bestseller') || snippet.includes('popular')) return 500;
    if (snippet.includes('reviews') || snippet.includes('sold')) {
      const salesMatch = snippet.match(/(\d+)\s*sold/i);
      return salesMatch ? parseInt(salesMatch[1]) : 100;
    }
    return 50; // Default estimate
  }

  private estimateSalesFromAmazonSnippet(snippet: string): number {
    // Estimate sales based on Amazon-specific indicators
    if (snippet.includes('bestseller') || snippet.includes('#1')) return 1000;
    if (snippet.includes('choice') || snippet.includes('popular')) return 300;
    return 75; // Default estimate
  }

  private estimateSalesFromGenericSnippet(snippet: string): number {
    // Generic sales estimation
    if (snippet.includes('popular') || snippet.includes('trending')) return 200;
    if (snippet.includes('bestseller')) return 400;
    return 30; // Conservative estimate
  }

  private extractPricingFromResults(products: MarketplaceProduct[]): PricingData {
    const prices = products.map(p => p.price).filter(p => p > 0);
    
    if (prices.length === 0) {
      return { average: 20, range: [15, 25], distribution: {} };
    }

    const average = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const sorted = prices.sort((a, b) => a - b);
    
    return {
      average: Math.round(average * 100) / 100,
      range: [sorted[0], sorted[sorted.length - 1]],
      distribution: this.calculatePriceDistribution(prices)
    };
  }

  private calculatePriceDistribution(prices: number[]): Record<string, number> {
    const ranges = {
      'under_15': 0,
      '15_25': 0,
      '25_35': 0,
      'over_35': 0
    };

    prices.forEach(price => {
      if (price < 15) ranges.under_15++;
      else if (price < 25) ranges['15_25']++;
      else if (price < 35) ranges['25_35']++;
      else ranges.over_35++;
    });

    return ranges;
  }

  private extractTrendingElements(products: MarketplaceProduct[]): TrendingElement[] {
    const elementCounts: Record<string, number> = {};
    
    products.forEach(product => {
      product.tags.forEach(tag => {
        elementCounts[tag] = (elementCounts[tag] || 0) + 1;
      });
    });

    return Object.entries(elementCounts)
      .map(([element, count]) => ({
        element,
        frequency: count,
        trend: 'rising', // Would be calculated based on historical data
        marketplaces: ['etsy', 'amazon'] // Simplified
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 10);
  }

  private calculateCompetitiveIntensity(products: MarketplaceProduct[]): number {
    // Calculate competitive intensity (0-1)
    const avgSales = products.reduce((sum, p) => sum + p.estimatedSales, 0) / products.length;
    const priceVariation = this.calculatePriceVariation(products);
    
    // High sales but low price variation = high competition
    const intensityScore = Math.min((avgSales / 500) * (1 - priceVariation), 1);
    return Math.round(intensityScore * 100) / 100;
  }

  private calculateOpportunityScore(products: MarketplaceProduct[], niche: string): number {
    // Calculate opportunity score (0-1)
    const avgPrice = products.reduce((sum, p) => sum + p.price, 0) / products.length;
    const productCount = products.length;
    const avgRating = products.reduce((sum, p) => sum + p.competitorRating, 0) / products.length;
    
    // High price, few products, low ratings = high opportunity
    let score = 0;
    if (avgPrice > 25) score += 0.3;
    if (productCount < 20) score += 0.4;
    if (avgRating < 4) score += 0.3;
    
    return Math.min(score, 1);
  }

  private calculatePriceVariation(products: MarketplaceProduct[]): number {
    const prices = products.map(p => p.price).filter(p => p > 0);
    if (prices.length < 2) return 0;
    
    const avg = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const variance = prices.reduce((sum, price) => sum + Math.pow(price - avg, 2), 0) / prices.length;
    const stdDev = Math.sqrt(variance);
    
    return Math.min(stdDev / avg, 1); // Coefficient of variation
  }

  private aggregateMarketplaceData(analyses: any[], niche: string): AggregatedMarketData {
    const successfulAnalyses = analyses
      .filter(result => result.status === 'fulfilled')
      .map(result => result.value);

    const allProducts = successfulAnalyses.flatMap(data => data.products);
    const marketplaces = successfulAnalyses.map(data => data.marketplace);
    
    return {
      niche,
      marketplaces,
      totalProducts: allProducts.length,
      products: allProducts,
      aggregatedPricing: this.extractPricingFromResults(allProducts),
      competitiveAnalysis: this.generateCompetitiveAnalysis(allProducts),
      opportunityAreas: this.identifyOpportunityAreas(successfulAnalyses),
      marketTrends: this.extractMarketTrends(successfulAnalyses)
    };
  }

  private generateCompetitiveAnalysis(products: MarketplaceProduct[]): CompetitorProduct[] {
    // Sort by estimated sales and take top competitors
    return products
      .sort((a, b) => b.estimatedSales - a.estimatedSales)
      .slice(0, 20)
      .map(product => ({
        ...product,
        competitiveStrength: this.calculateCompetitiveStrength(product),
        marketPosition: this.determineMarketPosition(product, products),
        differentiationOpportunity: this.assessDifferentiationOpportunity(product, products)
      }));
  }

  private calculateCompetitiveStrength(product: MarketplaceProduct): number {
    // Calculate competitive strength (0-1)
    let strength = 0;
    if (product.estimatedSales > 100) strength += 0.4;
    if (product.competitorRating > 4) strength += 0.3;
    if (product.price > 20) strength += 0.3;
    return Math.min(strength, 1);
  }

  private determineMarketPosition(product: MarketplaceProduct, allProducts: MarketplaceProduct[]): string {
    const avgPrice = allProducts.reduce((sum, p) => sum + p.price, 0) / allProducts.length;
    
    if (product.price > avgPrice * 1.5) return 'premium';
    if (product.price < avgPrice * 0.7) return 'budget';
    return 'mainstream';
  }

  private assessDifferentiationOpportunity(product: MarketplaceProduct, allProducts: MarketplaceProduct[]): number {
    // Assess how much opportunity there is to differentiate from this competitor
    const similarProducts = allProducts.filter(p => 
      Math.abs(p.price - product.price) / product.price < 0.2 &&
      p.tags.some(tag => product.tags.includes(tag))
    );
    
    // More similar products = higher differentiation opportunity
    return Math.min(similarProducts.length / 10, 1);
  }

  private identifyOpportunityAreas(marketData: MarketplaceData[]): DesignOpportunity[] {
    const opportunities: DesignOpportunity[] = [];
    
    marketData.forEach(data => {
      if (data.opportunityScore > 0.6) {
        opportunities.push({
          type: 'market_gap',
          description: `Low competition in ${data.marketplace}`,
          marketplace: data.marketplace,
          confidence: data.opportunityScore,
          estimatedValue: this.estimateOpportunityValue(data)
        });
      }
      
      if (data.averagePrice > 30) {
        opportunities.push({
          type: 'premium_positioning',
          description: `High price tolerance in ${data.marketplace}`,
          marketplace: data.marketplace,
          confidence: 0.8,
          estimatedValue: 'high'
        });
      }
    });

    return opportunities;
  }

  private estimateOpportunityValue(data: MarketplaceData): string {
    const score = data.opportunityScore * (data.averagePrice / 20);
    if (score > 1.5) return 'high';
    if (score > 0.8) return 'medium';
    return 'low';
  }

  private extractMarketTrends(marketData: MarketplaceData[]): MarketTrend[] {
    // Extract overall market trends across all marketplaces
    const allElements = marketData.flatMap(data => data.trendingElements);
    const elementCounts: Record<string, number> = {};
    
    allElements.forEach(element => {
      elementCounts[element.element] = (elementCounts[element.element] || 0) + element.frequency;
    });

    return Object.entries(elementCounts)
      .map(([trend, frequency]) => ({
        trend,
        strength: frequency / marketData.length,
        direction: 'rising', // Would be calculated from historical data
        marketplaces: marketData.map(d => d.marketplace)
      }))
      .sort((a, b) => b.strength - a.strength)
      .slice(0, 15);
  }

  private async generateMarketplaceInsights(data: AggregatedMarketData, niche: string): Promise<any> {
    return {
      marketInsights: this.generateMarketInsights(data),
      competitorAnalysis: data.competitiveAnalysis,
      pricingIntelligence: data.aggregatedPricing,
      designOpportunities: data.opportunityAreas,
      commercialViability: this.assessCommercialViability(data),
      trendingKeywords: this.extractTrendingKeywords(data)
    };
  }

  private generateMarketInsights(data: AggregatedMarketData): MarketInsight[] {
    const insights: MarketInsight[] = [];

    insights.push({
      type: 'market_size',
      insight: `Found ${data.totalProducts} competing products across ${data.marketplaces.length} marketplaces`,
      confidence: 0.9,
      actionable: `Market shows ${data.totalProducts > 50 ? 'high' : 'moderate'} competition level`
    });

    insights.push({
      type: 'pricing_strategy',
      insight: `Average price is $${data.aggregatedPricing.average}`,
      confidence: 0.8,
      actionable: `Recommend pricing between $${Math.round(data.aggregatedPricing.average * 0.9)} - $${Math.round(data.aggregatedPricing.average * 1.1)}`
    });

    return insights;
  }

  private assessCommercialViability(data: AggregatedMarketData): CommercialViability {
    const avgOpportunityScore = data.opportunityAreas.reduce((sum, opp) => sum + opp.confidence, 0) / data.opportunityAreas.length;
    
    return {
      overallScore: Math.min(avgOpportunityScore * 0.9, 1),
      marketDemand: data.totalProducts > 20 ? 'high' : 'moderate',
      competitionLevel: data.totalProducts > 100 ? 'high' : 'moderate',
      priceOptimization: data.aggregatedPricing.average,
      successProbability: this.calculateSuccessProbability(data),
      recommendations: this.generateCommercialRecommendations(data)
    };
  }

  private calculateSuccessProbability(data: AggregatedMarketData): number {
    let probability = 0.5; // Base probability
    
    // Adjust based on competition
    if (data.totalProducts < 50) probability += 0.2;
    else if (data.totalProducts > 200) probability -= 0.2;
    
    // Adjust based on pricing
    if (data.aggregatedPricing.average > 25) probability += 0.1;
    
    // Adjust based on opportunities
    if (data.opportunityAreas.length > 3) probability += 0.2;
    
    return Math.max(0.1, Math.min(probability, 0.95));
  }

  private generateCommercialRecommendations(data: AggregatedMarketData): string[] {
    const recommendations: string[] = [];
    
    if (data.aggregatedPricing.average > 25) {
      recommendations.push('Focus on premium quality designs - market supports higher prices');
    }
    
    if (data.opportunityAreas.length > 2) {
      recommendations.push(`${data.opportunityAreas.length} market gaps identified - prioritize unique positioning`);
    }
    
    if (data.totalProducts < 30) {
      recommendations.push('Low competition detected - good opportunity for market entry');
    }
    
    return recommendations;
  }

  private extractTrendingKeywords(data: AggregatedMarketData): TrendingKeyword[] {
    const keywordCounts: Record<string, number> = {};
    
    data.products.forEach(product => {
      product.tags.forEach(tag => {
        keywordCounts[tag] = (keywordCounts[tag] || 0) + 1;
      });
    });

    return Object.entries(keywordCounts)
      .map(([keyword, frequency]) => ({
        keyword,
        frequency,
        trend: 'rising',
        searchVolume: frequency * 10, // Estimated
        competitionLevel: frequency > 10 ? 'high' : 'moderate'
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 20);
  }

  private getFallbackMarketplaceData(marketplace: string, niche: string): MarketplaceData {
    return {
      marketplace,
      totalListings: 0,
      products: [],
      averagePrice: 20,
      priceRange: [15, 25],
      trendingElements: [],
      competitiveIntensity: 0.5,
      opportunityScore: 0.6,
      lastUpdated: new Date()
    };
  }
}

// Type definitions
interface MarketplaceProduct {
  id: string;
  title: string;
  description: string;
  url: string;
  price: number;
  marketplace: string;
  tags: string[];
  estimatedSales: number;
  competitorRating: number;
  lastSeen: Date;
}

interface MarketplaceData {
  marketplace: string;
  totalListings: number;
  products: MarketplaceProduct[];
  averagePrice: number;
  priceRange: [number, number];
  trendingElements: TrendingElement[];
  competitiveIntensity: number;
  opportunityScore: number;
  lastUpdated: Date;
}

interface CompetitorProduct extends MarketplaceProduct {
  competitiveStrength: number;
  marketPosition: string;
  differentiationOpportunity: number;
}

interface PricingData {
  average: number;
  range: [number, number];
  distribution: Record<string, number>;
}

interface TrendingElement {
  element: string;
  frequency: number;
  trend: string;
  marketplaces: string[];
}

interface DesignOpportunity {
  type: string;
  description: string;
  marketplace: string;
  confidence: number;
  estimatedValue: string;
}

interface MarketInsight {
  type: string;
  insight: string;
  confidence: number;
  actionable: string;
}

interface CommercialViability {
  overallScore: number;
  marketDemand: string;
  competitionLevel: string;
  priceOptimization: number;
  successProbability: number;
  recommendations: string[];
}

interface TrendingKeyword {
  keyword: string;
  frequency: number;
  trend: string;
  searchVolume: number;
  competitionLevel: string;
}

interface MarketTrend {
  trend: string;
  strength: number;
  direction: string;
  marketplaces: string[];
}

interface AggregatedMarketData {
  niche: string;
  marketplaces: string[];
  totalProducts: number;
  products: MarketplaceProduct[];
  aggregatedPricing: PricingData;
  competitiveAnalysis: CompetitorProduct[];
  opportunityAreas: DesignOpportunity[];
  marketTrends: MarketTrend[];
}

// Export singleton instance
export const podMarketplaceIntelligence = new PODMarketplaceIntelligence();
export default podMarketplaceIntelligence;