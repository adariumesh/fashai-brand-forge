"""
OCIL Workflow Orchestrator
Coordinates the execution of all AI agents using LangGraph
"""

from typing import Dict, Any, List
import asyncio
import time
import sys
from pathlib import Path
from datetime import datetime

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from langgraph.graph import StateGraph, END
from config.models import OCILState, AgentType, create_workflow_state
from config.settings import get_settings

# Import agents
from agents.prompt_enhancer import PromptEnhancerAgent
from agents.image_generator import ImageGeneratorAgent
# from agents.quality_assessor import QualityAssessorAgent
# from agents.product_matcher import ProductMatcherAgent


class OCILWorkflow:
    """Main workflow orchestrator using LangGraph"""
    
    def __init__(self):
        self.settings = get_settings()
        self.workflow_graph = None
        
        # Initialize real agents
        self.prompt_enhancer = PromptEnhancerAgent()
        self.image_generator = ImageGeneratorAgent()
        
        self._setup_workflow()
    
    def _setup_workflow(self):
        """Setup the LangGraph workflow"""
        
        # Create the state graph
        workflow = StateGraph(OCILState)
        
        # Add agent nodes
        workflow.add_node("prompt_enhancer", self._run_prompt_enhancer)
        workflow.add_node("image_generator", self._run_image_generator)
        workflow.add_node("quality_assessor", self._run_quality_assessor)
        workflow.add_node("product_matcher", self._run_product_matcher)
        
        # Define the workflow flow
        workflow.set_entry_point("prompt_enhancer")
        
        # Sequential flow for now (can be made more complex later)
        workflow.add_edge("prompt_enhancer", "image_generator")
        workflow.add_edge("image_generator", "quality_assessor")
        workflow.add_edge("quality_assessor", "product_matcher")
        workflow.add_edge("product_matcher", END)
        
        # Compile the workflow
        self.workflow_graph = workflow.compile()
    
    async def _run_prompt_enhancer(self, state: OCILState) -> OCILState:
        """Run the real GPT-4o-mini prompt enhancement agent"""
        print("🔄 Running GPT-4o-mini Prompt Enhancement Agent...")
        
        # Run the real agent
        result = await self.prompt_enhancer.execute(state)
        
        if result.success:
            print(f"✅ Enhanced prompt: {state.enhanced_prompt[:100]}...")
            print(f"🎯 Suggested model: {state.style_analysis.get('suggested_model', 'dalle-3')}")
            print(f"📊 Confidence: {state.style_analysis.get('confidence_score', 0.0):.2f}")
        else:
            print(f"⚠️ Enhancement had issues: {result.error}")
            state.warnings.append(f"Prompt enhancement: {result.error}")
        
        return state
    
    async def _run_image_generator(self, state: OCILState) -> OCILState:
        """Run the real multi-model image generation agent"""
        print("🔄 Running Multi-Model Image Generation Agent...")
        
        # Run the real agent
        result = await self.image_generator.execute(state)
        
        if result.success:
            model_used = result.output['model_used']
            cost = result.metadata.get('cost', 0)
            attempts = result.output['generation_attempts']
            
            print(f"✅ Generated image with {model_used}")
            print(f"💰 Cost: ${cost:.3f}")
            print(f"🔄 Generation attempts: {attempts}")
            
            if result.metadata.get('fallback_used'):
                print(f"⚠️ Used fallback model due to primary model failure")
        else:
            print(f"❌ Image generation failed: {result.error}")
            state.errors.append(f"Image generation: {result.error}")
        
        return state
    
    async def _run_quality_assessor(self, state: OCILState) -> OCILState:
        """Run the quality assessment agent"""
        print("🔄 Running Quality Assessment Agent...")
        
        # Placeholder implementation
        # TODO: Replace with actual QualityAssessorAgent
        await asyncio.sleep(1)  # Simulate assessment time
        
        # Mock assessment
        quality_score = 8.2  # Mock score
        
        state.quality_scores = {
            "overall": quality_score,
            "technical": 8.5,
            "design": 8.0,
            "commercial": 8.1
        }
        
        # Select the best image (in this case, the only one)
        if state.generated_images:
            state.selected_image = state.generated_images[0]
        
        print(f"✅ Quality assessment complete - Score: {quality_score}/10")
        return state
    
    async def _run_product_matcher(self, state: OCILState) -> OCILState:
        """Run the product matching agent"""
        print("🔄 Running Product Matching Agent...")
        
        # Placeholder implementation
        # TODO: Replace with actual ProductMatcherAgent
        await asyncio.sleep(1)  # Simulate matching time
        
        # Mock product recommendations
        mock_products = [
            {
                "product_id": "t-shirt-001",
                "name": "Premium T-Shirt",
                "category": "apparel",
                "confidence_score": 9.2,
                "price": 25.99,
                "match_reasons": ["Design fits apparel format", "High demand product"]
            },
            {
                "product_id": "mug-001", 
                "name": "Ceramic Mug",
                "category": "home",
                "confidence_score": 7.8,
                "price": 15.99,
                "match_reasons": ["Good for logo designs", "Popular item"]
            }
        ]
        
        state.recommended_products = mock_products
        state.optimal_product = mock_products[0]  # Best match
        
        print(f"✅ Found {len(mock_products)} product matches")
        return state
    
    async def execute(self, state: OCILState) -> Dict[str, Any]:
        """Execute the complete OCIL workflow"""
        start_time = time.time()
        
        try:
            print(f"🚀 Starting OCIL workflow: {state.workflow_id}")
            print(f"📝 User prompt: {state.user_prompt}")
            
            # Run the workflow through LangGraph
            result_state = await self.workflow_graph.ainvoke(state)
            
            # Calculate processing time
            processing_time = time.time() - start_time
            
            # Update state if it's an OCILState object
            if hasattr(result_state, 'processing_time'):
                result_state.processing_time = processing_time
                result_state.completed_at = datetime.now()
            
            # Prepare return result - handle both dict and OCILState object
            if isinstance(result_state, dict):
                # LangGraph returned a dict
                workflow_result = {
                    "success": True,
                    "workflow_id": result_state.get("workflow_id", state.workflow_id),
                    "processing_time": processing_time,
                    "user_prompt": result_state.get("user_prompt", state.user_prompt),
                    "enhanced_prompt": result_state.get("enhanced_prompt"),
                    "generated_images": result_state.get("generated_images", []),
                    "quality_score": result_state.get("quality_scores", {}).get("overall", 0),
                    "quality_scores": result_state.get("quality_scores", {}),
                    "selected_image": result_state.get("selected_image"),
                    "recommended_products": result_state.get("recommended_products", []),
                    "optimal_product": result_state.get("optimal_product"),
                    "style_analysis": result_state.get("style_analysis", {}),
                    "errors": result_state.get("errors", []),
                    "warnings": result_state.get("warnings", [])
                }
            else:
                # OCILState object
                workflow_result = {
                    "success": True,
                    "workflow_id": result_state.workflow_id,
                    "processing_time": processing_time,
                    "user_prompt": result_state.user_prompt,
                    "enhanced_prompt": result_state.enhanced_prompt,
                    "generated_images": result_state.generated_images,
                    "quality_score": result_state.quality_scores.get("overall", 0),
                    "quality_scores": result_state.quality_scores,
                    "selected_image": result_state.selected_image,
                    "recommended_products": result_state.recommended_products,
                    "optimal_product": result_state.optimal_product,
                    "style_analysis": result_state.style_analysis,
                    "errors": result_state.errors,
                    "warnings": result_state.warnings
                }
            
            print(f"✅ OCIL workflow completed in {processing_time:.1f}s")
            return workflow_result
            
        except Exception as e:
            processing_time = time.time() - start_time
            error_msg = f"Workflow failed: {str(e)}"
            
            print(f"❌ OCIL workflow failed after {processing_time:.1f}s: {error_msg}")
            
            return {
                "success": False,
                "workflow_id": state.workflow_id,
                "processing_time": processing_time,
                "error": error_msg,
                "user_prompt": state.user_prompt
            }
    
    def get_workflow_status(self, workflow_id: str) -> Dict[str, Any]:
        """Get status of a running workflow"""
        # TODO: Implement workflow status tracking
        return {
            "workflow_id": workflow_id,
            "status": "unknown",
            "message": "Status tracking not implemented yet"
        }


# Utility function for quick testing
async def test_workflow():
    """Test the OCIL workflow with sample data"""
    print("🧪 Testing OCIL workflow...")
    
    # Create test state
    state = create_workflow_state("modern coffee shop logo", "test-user")
    
    # Run workflow
    workflow = OCILWorkflow()
    result = await workflow.execute(state)
    
    # Display results
    if result["success"]:
        print(f"✅ Test successful!")
        print(f"   Processing time: {result['processing_time']:.1f}s")
        print(f"   Quality score: {result['quality_score']}")
        print(f"   Products found: {len(result['recommended_products'])}")
    else:
        print(f"❌ Test failed: {result.get('error', 'Unknown error')}")
    
    return result


if __name__ == "__main__":
    # Run workflow test
    asyncio.run(test_workflow())