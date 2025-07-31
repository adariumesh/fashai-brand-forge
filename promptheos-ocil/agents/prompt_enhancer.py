"""
Prompt Enhancement Agent
Uses GPT-4 to intelligently optimize user prompts for better AI generation results
"""

import asyncio
import sys
from pathlib import Path
from typing import Dict, Any, List
from openai import AsyncOpenAI

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from agents.base_agent import BaseAgent, require_prompt
from config.models import OCILState, AgentResult, AgentType, PromptAnalysis, GenerationModel
from config.settings import get_settings


class PromptEnhancerAgent(BaseAgent):
    """GPT-4 powered prompt enhancement agent"""
    
    def __init__(self):
        super().__init__(AgentType.PROMPT_ENHANCER, "prompt_enhancer")
        self.settings = get_settings()
        self.openai_client = AsyncOpenAI(api_key=self.settings.openai_api_key)
        
        # Prompt enhancement system prompt
        self.system_prompt = """You are an expert prompt engineer specializing in AI image generation optimization. Your job is to enhance user prompts to generate better, more professional designs.

RULES:
1. Preserve the user's core intent and concept
2. Add technical parameters for better image quality
3. Include style and composition guidance
4. Suggest optimal AI model for the request
5. Keep enhanced prompt under 200 words
6. Focus on commercial design quality

OUTPUT FORMAT (JSON):
{
    "enhanced_prompt": "optimized prompt here",
    "style_keywords": ["keyword1", "keyword2"],
    "technical_parameters": {
        "aspect_ratio": "1:1",
        "style": "photographic",
        "quality": "high"
    },
    "suggested_model": "dalle-3",
    "confidence_score": 0.85,
    "reasoning": "why these enhancements were made"
}

SUPPORTED MODELS:
- "dalle-3": Best for photorealistic, detailed imagery, text rendering
- "midjourney": Superior for artistic, stylized, creative designs
- "stable-diffusion": Good for bulk generation, experimentation"""

    def validate_input(self, state: OCILState) -> bool:
        """Validate that we have a user prompt to enhance"""
        return bool(state.user_prompt and len(state.user_prompt.strip()) > 0)
    
    @require_prompt
    async def process(self, state: OCILState) -> AgentResult:
        """Enhance the user prompt using GPT-4"""
        try:
            self.log_state_info(state, "Starting prompt enhancement")
            
            # Create the enhancement request
            user_message = f"""
Original prompt: "{state.user_prompt}"

Please enhance this prompt for professional AI image generation. Consider:
- The user's apparent intent and target use case
- Technical parameters for best quality
- Style and composition improvements
- Commercial viability and print-readiness

Respond with the JSON format specified in the system prompt.
"""
            
            # Call GPT-4o-mini for enhancement (90% cost reduction)
            self.logger.info("🧠 Calling GPT-4o-mini for prompt enhancement...")
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": self.system_prompt},
                    {"role": "user", "content": user_message}
                ],
                temperature=0.7,
                max_tokens=500
            )
            
            # Parse the response
            response_text = response.choices[0].message.content
            self.logger.debug(f"GPT-4 response: {response_text}")
            
            # Try to parse JSON response
            import json
            try:
                enhancement_data = json.loads(response_text)
            except json.JSONDecodeError:
                # Fallback: extract enhanced prompt from text
                self.logger.warning("Failed to parse JSON response, using fallback extraction")
                enhanced_prompt = self._extract_enhanced_prompt_fallback(response_text, state.user_prompt)
                enhancement_data = {
                    "enhanced_prompt": enhanced_prompt,
                    "style_keywords": [],
                    "technical_parameters": {},
                    "suggested_model": "dalle-3",
                    "confidence_score": 0.7,
                    "reasoning": "Fallback enhancement due to JSON parsing issue"
                }
            
            # Update the state
            state.enhanced_prompt = enhancement_data["enhanced_prompt"]
            state.style_analysis = {
                "original_prompt": state.user_prompt,
                "style_keywords": enhancement_data.get("style_keywords", []),
                "technical_parameters": enhancement_data.get("technical_parameters", {}),
                "suggested_model": enhancement_data.get("suggested_model", "dalle-3"),
                "confidence_score": enhancement_data.get("confidence_score", 0.8),
                "reasoning": enhancement_data.get("reasoning", "GPT-4 enhancement"),
                "enhancement_method": "gpt-4"
            }
            
            # Log the enhancement
            self.logger.info(f"✅ Enhanced prompt: {state.enhanced_prompt[:100]}...")
            self.logger.info(f"🎯 Suggested model: {enhancement_data.get('suggested_model', 'dalle-3')}")
            self.logger.info(f"📊 Confidence: {enhancement_data.get('confidence_score', 0.8):.2f}")
            
            return self.create_result(
                success=True,
                processing_time=0,  # Will be set by base class
                output={
                    "enhanced_prompt": state.enhanced_prompt,
                    "style_analysis": state.style_analysis,
                    "original_prompt": state.user_prompt
                },
                metadata={
                    "model_used": "gpt-4o-mini",
                    "tokens_used": response.usage.total_tokens if response.usage else 0,
                    "enhancement_method": "gpt-4o-mini-json"
                }
            )
            
        except Exception as e:
            self.logger.error(f"❌ Prompt enhancement failed: {str(e)}")
            
            # Fallback enhancement
            fallback_prompt = self._create_fallback_enhancement(state.user_prompt)
            state.enhanced_prompt = fallback_prompt
            state.style_analysis = {
                "original_prompt": state.user_prompt,
                "enhancement_method": "fallback",
                "error": str(e)
            }
            
            return self.create_result(
                success=False,
                processing_time=0,
                error=f"GPT-4o-mini enhancement failed: {str(e)}",
                output={
                    "enhanced_prompt": fallback_prompt,
                    "fallback_used": True
                },
                warnings=["Using fallback enhancement due to GPT-4 error"]
            )
    
    def _extract_enhanced_prompt_fallback(self, response_text: str, original_prompt: str) -> str:
        """Extract enhanced prompt from non-JSON response"""
        # Look for common patterns in the response
        lines = response_text.split('\n')
        
        for line in lines:
            line = line.strip()
            if line.startswith('"enhanced_prompt":'):
                # Extract from JSON-like line
                start = line.find('"', 18)  # After 'enhanced_prompt":'
                if start != -1:
                    end = line.rfind('"')
                    if end > start:
                        return line[start+1:end]
            elif 'enhanced' in line.lower() and len(line) > 50:
                # Likely the enhanced prompt line
                return line
        
        # Ultimate fallback
        return f"professional {original_prompt}, high quality, detailed, commercial design"
    
    def _create_fallback_enhancement(self, original_prompt: str) -> str:
        """Create a basic enhancement when GPT-4 fails"""
        # Basic enhancement rules
        enhancements = []
        
        # Add quality modifiers
        if "logo" in original_prompt.lower():
            enhancements.extend(["professional", "clean", "scalable vector design"])
        elif "poster" in original_prompt.lower():
            enhancements.extend(["high resolution", "print quality", "vibrant colors"])
        elif "t-shirt" in original_prompt.lower() or "shirt" in original_prompt.lower():
            enhancements.extend(["bold design", "screen print ready", "contrasting colors"])
        else:
            enhancements.extend(["professional", "high quality", "detailed"])
        
        # Add general quality
        enhancements.extend(["commercial grade", "4K resolution"])
        
        return f"{', '.join(enhancements)}, {original_prompt}"


# Standalone testing function
async def test_prompt_enhancer():
    """Test the prompt enhancer with sample prompts"""
    print("🧪 Testing Prompt Enhancement Agent...")
    
    from config.models import create_workflow_state
    
    test_prompts = [
        "coffee shop logo",
        "vintage travel poster",
        "minimalist tech startup logo",
        "motivational quote for t-shirt"
    ]
    
    agent = PromptEnhancerAgent()
    
    for prompt in test_prompts:
        print(f"\n📝 Testing: '{prompt}'")
        
        # Create test state
        state = create_workflow_state(prompt, "test-user")
        
        # Run enhancement
        result = await agent.execute(state)
        
        if result.success:
            print(f"✅ Enhanced: {result.output['enhanced_prompt'][:100]}...")
            print(f"🎯 Suggested model: {state.style_analysis.get('suggested_model', 'unknown')}")
            print(f"📊 Confidence: {state.style_analysis.get('confidence_score', 0.0):.2f}")
        else:
            print(f"❌ Enhancement failed: {result.error}")
    
    print("\n🏁 Prompt enhancer testing complete!")


if __name__ == "__main__":
    # Run the test
    asyncio.run(test_prompt_enhancer())