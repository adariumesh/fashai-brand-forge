"""
Conversation Optimizer Agent
Integrated into main Promptheos application - minimizes conversation rounds
"""

import asyncio
import json
from typing import Dict, Any, List, Optional
from datetime import datetime
from openai import AsyncOpenAI
import os

class ConversationOptimizerAgent:
    """Agent specialized in minimizing conversation rounds while maximizing information gathering"""
    
    def __init__(self):
        self.openai_api_key = os.getenv('OPENAI_API_KEY')
        if self.openai_api_key:
            self.openai_client = AsyncOpenAI(api_key=self.openai_api_key)
        else:
            self.openai_client = None
            print("⚠️ OpenAI API key not found - using fallback conversation logic")
        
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

    async def analyze_conversation_completeness(self, user_prompt: str, conversation_history: List[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Analyze how complete our information is for generation"""
        
        if conversation_history is None:
            conversation_history = []
        
        if self.openai_client:
            return await self._ai_analyze_completeness(user_prompt, conversation_history)
        else:
            return self._basic_analyze_completeness(user_prompt)

    async def _ai_analyze_completeness(self, user_prompt: str, conversation_history: List[Dict[str, Any]]) -> Dict[str, Any]:
        """AI-powered analysis of information completeness"""
        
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
            print(f"AI analysis failed: {e}")
            return self._basic_analyze_completeness(user_prompt)

    def _basic_analyze_completeness(self, user_prompt: str) -> Dict[str, Any]:
        """Basic analysis without AI"""
        
        prompt_lower = user_prompt.lower()
        
        # Basic keyword detection
        has_style = any(word in prompt_lower for word in ["vintage", "modern", "minimalist", "streetwear", "artistic"])
        has_placement = any(word in prompt_lower for word in ["back", "front", "chest", "sleeve", "hoodie"])
        has_content = any(word in prompt_lower for word in ["text", "logo", "graphic", "design"])
        
        completeness = 0.3  # Base score
        if has_style:
            completeness += 0.2
        if has_placement:
            completeness += 0.2
        if has_content:
            completeness += 0.2
        if len(user_prompt.split()) > 10:  # Detailed prompt
            completeness += 0.1
        
        missing_critical = []
        if not has_style:
            missing_critical.append("style")
        if not has_placement:
            missing_critical.append("placement")
        if not has_content:
            missing_critical.append("content_type")
        
        return {
            "design_basics": {
                "type": "graphic" if has_content else "unknown",
                "placement": "tshirt_back" if has_placement else "unknown",
                "style": "modern" if has_style else "unknown",
                "completeness": completeness
            },
            "content_details": {
                "text_content": "unknown",
                "visual_elements": [],
                "target_audience": "unknown",
                "completeness": 0.3
            },
            "production_specs": {
                "color_preference": "unknown",
                "complexity": "medium",
                "brand_context": "none",
                "completeness": 0.2
            },
            "overall_completeness": completeness,
            "missing_critical": missing_critical,
            "could_improve": ["target_audience", "color_preference"]
        }

    async def create_smart_follow_up_question(self, information_analysis: Dict[str, Any], user_prompt: str) -> Dict[str, Any]:
        """Create intelligent follow-up question strategy"""
        
        missing_critical = information_analysis.get("missing_critical", [])
        could_improve = information_analysis.get("could_improve", [])
        overall_completeness = information_analysis.get("overall_completeness", 0.0)
        
        # Determine if we need follow-up questions
        needs_follow_up = overall_completeness < 0.7 or len(missing_critical) > 0
        
        if not needs_follow_up:
            return {
                "needs_follow_up": False,
                "smart_question": "",
                "estimated_rounds": 0,
                "can_proceed": True
            }
        
        # Create comprehensive single question combining multiple needs
        question_parts = []
        
        # Handle placement clarification
        if "placement" in missing_critical:
            placement_options = self._get_placement_options(user_prompt)
            question_parts.append(f"Placement: {placement_options}")
        
        # Handle style clarification
        if "style" in missing_critical:
            style_options = self._get_style_options(user_prompt)
            question_parts.append(f"Style: {style_options}")
        
        # Handle content clarification
        if "content_type" in missing_critical or "text_content" in could_improve:
            question_parts.append("Content: Any specific text or visual elements to include?")
        
        # Handle audience clarification
        if "target_audience" in could_improve:
            question_parts.append("Audience: Who is this design for? (age group, style preference)")
        
        # Handle production preferences
        if "color_preference" in could_improve:
            question_parts.append("Colors: Any color preferences or restrictions?")
        
        # Combine into single comprehensive question
        if question_parts:
            smart_question = "To create the perfect design, I need a few quick details:\n\n" + "\n".join(f"• {part}" for part in question_parts)
            smart_question += "\n\nJust answer what you can - I'll work with whatever you provide!"
        else:
            smart_question = "Could you provide a bit more detail about the style and placement you have in mind?"
        
        return {
            "needs_follow_up": True,
            "smart_question": smart_question,
            "estimated_rounds": 1,
            "can_proceed": False,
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

    def extract_design_requirements(self, information_analysis: Dict[str, Any], conversation_history: List[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Extract final design requirements from conversation analysis"""
        
        if conversation_history is None:
            conversation_history = []
        
        design_basics = information_analysis.get("design_basics", {})
        content_details = information_analysis.get("content_details", {})
        production_specs = information_analysis.get("production_specs", {})
        
        # Extract design requirements
        design_requirements = {
            "design_type": design_basics.get("type", "graphic"),
            "placement": design_basics.get("placement", "tshirt_back"),
            "style": design_basics.get("style", "modern"),
            "text_content": content_details.get("text_content", ""),
            "target_audience": content_details.get("target_audience", "general"),
            "color_preference": production_specs.get("color_preference", "balanced"),
            "complexity": production_specs.get("complexity", "medium"),
            "visual_elements": content_details.get("visual_elements", []),
            "completeness_score": information_analysis.get("overall_completeness", 0.7)
        }
        
        return design_requirements

    def infer_placement_from_prompt(self, user_prompt: str) -> Dict[str, Any]:
        """Analyze and infer intended placement from user prompt"""
        
        prompt_lower = user_prompt.lower()
        
        # Explicit placement indicators
        if "back" in prompt_lower:
            if "oversized" in prompt_lower or "large" in prompt_lower:
                placement = "oversized_tshirt_back"
            elif "hoodie" in prompt_lower:
                placement = "hoodie_back"
            else:
                placement = "tshirt_back"
            confidence = 0.9
        elif "front" in prompt_lower or "chest" in prompt_lower:
            placement = "front_chest"
            confidence = 0.9
        elif "sleeve" in prompt_lower:
            placement = "sleeve"
            confidence = 0.9
        else:
            # Implicit inference
            if any(word in prompt_lower for word in ["large", "detailed", "poster", "statement", "intricate"]):
                placement = "oversized_tshirt_back"
                confidence = 0.6
            elif any(word in prompt_lower for word in ["logo", "brand", "simple", "small"]):
                placement = "front_chest"
                confidence = 0.6
            else:
                placement = "tshirt_back"
                confidence = 0.4
        
        return {
            "inferred_placement": placement,
            "confidence": confidence,
            "reasoning": f"Inferred from prompt analysis",
            "needs_clarification": confidence < 0.7
        }