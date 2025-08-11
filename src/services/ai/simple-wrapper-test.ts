/**
 * Simple test to isolate the dynamic import issue
 */

// Test if we can import the main file statically first
console.log('Testing direct imports...');

try {
  // Try importing directly
  import { executeEnhancedWorkflow } from './multiAgentOCIL';
  console.log('✅ Direct import successful');
} catch (error) {
  console.error('❌ Direct import failed:', error);
}

// Export a simple test function
export async function testWrapper() {
  try {
    console.log('Testing dynamic import...');
    
    // Try the same dynamic import that the conversational bridge uses
    const { executeEnhancedWorkflow } = await import('./multiAgentOCIL');
    
    console.log('✅ Dynamic import successful');
    console.log('executeEnhancedWorkflow type:', typeof executeEnhancedWorkflow);
    
    return {
      success: true,
      message: 'Dynamic import working'
    };
    
  } catch (error) {
    console.error('❌ Dynamic import failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}