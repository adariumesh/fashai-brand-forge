// Test 4K Enhancement Pipeline Integration
// This tests communication between frontend service and backend Edge Function

import { optimizedEnhancementService } from './src/lib/optimizedEnhancementService.ts';

const testImageUrl = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=400&fit=crop&q=80';

console.log('🧪 Testing 4K Enhancement Pipeline...');
console.log('Image URL:', testImageUrl);

async function testEnhancement() {
  try {
    const result = await optimizedEnhancementService.enhance4K(testImageUrl, {
      quality: 'high',
      scaleFactor: 4,
      userId: 'test-user'
    });
    
    console.log('✅ Enhancement Result:', {
      success: result.success,
      processingTime: result.processingTime,
      scaleFactor: result.scaleFactor,
      hasEnhancedUrl: !!result.enhancedImageUrl,
      error: result.error
    });
    
    if (result.success && result.processingTime < 90000) {
      console.log('🎯 Phase 1 Success: Enhancement completed within 90s requirement');
    } else if (result.processingTime >= 90000) {
      console.log('⚠️ Phase 1 Issue: Enhancement took too long');
    }
    
  } catch (error) {
    console.error('❌ Enhancement Test Failed:', error);
  }
}

// Also test service health
async function testServiceHealth() {
  try {
    const health = await optimizedEnhancementService.getServiceHealth();
    console.log('🏥 Service Health:', health);
  } catch (error) {
    console.error('❌ Health Check Failed:', error);
  }
}

testServiceHealth();
testEnhancement();