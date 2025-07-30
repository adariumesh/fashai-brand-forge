"""
Conversation Optimizer Agent
Minimizes conversation rounds by intelligently gathering all required information
"""

import asyncio
import sys
from pathlib import Path
from typing import Dict, Any, List, Optional
import json
from datetime import datetime
from openai import AsyncOpenAI

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent.parent))

from agents.base_agent import BaseAgent
from config.models import AgentResult, AgentType
from config.settings import get_settings


class ConversationOptimizerAgent(BaseAgent):
    """Agent specialized in minimizing conversation rounds while maximizing information gathering"""
    
    def __init__(self):
        super().__init__(AgentType.PROMPT_ENHANCER, "conversation_optimizer")
        self.settings = get_settings()
        self.openai_client = AsyncOpenAI(api_key=self.settings.openai_api_key)
        
        # Information requirements for different placements
        self.placement_requirements = {
            "oversized_tshirt_back": {
                "critical": ["style/theme", "text_content", "target_audience"],
                "helpful": ["color_preference", "specific_elements", "mood"],
                "optional": ["brand_context", "inspiration_references"]
            },
            "tshirt_back": {
                "critical": ["style/theme", "design_type", "target_audience"],
                "helpful": ["text_content", "color_preference", "complexity"],
                "optional": ["brand_guidelines", "size_preference"]
            },
            "front_chest": {
                "critical": ["design_type", "style", "size_preference"],
                "helpful": ["text_content", "color_preference", "brand_context"],
                "optional": ["target_audience", "detailed_specifications"]
            },
            "hoodie_back": {
                "critical": ["style/theme", "design_complexity", "target_audience"],
                "helpful": ["text_content", "color_preference", "mood"],
                "optional": ["season_context", "brand_alignment"]
            },
            "sleeve": {
                "critical": ["design_type", "orientation", "simplicity"],
                "helpful": ["text_content", "brand_elements", "color"],
                "optional": ["placement_side", "size_variation"]
            }
        }
        
        # Style-specific question patterns
        self.style_questions = {
            "vintage": {
                "era": "Which era? (70s rock, 80s retro, 90s grunge, general vintage)",
                "elements": "Specific vintage elements? (distressed, sepia, retro fonts, weathered)",
                "references": "Any vintage references? (band posters, retro ads, classic designs)"
            },
            "minimalist": {
                "approach": "Minimalist style? (geometric, typography-focused, negative space, clean lines)",
                "complexity": "How minimal? (single element, few elements, structured layout)",
                "aesthetic": "Aesthetic preference? (modern, scandinavian, japanese, clean corporate)"
            },
            "streetwear": {
                "vibe": "Streetwear vibe? (urban, graffiti, skateboard, hip-hop, high fashion)",
                "elements": "Key elements? (bold text, graphics, cultural references, brand flex)",
                "audience": "Target demographic? (youth, urban, fashion-forward, cultural community)"
            },
            "artistic": {
                "medium": "Art style? (illustration, abstract, hand-drawn, digital art, mixed media)",
                "mood": "Artistic mood? (expressive, calm, bold, experimental, traditional)",
                "technique": "Preferred technique? (watercolor, line art, geometric, organic, textured)"
            },
            "band_poster": {
                "genre": "Music genre? (rock, metal, indie, electronic, punk, alternative)",
                "era": "Poster era? (60s psychedelic, 80s metal, 90s alternative, modern concert)",
                "elements": "Poster elements? (concert info, band name, venue, artistic imagery)"
            }
        }

    def validate_input(self, state: Dict[str, Any]) -> bool:
        """Validate we have user input to analyze"""
        return bool(state.get("user_prompt"))

    async def process(self, state: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze user input and create optimized conversation strategy"""
        try:
            self.logger.info("💬 Analyzing conversation optimization needs")
            
            user_prompt = state.get("user_prompt", "")
            conversation_history = state.get("conversation_history", [])
            
            # Analyze what information we have and what we need
            information_analysis = await self._analyze_information_completeness(user_prompt, conversation_history)
            
            # Determine placement if not explicitly provided
            placement_analysis = await self._analyze_placement_intent(user_prompt)
            
            # Create smart follow-up questions if needed
            follow_up_strategy = await self._create_follow_up_strategy(
                information_analysis, placement_analysis, user_prompt
            )
            
            # Determine if we can proceed or need more information
            readiness_assessment = await self._assess_generation_readiness(
                information_analysis, follow_up_strategy
            )
            
            # Update state with conversation optimization results
            state.update({
                "conversation_optimization": {
                    "information_analysis": information_analysis,
                    "placement_analysis": placement_analysis,
                    "follow_up_strategy": follow_up_strategy,
                    "readiness_assessment": readiness_assessment
                }
            })
            
            self.logger.info(f"💬 Conversation analysis complete - Ready: {readiness_assessment['can_proceed']}")
            
            return {
                "success": True,
                "can_proceed": readiness_assessment["can_proceed"],
                "follow_up_needed": follow_up_strategy.get("questions_needed", 0) > 0,
                "smart_question": follow_up_strategy.get("optimized_question", ""),
                "information_completeness": information_analysis.get("completeness_score", 0.0),
                "estimated_rounds": follow_up_strategy.get("estimated_additional_rounds", 0)
            }
            
        except Exception as e:
            self.logger.error(f"❌ Conversation optimization failed: {str(e)}")
            return {
                "success": False,
                "error": str(e),
                "fallback_approach": await self._create_fallback_conversation_strategy(state)
            }

    async def _analyze_information_completeness(self, user_prompt: str, conversation_history: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Analyze how complete our information is for generation"""
        
        analysis_prompt = f"""Analyze this design conversation for information completeness:

User Request: "{user_prompt}"
Conversation History: {json.dumps(conversation_history) if conversation_history else "None"}

Extract and categorize the information provided:

DESIGN BASICS:
- Design type (logo, graphic, text, illustration, mixed)
- Placement (front chest, back, sleeve, pocket, hoodie back, etc.)
- Style (vintage, modern, minimalist, streetwear, artistic, etc.)

CONTENT DETAILS:
- Text content (specific text, general theme, no text)
- Visual elements (what should be included)
- Target audience (age, demographic, style preference)

PRODUCTION SPECS:
- Color preferences (monochrome, limited palette, full color)
- Size/complexity preferences
- Brand context or guidelines

Rate completeness for each category (0-1) and overall.

Respond with JSON:
{{
    "design_basics": {{
        "type": "extracted_type_or_unknown",
        "placement": "extracted_placement_or_inferred",
        "style": "extracted_style_or_unknown",
        "completeness": 0.8
    }},
    "content_details": {{
        "text_content": "specific_text_or_theme_or_none",
        "visual_elements": ["element1", "element2"],
        "target_audience": "extracted_audience_or_unknown",
        "completeness": 0.6
    }},
    "production_specs": {{
        "color_preference": "extracted_or_unknown",
        "complexity": "simple|medium|complex|unknown",
        "brand_context": "extracted_or_none",
        "completeness": 0.4
    }},
    "overall_completeness": 0.65,
    "missing_critical": ["critical_item1", "critical_item2"],
    "could_improve": ["helpful_item1", "helpful_item2"]
}}"""

        try:
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": analysis_prompt}],
                temperature=0.2,
                max_tokens=500
            )
            
            return json.loads(response.choices[0].message.content)
            
        except Exception as e:
            self.logger.warning(f"Information analysis failed: {e}")
            return {
                "design_basics": {"type": "unknown", "placement": "unknown", "style": "unknown", "completeness": 0.3},
                "content_details": {"text_content": "unknown", "visual_elements": [], "target_audience": "unknown", "completeness": 0.3},
                "production_specs": {"color_preference": "unknown", "complexity": "unknown", "brand_context": "none", "completeness": 0.2},
                "overall_completeness": 0.3,
                "missing_critical": ["style", "placement", "content"],
                "could_improve": ["target_audience", "color_preference"]
            }

    async def _analyze_placement_intent(self, user_prompt: str) -> Dict[str, Any]:
        """Analyze and infer intended placement from user prompt"""
        
        placement_analysis_prompt = f"""Analyze this design request to infer the intended placement:

User Request: "{user_prompt}"

Look for explicit or implicit placement indicators:
- Explicit: "back of shirt", "front chest", "sleeve design"
- Implicit: "large graphic" (suggests back), "logo" (suggests front), "band poster style" (suggests back)

Consider design characteristics:
- Large/detailed designs → back placement
- Simple/logo designs → front chest  
- Statement pieces → back or front center
- Brand elements → front chest or sleeve

Respond with JSON:
{{
    "inferred_placement": "oversized_tshirt_back|tshirt_back|front_chest|hoodie_back|sleeve|unknown",
    "confidence": 0.8,
    "reasoning": "why this placement was inferred",
    "alternative_placements": ["other_option1", "other_option2"],
    "needs_clarification": true|false
}}"""

        try:
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": placement_analysis_prompt}],
                temperature=0.3,
                max_tokens=300
            )
            
            return json.loads(response.choices[0].message.content)
            
        except Exception as e:
            self.logger.warning(f"Placement analysis failed: {e}")
            return {
                "inferred_placement": "tshirt_back",
                "confidence": 0.5,
                "reasoning": "Default placement due to analysis failure",
                "alternative_placements": ["front_chest"],
                "needs_clarification": True
            }

    async def _create_follow_up_strategy(
        self, 
        information_analysis: Dict[str, Any], 
        placement_analysis: Dict[str, Any],
        user_prompt: str
    ) -> Dict[str, Any]:
        """Create intelligent follow-up question strategy"""
        
        missing_critical = information_analysis.get("missing_critical", [])
        could_improve = information_analysis.get("could_improve", [])
        overall_completeness = information_analysis.get("overall_completeness", 0.0)
        
        # Determine if we need follow-up questions
        needs_follow_up = overall_completeness < 0.7 or len(missing_critical) > 0
        
        if not needs_follow_up:
            return {
                "questions_needed": 0,
                "optimized_question": "",
                "estimated_additional_rounds": 0,
                "strategy": "proceed_with_generation"
            }
        
        # Create comprehensive single question combining multiple needs
        question_parts = []
        
        # Handle placement clarification
        if placement_analysis.get("needs_clarification", False):
            placement_options = self._get_placement_options(user_prompt)
            question_parts.append(f"Placement: {placement_options}")
        
        # Handle style/theme clarification
        if "style" in missing_critical:
            style_options = self._get_style_options(user_prompt)
            question_parts.append(f"Style: {style_options}")
        
        # Handle content clarification
        if "text_content" in missing_critical or "visual_elements" in missing_critical:
            question_parts.append("Content: Any specific text or visual elements to include?")
        
        # Handle audience clarification
        if "target_audience" in missing_critical:
            question_parts.append("Audience: Who is this design for? (age group, style preference)")
        
        # Handle production preferences
        if "color_preference" in could_improve:
            question_parts.append("Colors: Any color preferences or restrictions?")
        
        # Combine into single comprehensive question
        if question_parts:
            optimized_question = "To create the perfect design, I need a few quick details:\n\n" + "\n".join(f"• {part}" for part in question_parts)
            
            # Add helpful context
            optimized_question += "\n\nJust answer what you can - I'll work with whatever you provide!"
        else:
            optimized_question = ""
        
        return {
            "questions_needed": len(question_parts),
            "optimized_question": optimized_question,
            "estimated_additional_rounds": 1 if question_parts else 0,
            "strategy": "comprehensive_single_round",
            "question_parts": question_parts
        }

    def _get_placement_options(self, user_prompt: str) -> str:
        """Get placement options based on prompt analysis"""
        
        prompt_lower = user_prompt.lower()
        
        if any(word in prompt_lower for word in ["large", "detailed", "poster", "statement"]):
            return "Back of shirt (large design area) or front center?"
        elif any(word in prompt_lower for word in ["logo", "brand", "simple", "small"]):
            return "Front chest or sleeve?"
        else:
            return "Front chest, back, or sleeve placement?"

    def _get_style_options(self, user_prompt: str) -> str:
        """Get style options based on prompt analysis"""
        
        prompt_lower = user_prompt.lower()
        
        if any(word in prompt_lower for word in ["retro", "vintage", "old", "classic"]):
            return "Vintage style (70s, 80s, 90s) or modern take on vintage?"
        elif any(word in prompt_lower for word in ["clean", "simple", "minimal"]):
            return "Minimalist, modern clean, or geometric style?"
        elif any(word in prompt_lower for word in ["urban", "street", "graffiti", "bold"]):
            return "Streetwear, urban, or bold graphic style?"
        else:
            return "Style preference? (vintage, modern, minimalist, streetwear, artistic)"

    async def _assess_generation_readiness(
        self, 
        information_analysis: Dict[str, Any], 
        follow_up_strategy: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Assess if we have enough information to proceed with generation"""
        
        overall_completeness = information_analysis.get("overall_completeness", 0.0)
        missing_critical = information_analysis.get("missing_critical", [])
        
        # Determine readiness thresholds
        can_proceed = overall_completeness >= 0.6 and len(missing_critical) <= 1
        
        # Quality assessment
        if overall_completeness >= 0.8:
            quality_level = "excellent"
        elif overall_completeness >= 0.6:
            quality_level = "good"
        elif overall_completeness >= 0.4:
            quality_level = "acceptable"
        else:
            quality_level = "needs_improvement"
        
        return {
            "can_proceed": can_proceed,
            "quality_level": quality_level,
            "completeness_score": overall_completeness,
            "critical_missing_count": len(missing_critical),
            "generation_confidence": min(overall_completeness * 1.2, 1.0),  # Boost confidence slightly
            "recommendation": "proceed" if can_proceed else "gather_more_info"
        }

    async def _create_fallback_conversation_strategy(self, state: Dict[str, Any]) -> Dict[str, Any]:
        """Create fallback strategy when analysis fails"""
        
        return {
            "strategy": "basic_follow_up",
            "question": "Could you provide a bit more detail about the style and placement you have in mind?",
            "approach": "simple_clarification",
            "estimated_rounds": 1
        }

    async def create_iterative_question(self, state: Dict[str, Any], user_response: str) -> Dict[str, Any]:
        """Create follow-up question based on user's response to previous question"""
        
        conversation_history = state.get("conversation_history", [])
        conversation_history.append({"role": "user", "content": user_response})
        
        # Update state with new conversation
        state["conversation_history"] = conversation_history
        
        # Re-analyze with new information
        return await self.process(state)

    def extract_design_requirements(self, state: Dict[str, Any]) -> Dict[str, Any]:
        """Extract final design requirements from conversation state"""
        
        conversation_optimization = state.get("conversation_optimization", {})
        information_analysis = conversation_optimization.get("information_analysis", {})
        placement_analysis = conversation_optimization.get("placement_analysis", {})
        
        # Extract design requirements
        design_requirements = {
            "design_type": information_analysis.get("design_basics", {}).get("type", "graphic"),
            "placement": placement_analysis.get("inferred_placement", "tshirt_back"),
            "style": information_analysis.get("design_basics", {}).get("style", "modern"),
            "text_content": information_analysis.get("content_details", {}).get("text_content", ""),
            "target_audience": information_analysis.get("content_details", {}).get("target_audience", "general"),
            "color_preference": information_analysis.get("production_specs", {}).get("color_preference", "balanced"),
            "complexity": information_analysis.get("production_specs", {}).get("complexity", "medium"),
            "visual_elements": information_analysis.get("content_details", {}).get("visual_elements", []),
            "completeness_score": information_analysis.get("overall_completeness", 0.7)
        }
        
        return design_requirements


# Test function
async def test_conversation_optimizer():
    """Test the conversation optimizer agent"""
    print("🧪 Testing Conversation Optimizer Agent...")
    
    # Test cases with different levels of completeness
    test_cases = [
        {
            "user_prompt": "I want a vintage band poster design for the back of an oversized t-shirt with 'REBEL SOUND' text",
            "conversation_history": [],
            "expected_completeness": "high"
        },
        {
            "user_prompt": "Create a logo design",
            "conversation_history": [],
            "expected_completeness": "low"
        },
        {
            "user_prompt": "Minimalist mountain design",
            "conversation_history": [
                {"role": "assistant", "content": "What placement and any text?"},
                {"role": "user", "content": "Front chest, no text, clean style"}
            ],
            "expected_completeness": "medium"
        }
    ]
    
    agent = ConversationOptimizerAgent()
    
    for i, test_case in enumerate(test_cases, 1):
        print(f"\n📝 Test Case {i}: {test_case['expected_completeness']} completeness expected")
        print(f"   Prompt: \"{test_case['user_prompt'][:50]}...\"")
        
        result = await agent.process(test_case)
        
        if result["success"]:
            print(f"   ✅ Analysis complete")
            print(f"   📊 Information completeness: {result['information_completeness']:.2f}")
            print(f"   🚀 Can proceed: {result['can_proceed']}")
            print(f"   ❓ Follow-up needed: {result['follow_up_needed']}")
            print(f"   🔄 Estimated rounds: {result['estimated_rounds']}")
            
            if result["follow_up_needed"]:
                print(f"   💬 Smart question preview: \"{result['smart_question'][:80]}...\"")
        else:
            print(f"   ❌ Analysis failed: {result.get('error', 'Unknown error')}")
    
    print("\n🏁 Conversation Optimizer testing complete!")


if __name__ == "__main__":
    asyncio.run(test_conversation_optimizer())