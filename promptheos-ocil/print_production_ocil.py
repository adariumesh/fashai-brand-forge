"""
Print-Production OCIL Orchestrator
Main orchestration system for print-ready clothing design generation
"""

import asyncio
import sys
from pathlib import Path
from typing import Dict, Any, List, Optional
import json
from datetime import datetime
import uuid

# Add project root to path
sys.path.append(str(Path(__file__).parent))

from agents.print_production.placement_intelligence import PrintPlacementIntelligenceAgent
from agents.print_production.research_generation import ResearchEnhancedGenerationAgent  
from agents.print_production.conversation_optimizer import ConversationOptimizerAgent
from config.settings import get_settings
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class PrintProductionOCIL:
    """
    Print-Production Orchestrated Creative Intelligence Layer
    
    Specialized for generating production-ready designs for clothing and accessories
    with minimal conversation rounds and maximum design quality.
    """
    
    def __init__(self):
        self.settings = get_settings()
        
        # Initialize specialized agents
        self.conversation_optimizer = ConversationOptimizerAgent()
        self.placement_intelligence = PrintPlacementIntelligenceAgent()
        self.research_generation = ResearchEnhancedGenerationAgent()
        
        # Session storage (in production, this would be Redis/database)
        self.sessions = {}
        
        logger.info("🚀 Print-Production OCIL initialized")

    async def start_conversation(self, user_id: str, initial_prompt: str) -> Dict[str, Any]:
        """
        Start a new design conversation with intelligent analysis
        
        Returns either:
        1. Follow-up question for more information
        2. Direct generation if prompt is complete enough
        """
        try:
            logger.info(f"💬 Starting conversation for user {user_id}")
            
            # Create session
            session_id = str(uuid.uuid4())
            session_state = {
                "session_id": session_id,
                "user_id": user_id,
                "user_prompt": initial_prompt,
                "conversation_history": [{"role": "user", "content": initial_prompt}],
                "created_at": datetime.now().isoformat(),
                "status": "analyzing"
            }
            
            # Analyze conversation completeness
            conversation_result = await self.conversation_optimizer.process(session_state)
            
            if not conversation_result["success"]:
                return {
                    "session_id": session_id,
                    "status": "error",
                    "error": conversation_result.get("error"),
                    "message": "I encountered an issue analyzing your request. Could you please rephrase it?"
                }
            
            # Update session with analysis
            session_state.update(conversation_result)
            self.sessions[session_id] = session_state
            
            # Check if we can proceed directly to generation
            if conversation_result["can_proceed"]:
                logger.info(f"✅ Sufficient information - proceeding to generation")
                return await self._proceed_to_generation(session_id)
            else:
                logger.info(f"❓ Need more information - asking follow-up")
                return {
                    "session_id": session_id,
                    "status": "needs_info",
                    "message": conversation_result["smart_question"],
                    "information_completeness": conversation_result["information_completeness"],
                    "estimated_rounds": conversation_result["estimated_rounds"]
                }
                
        except Exception as e:
            logger.error(f"❌ Conversation start failed: {str(e)}")
            return {
                "status": "error",
                "error": str(e),
                "message": "I encountered an unexpected error. Please try again."
            }

    async def continue_conversation(self, session_id: str, user_response: str) -> Dict[str, Any]:
        """
        Continue an existing conversation with user's response
        """
        try:
            if session_id not in self.sessions:
                return {
                    "status": "error",
                    "error": "Session not found",
                    "message": "Your session has expired. Please start a new conversation."
                }
            
            session_state = self.sessions[session_id]
            logger.info(f"💬 Continuing conversation {session_id}")
            
            # Add user response to history
            session_state["conversation_history"].append({
                "role": "user", 
                "content": user_response
            })
            
            # Re-analyze with updated information
            conversation_result = await self.conversation_optimizer.create_iterative_question(
                session_state, user_response
            )
            
            if not conversation_result["success"]:
                return {
                    "status": "error",
                    "error": conversation_result.get("error"),
                    "message": "I had trouble processing your response. Could you try rephrasing?"
                }
            
            # Update session
            session_state.update(conversation_result)
            
            # Check if we can now proceed to generation
            if conversation_result["can_proceed"]:
                logger.info(f"✅ Now have sufficient information - proceeding to generation")
                return await self._proceed_to_generation(session_id)
            else:
                logger.info(f"❓ Still need more information")
                return {
                    "session_id": session_id,
                    "status": "needs_info", 
                    "message": conversation_result["smart_question"],
                    "information_completeness": conversation_result["information_completeness"],
                    "estimated_rounds": conversation_result["estimated_rounds"]
                }
                
        except Exception as e:
            logger.error(f"❌ Conversation continuation failed: {str(e)}")
            return {
                "status": "error",
                "error": str(e),
                "message": "I encountered an error processing your response. Please try again."
            }

    async def _proceed_to_generation(self, session_id: str) -> Dict[str, Any]:
        """
        Proceed to design generation using placement intelligence and research enhancement
        """
        try:
            session_state = self.sessions[session_id]
            session_state["status"] = "generating"
            
            logger.info(f"🎨 Starting design generation for session {session_id}")
            
            # Extract final design requirements
            design_requirements = self.conversation_optimizer.extract_design_requirements(session_state)
            
            # Step 1: Analyze placement requirements
            placement_result = await self.placement_intelligence.process({
                "user_prompt": session_state["user_prompt"],
                "placement": design_requirements["placement"],
                "style": design_requirements["style"]
            })
            
            if not placement_result["success"]:
                return {
                    "session_id": session_id,
                    "status": "error",
                    "error": "placement_analysis_failed",
                    "message": "I had trouble analyzing the placement requirements. Please try a simpler request."
                }
            
            # Step 2: Research-enhanced generation
            generation_state = {
                "user_prompt": session_state["user_prompt"],
                "placement": design_requirements["placement"],
                "style": design_requirements["style"],
                "placement_intelligence": session_state.get("placement_intelligence", {})
            }
            
            generation_result = await self.research_generation.process(generation_state)
            
            if not generation_result["success"]:
                return {
                    "session_id": session_id,
                    "status": "error", 
                    "error": "generation_failed",
                    "message": "I encountered an issue generating your design. Please try again or modify your requirements.",
                    "fallback_available": "fallback_generation" in generation_result
                }
            
            # Step 3: Update session with results
            session_state.update({
                "status": "completed",
                "design_requirements": design_requirements,
                "placement_result": placement_result,
                "generation_result": generation_result,
                "completed_at": datetime.now().isoformat()
            })
            
            # Step 4: Prepare final response
            final_response = {
                "session_id": session_id,
                "status": "completed",
                "design": {
                    "url": generation_result["design_url"],
                    "placement": design_requirements["placement"],
                    "style": design_requirements["style"],
                    "production_ready": generation_result["production_ready"],
                    "placement_optimized": generation_result["placement_optimized"]
                },
                "metadata": {
                    "model_used": generation_result["model_used"],
                    "generation_cost": generation_result["cost"],
                    "research_quality": generation_result["research_quality"],
                    "placement_specs": placement_result.get("optimal_dimensions"),
                    "conversation_rounds": len(session_state["conversation_history"]) // 2
                },
                "message": f"🎨 Your {design_requirements['style']} design for {design_requirements['placement']} is ready! This design is optimized for print production.",
                "can_iterate": True
            }
            
            logger.info(f"✅ Generation completed for session {session_id}")
            return final_response
            
        except Exception as e:
            logger.error(f"❌ Generation process failed: {str(e)}")
            return {
                "session_id": session_id,
                "status": "error",
                "error": str(e),
                "message": "I encountered an unexpected error during generation. Please try again."
            }

    async def iterate_design(self, session_id: str, iteration_request: str) -> Dict[str, Any]:
        """
        Iterate on an existing design based on user feedback
        """
        try:
            if session_id not in self.sessions:
                return {
                    "status": "error",
                    "error": "Session not found",
                    "message": "Your session has expired. Please start a new conversation."
                }
            
            session_state = self.sessions[session_id]
            
            if session_state.get("status") != "completed":
                return {
                    "status": "error", 
                    "error": "No completed design to iterate",
                    "message": "Please complete the initial design first."
                }
            
            logger.info(f"🔄 Iterating design for session {session_id}")
            
            # Add iteration request to conversation history
            session_state["conversation_history"].append({
                "role": "user",
                "content": f"[ITERATION REQUEST] {iteration_request}"
            })
            
            # Analyze what changes are needed
            iteration_analysis = await self._analyze_iteration_request(
                iteration_request, 
                session_state["design_requirements"]
            )
            
            # Update design requirements with iteration
            updated_requirements = session_state["design_requirements"].copy()
            updated_requirements.update(iteration_analysis.get("updated_requirements", {}))
            
            # Regenerate with updated requirements
            generation_state = {
                "user_prompt": f"{session_state['user_prompt']} [UPDATED: {iteration_request}]",
                "placement": updated_requirements["placement"],
                "style": updated_requirements["style"],
                "placement_intelligence": session_state.get("placement_intelligence", {}),
                "iteration_context": iteration_analysis
            }
            
            generation_result = await self.research_generation.process(generation_state)
            
            if not generation_result["success"]:
                return {
                    "session_id": session_id,
                    "status": "error",
                    "error": "iteration_failed",
                    "message": "I had trouble applying your changes. Could you be more specific about what you'd like modified?"
                }
            
            # Update session with iteration
            session_state["iterations"] = session_state.get("iterations", [])
            session_state["iterations"].append({
                "request": iteration_request,
                "result": generation_result,
                "timestamp": datetime.now().isoformat()
            })
            
            return {
                "session_id": session_id,
                "status": "iteration_completed",
                "design": {
                    "url": generation_result["design_url"],
                    "placement": updated_requirements["placement"],
                    "style": updated_requirements["style"],
                    "production_ready": generation_result["production_ready"]
                },
                "metadata": {
                    "model_used": generation_result["model_used"],
                    "generation_cost": generation_result["cost"],
                    "iteration_number": len(session_state["iterations"])
                },
                "message": f"🔄 Updated your design based on: {iteration_request}",
                "can_iterate": True
            }
            
        except Exception as e:
            logger.error(f"❌ Design iteration failed: {str(e)}")
            return {
                "session_id": session_id,
                "status": "error",
                "error": str(e),
                "message": "I encountered an error while updating your design. Please try again."
            }

    async def _analyze_iteration_request(self, iteration_request: str, current_requirements: Dict[str, Any]) -> Dict[str, Any]:
        """
        Analyze what aspects of the design need to be changed
        """
        # Simple analysis - in production, this could be more sophisticated
        request_lower = iteration_request.lower()
        
        updated_requirements = {}
        analysis = {
            "change_type": "modification",
            "areas_affected": [],
            "updated_requirements": updated_requirements
        }
        
        # Analyze color changes
        if any(word in request_lower for word in ["color", "blue", "red", "green", "darker", "lighter", "brighter"]):
            analysis["areas_affected"].append("color")
            updated_requirements["color_preference"] = "user_specified_colors"
        
        # Analyze style changes
        if any(word in request_lower for word in ["style", "modern", "vintage", "minimal", "bold"]):
            analysis["areas_affected"].append("style")
            for style in ["vintage", "modern", "minimal", "streetwear", "artistic"]:
                if style in request_lower:
                    updated_requirements["style"] = style
                    break
        
        # Analyze text changes
        if any(word in request_lower for word in ["text", "font", "bigger", "smaller", "different"]):
            analysis["areas_affected"].append("text")
        
        return analysis

    def get_session_status(self, session_id: str) -> Dict[str, Any]:
        """
        Get current status of a session
        """
        if session_id not in self.sessions:
            return {
                "status": "not_found",
                "message": "Session not found"
            }
        
        session_state = self.sessions[session_id]
        
        return {
            "session_id": session_id,
            "status": session_state.get("status", "unknown"),
            "conversation_rounds": len(session_state.get("conversation_history", [])) // 2,
            "has_design": "generation_result" in session_state,
            "can_iterate": session_state.get("status") == "completed",
            "created_at": session_state.get("created_at"),
            "last_activity": datetime.now().isoformat()
        }


# Test function
async def test_print_production_ocil():
    """
    Test the complete Print-Production OCIL workflow
    """
    print("🧪 Testing Print-Production OCIL System...")
    
    ocil = PrintProductionOCIL()
    
    # Test Case 1: Complete prompt (should proceed directly)
    print("\n📝 Test Case 1: Complete prompt")
    result1 = await ocil.start_conversation(
        user_id="test-user-1",
        initial_prompt="Create a vintage band poster design for the back of an oversized t-shirt with 'REBEL SOUND' text for streetwear audience"
    )
    
    print(f"   Status: {result1['status']}")
    if result1["status"] == "completed":
        print(f"   ✅ Direct generation successful!")
        print(f"   Design URL: {result1['design']['url']}")
        print(f"   Cost: ${result1['metadata']['generation_cost']:.3f}")
    elif result1["status"] == "needs_info":
        print(f"   ❓ Follow-up needed: {result1['message'][:100]}...")
    
    # Test Case 2: Incomplete prompt (should ask for more info)
    print("\n📝 Test Case 2: Incomplete prompt")
    result2 = await ocil.start_conversation(
        user_id="test-user-2",
        initial_prompt="I want a cool design"
    )
    
    print(f"   Status: {result2['status']}")
    if result2["status"] == "needs_info":
        print(f"   ❓ Smart question: {result2['message'][:100]}...")
        print(f"   📊 Completeness: {result2['information_completeness']:.2f}")
        
        # Continue conversation
        continue_result = await ocil.continue_conversation(
            session_id=result2["session_id"],
            user_response="Vintage style, back of t-shirt, mountain theme, for outdoor enthusiasts"
        )
        
        print(f"   Continue status: {continue_result['status']}")
        if continue_result["status"] == "completed":
            print(f"   ✅ Generation after follow-up successful!")
        
    # Test Case 3: Design iteration
    if result1["status"] == "completed" and result1.get("can_iterate"):
        print("\n📝 Test Case 3: Design iteration")
        iteration_result = await ocil.iterate_design(
            session_id=result1["session_id"],
            iteration_request="Make it more colorful and add some grunge effects"
        )
        
        print(f"   Iteration status: {iteration_result['status']}")
        if iteration_result["status"] == "iteration_completed":
            print(f"   🔄 Iteration successful!")
            print(f"   Iteration number: {iteration_result['metadata']['iteration_number']}")
    
    print("\n🏁 Print-Production OCIL testing complete!")


if __name__ == "__main__":
    asyncio.run(test_print_production_ocil())