// Quick test to validate the wrapper structure
import { multiAgentOCIL } from './src/services/ai/multiAgentOCIL-wrapper.js';

console.log('Testing wrapper structure...');
console.log('multiAgentOCIL methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(multiAgentOCIL)));

// Test if the method exists
if (typeof multiAgentOCIL.executeEnhancedAgenticWorkflow === 'function') {
  console.log('✅ executeEnhancedAgenticWorkflow method exists');
} else {
  console.log('❌ executeEnhancedAgenticWorkflow method missing');
}