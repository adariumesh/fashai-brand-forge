/**
 * Test GPT-4 API Connection
 * Validates OpenAI API key and GPT-4 access
 */

import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage } from '@langchain/core/messages';
import 'dotenv/config';

async function testGPT4Connection() {
  console.log('🔥 TESTING GPT-4 CONNECTION...');
  
  try {
    // Get API key from environment
    const apiKey = process.env.VITE_OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('VITE_OPENAI_API_KEY not found in environment');
    }
    
    console.log('✅ API Key found:', apiKey.substring(0, 10) + '...');
    
    // Initialize GPT-4 model
    const llm = new ChatOpenAI({
      modelName: 'gpt-4-1106-preview',
      temperature: 0.3,
      maxTokens: 100,
      apiKey: apiKey,  // Changed from openAIApiKey to apiKey
    });
    
    console.log('✅ GPT-4 model initialized');
    
    // Test basic connection
    const testMessage = new HumanMessage('Test connection. Respond with exactly: REAL_AI_CONNECTED');
    const startTime = Date.now();
    
    console.log('🧠 Making GPT-4 API call...');
    const result = await llm.invoke([testMessage]);
    
    const responseTime = Date.now() - startTime;
    console.log(`✅ GPT-4 Response (${responseTime}ms):`, result.content);
    
    // Validate response
    if (result.content.includes('REAL_AI_CONNECTED')) {
      console.log('🎉 SUCCESS: Real GPT-4 AI connection working!');
      
      // Test intelligent analysis
      console.log('\n🧠 Testing intelligent analysis...');
      const analysisMessage = new HumanMessage(`
        Analyze this design request and respond with JSON:
        "I want a cool dragon design for bikers"
        
        Return: {"confidence": 0.8, "readyToGenerate": true, "reasoning": ["analysis step"]}
      `);
      
      const analysisResult = await llm.invoke([analysisMessage]);
      console.log('🧠 Analysis Result:', analysisResult.content);
      
      try {
        const parsed = JSON.parse(analysisResult.content);
        if (parsed.confidence && parsed.readyToGenerate !== undefined) {
          console.log('🎉 SUCCESS: Intelligent analysis working!');
          return true;
        }
      } catch (e) {
        console.log('⚠️  JSON parsing failed, but GPT-4 is responding');
      }
      
      return true;
    } else {
      console.log('❌ FAILED: Unexpected response from GPT-4');
      return false;
    }
    
  } catch (error) {
    console.error('❌ GPT-4 Connection FAILED:', error.message);
    
    if (error.message.includes('insufficient_quota')) {
      console.error('💰 Issue: Insufficient OpenAI credits - add billing to account');
    } else if (error.message.includes('invalid_api_key')) {
      console.error('🔑 Issue: Invalid API key - check VITE_OPENAI_API_KEY');
    } else if (error.message.includes('model_not_found')) {
      console.error('🤖 Issue: No GPT-4 access - upgrade OpenAI account');
    }
    
    return false;
  }
}

// Run test
testGPT4Connection().then(success => {
  if (success) {
    console.log('\n🚀 READY TO PROCEED: GPT-4 connection validated');
    process.exit(0);
  } else {
    console.log('\n🚨 BLOCKED: Fix GPT-4 connection before proceeding');
    process.exit(1);
  }
});