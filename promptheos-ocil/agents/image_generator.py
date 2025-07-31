"""
Multi-Model Image Generation Agent
Intelligently routes image generation between DALL-E 3, Stable Diffusion, and Leonardo AI
"""

import asyncio
import sys
from pathlib import Path
from typing import Dict, Any, List, Optional
import base64
import io
from PIL import Image
import httpx
from openai import AsyncOpenAI

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from agents.base_agent import BaseAgent, require_enhanced_prompt
from config.models import OCILState, AgentResult, AgentType, GenerationModel, GeneratedImage
from config.settings import get_settings


class ImageGeneratorAgent(BaseAgent):
    """Multi-model image generation with intelligent routing"""
    
    def __init__(self):
        super().__init__(AgentType.IMAGE_GENERATOR, "image_generator")
        self.settings = get_settings()
        
        # Initialize API clients
        self.openai_client = AsyncOpenAI(api_key=self.settings.openai_api_key)
        self.http_client = httpx.AsyncClient(timeout=60.0)
        
        # Model configurations
        self.model_configs = {
            GenerationModel.DALLE_3: {
                "max_prompt_length": 4000,
                "default_size": "1024x1024",
                "cost_per_image": 0.04,  # $0.04 per image
                "strengths": ["photorealistic", "text_rendering", "detailed_scenes"]
            },
            GenerationModel.STABLE_DIFFUSION: {
                "max_prompt_length": 500,
                "default_size": "1024x1024", 
                "cost_per_image": 0.002,  # ~$0.002 per image via HF
                "strengths": ["artistic_styles", "fast_generation", "bulk_creation"]
            },
            GenerationModel.LEONARDO_AI: {
                "max_prompt_length": 1000,
                "default_size": "1024x1024",
                "cost_per_image": 0.01,  # ~$0.01 per image
                "strengths": ["midjourney_style", "artistic", "stylized"]
            }
        }

    def validate_input(self, state: OCILState) -> bool:
        """Validate that we have an enhanced prompt to work with"""
        return bool(state.enhanced_prompt and len(state.enhanced_prompt.strip()) > 0)

    @require_enhanced_prompt
    async def process(self, state: OCILState) -> AgentResult:
        """Generate images using the optimal model based on analysis"""
        try:
            self.log_state_info(state, "Starting multi-model image generation")
            
            # Determine optimal model from GPT-4o-mini analysis
            suggested_model = self._get_optimal_model(state)
            primary_model = GenerationModel(suggested_model)
            
            self.logger.info(f"🎯 Selected model: {primary_model.value}")
            self.logger.info(f"💰 Estimated cost: ${self.model_configs[primary_model]['cost_per_image']:.3f}")
            
            # Generate with primary model
            try:
                generated_image = await self._generate_with_model(state, primary_model)
                
                # Update state
                state.generated_images = [generated_image.model_dump()]
                state.selected_model = primary_model
                state.generation_attempts = 1
                
                self.logger.info(f"✅ Generated image successfully with {primary_model.value}")
                
                return self.create_result(
                    success=True,
                    processing_time=0,  # Set by base class
                    output={
                        "generated_images": state.generated_images,
                        "model_used": primary_model.value,
                        "generation_attempts": 1
                    },
                    metadata={
                        "primary_model": primary_model.value,
                        "cost": self.model_configs[primary_model]['cost_per_image'],
                        "fallback_used": False
                    }
                )
                
            except Exception as model_error:
                self.logger.warning(f"❌ Primary model {primary_model.value} failed: {str(model_error)}")
                
                # Try fallback model
                fallback_model = self._get_fallback_model(primary_model)
                if fallback_model:
                    self.logger.info(f"🔄 Trying fallback model: {fallback_model.value}")
                    
                    try:
                        generated_image = await self._generate_with_model(state, fallback_model)
                        
                        # Update state
                        state.generated_images = [generated_image.model_dump()]
                        state.selected_model = fallback_model
                        state.generation_attempts = 2
                        
                        self.logger.info(f"✅ Generated image with fallback model {fallback_model.value}")
                        
                        return self.create_result(
                            success=True,
                            processing_time=0,
                            output={
                                "generated_images": state.generated_images,
                                "model_used": fallback_model.value,
                                "generation_attempts": 2
                            },
                            metadata={
                                "primary_model": primary_model.value,
                                "fallback_model": fallback_model.value,
                                "fallback_used": True,
                                "primary_error": str(model_error)
                            },
                            warnings=[f"Primary model {primary_model.value} failed, used {fallback_model.value}"]
                        )
                        
                    except Exception as fallback_error:
                        self.logger.error(f"❌ Fallback model {fallback_model.value} also failed: {str(fallback_error)}")
                        
                        return self.create_result(
                            success=False,
                            processing_time=0,
                            error=f"Both primary ({primary_model.value}) and fallback ({fallback_model.value}) models failed",
                            metadata={
                                "primary_error": str(model_error),
                                "fallback_error": str(fallback_error)
                            }
                        )
                else:
                    # No fallback available
                    return self.create_result(
                        success=False,
                        processing_time=0,
                        error=f"Primary model {primary_model.value} failed and no fallback available: {str(model_error)}"
                    )
                    
        except Exception as e:
            self.logger.error(f"❌ Image generation failed: {str(e)}")
            return self.create_result(
                success=False,
                processing_time=0,
                error=f"Image generation failed: {str(e)}"
            )

    def _get_optimal_model(self, state: OCILState) -> str:
        """Get the optimal model based on GPT-4o-mini analysis"""
        # Get suggestion from style analysis
        suggested = state.style_analysis.get("suggested_model", "dalle-3")
        
        # Map legacy "midjourney" to leonardo-ai
        if suggested == "midjourney":
            # Check if Leonardo API key is available
            if self.settings.leonardo_api_key and self.settings.leonardo_api_key != "your-leonardo-api-key-here":
                return "leonardo-ai"
            else:
                # Fallback to DALL-E 3 for artistic work
                self.logger.info("💡 Leonardo AI not configured, using DALL-E 3 for artistic generation")
                return "dalle-3"
        
        return suggested

    def _get_fallback_model(self, primary_model: GenerationModel) -> Optional[GenerationModel]:
        """Get fallback model if primary fails"""
        fallback_map = {
            GenerationModel.DALLE_3: GenerationModel.STABLE_DIFFUSION,
            GenerationModel.STABLE_DIFFUSION: GenerationModel.DALLE_3,
            GenerationModel.LEONARDO_AI: GenerationModel.DALLE_3,
            GenerationModel.PLAYGROUND_AI: GenerationModel.DALLE_3
        }
        
        fallback = fallback_map.get(primary_model)
        
        # Check if fallback model is available
        if fallback == GenerationModel.STABLE_DIFFUSION:
            if not self.settings.huggingface_api_key or self.settings.huggingface_api_key == "your-huggingface-api-key-here":
                return GenerationModel.DALLE_3  # Final fallback
        
        return fallback

    async def _generate_with_model(self, state: OCILState, model: GenerationModel) -> GeneratedImage:
        """Generate image with specific model"""
        if model == GenerationModel.DALLE_3:
            return await self._generate_dalle3(state)
        elif model == GenerationModel.STABLE_DIFFUSION:
            return await self._generate_stable_diffusion(state)
        elif model == GenerationModel.LEONARDO_AI:
            return await self._generate_leonardo(state)
        elif model == GenerationModel.PLAYGROUND_AI:
            return await self._generate_playground(state)
        else:
            raise ValueError(f"Unsupported model: {model}")

    async def _generate_dalle3(self, state: OCILState) -> GeneratedImage:
        """Generate image using DALL-E 3"""
        import time
        start_time = time.time()
        
        # Truncate prompt if needed
        prompt = state.enhanced_prompt[:4000]
        
        self.logger.info(f"🎨 Generating with DALL-E 3: {prompt[:100]}...")
        
        response = await self.openai_client.images.generate(
            model="dall-e-3",
            prompt=prompt,
            size="1024x1024",
            quality="hd",
            n=1
        )
        
        generation_time = time.time() - start_time
        image_url = response.data[0].url
        
        # Convert to base64 for storage
        base64_data = await self._url_to_base64(image_url)
        
        return GeneratedImage(
            image_url=image_url,
            base64_data=base64_data,
            model_used=GenerationModel.DALLE_3,
            generation_time=generation_time,
            parameters={
                "size": "1024x1024",
                "quality": "hd",
                "model": "dall-e-3"
            }
        )

    async def _generate_stable_diffusion(self, state: OCILState) -> GeneratedImage:
        """Generate image using Stable Diffusion via Hugging Face"""
        if not self.settings.huggingface_api_key or self.settings.huggingface_api_key == "your-huggingface-api-key-here":
            raise ValueError("Hugging Face API key not configured")
        
        import time
        start_time = time.time()
        
        # Truncate prompt for SD
        prompt = state.enhanced_prompt[:500]
        
        self.logger.info(f"🎨 Generating with Stable Diffusion: {prompt[:100]}...")
        
        # Use Hugging Face Inference API
        headers = {"Authorization": f"Bearer {self.settings.huggingface_api_key}"}
        
        # Try multiple SD models
        sd_models = [
            "stabilityai/stable-diffusion-xl-base-1.0",
            "runwayml/stable-diffusion-v1-5",
            "stabilityai/stable-diffusion-2-1"
        ]
        
        for model_name in sd_models:
            try:
                response = await self.http_client.post(
                    f"https://api-inference.huggingface.co/models/{model_name}",
                    headers=headers,
                    json={"inputs": prompt}
                )
                
                if response.status_code == 200:
                    image_bytes = response.content
                    break
                else:
                    self.logger.warning(f"Model {model_name} returned {response.status_code}")
                    continue
            except Exception as e:
                self.logger.warning(f"Model {model_name} failed: {str(e)}")
                continue
        else:
            raise ValueError("All Stable Diffusion models failed")
        
        generation_time = time.time() - start_time
        
        # Convert to base64
        base64_data = f"data:image/png;base64,{base64.b64encode(image_bytes).decode()}"
        
        # Create temporary URL (in production, you'd upload to storage)
        image_url = "data:image/png;base64," + base64.b64encode(image_bytes).decode()
        
        return GeneratedImage(
            image_url=image_url,
            base64_data=base64_data,
            model_used=GenerationModel.STABLE_DIFFUSION,
            generation_time=generation_time,
            parameters={
                "model": model_name,
                "prompt_length": len(prompt)
            }
        )

    async def _generate_leonardo(self, state: OCILState) -> GeneratedImage:
        """Generate image using Leonardo AI (Midjourney alternative)"""
        if not self.settings.leonardo_api_key or self.settings.leonardo_api_key == "your-leonardo-api-key-here":
            raise ValueError("Leonardo AI API key not configured")
        
        # Placeholder for Leonardo AI integration
        # This would require specific Leonardo AI API implementation
        raise NotImplementedError("Leonardo AI integration coming soon - add your API key to .env")

    async def _generate_playground(self, state: OCILState) -> GeneratedImage:
        """Generate image using Playground AI"""
        if not self.settings.playground_api_key or self.settings.playground_api_key == "your-playground-api-key-here":
            raise ValueError("Playground AI API key not configured")
        
        # Placeholder for Playground AI integration
        raise NotImplementedError("Playground AI integration coming soon - add your API key to .env")

    async def _url_to_base64(self, image_url: str) -> str:
        """Convert image URL to base64 data"""
        try:
            response = await self.http_client.get(image_url)
            response.raise_for_status()
            
            image_bytes = response.content
            base64_string = base64.b64encode(image_bytes).decode()
            
            return f"data:image/png;base64,{base64_string}"
        except Exception as e:
            self.logger.warning(f"Failed to convert URL to base64: {str(e)}")
            return None


# Standalone testing function
async def test_image_generator():
    """Test the multi-model image generation agent"""
    print("🧪 Testing Multi-Model Image Generation Agent...")
    
    from config.models import create_workflow_state
    
    test_prompts = [
        ("coffee shop logo", "dalle-3"),
        ("vintage travel poster", "midjourney"),  # Will fallback to dalle-3
        ("abstract art", "stable-diffusion")
    ]
    
    agent = ImageGeneratorAgent()
    
    for prompt, expected_model in test_prompts:
        print(f"\n📝 Testing: '{prompt}' (expecting {expected_model})")
        
        # Create test state with enhanced prompt
        state = create_workflow_state(prompt, "test-user")
        state.enhanced_prompt = f"professional {prompt}, high quality, detailed"
        state.style_analysis = {
            "suggested_model": expected_model,
            "confidence_score": 0.9
        }
        
        # Run generation
        result = await agent.execute(state)
        
        if result.success:
            print(f"✅ Generated with: {result.output['model_used']}")
            print(f"💰 Cost: ${result.metadata.get('cost', 0):.3f}")
            print(f"🔄 Attempts: {result.output['generation_attempts']}")
            if result.metadata.get('fallback_used'):
                print(f"⚠️ Used fallback due to: {result.metadata.get('primary_error', 'unknown')}")
        else:
            print(f"❌ Generation failed: {result.error}")
    
    print("\n🏁 Multi-model image generator testing complete!")


if __name__ == "__main__":
    # Run the test
    asyncio.run(test_image_generator())