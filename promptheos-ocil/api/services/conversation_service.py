"""
Conversational Design Assistant Service
Processes natural language conversations and extracts design requirements
"""

import asyncio
import json
import sys
from pathlib import Path
from typing import Dict, Any, List, Optional
from openai import AsyncOpenAI
import uuid
from datetime import datetime

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent.parent))

from config.settings import get_settings
from api.models.requests import DesignType, ConversationAnalyzeResponse


class ConversationService:
    """Service for analyzing conversational design requests"""
    
    def __init__(self):
        self.settings = get_settings()
        self.openai_client = AsyncOpenAI(api_key=self.settings.openai_api_key)
        
        # System prompt for conversation analysis
        self.system_prompt = """You are an expert design consultant who extracts structured design requirements from natural conversations.

Your job is to analyze user messages and extract:
1. Design type (logo, poster, t-shirt, etc.)
2. Style requirements and aesthetics
3. Color preferences
4. Technical specifications
5. Brand/business context
6. Confidence in your analysis

ALWAYS respond with valid JSON in this exact format:
{
    "design_intent": {
        "primary_goal": "what the user wants to achieve",
        "use_case": "how/where the design will be used",
        "target_audience": "who will see this design"
    },
    "design_type": "logo|poster|t-shirt|business-card|social-media|banner|flyer|other",
    "style_requirements": ["modern", "minimalist", "professional"],
    "color_preferences": ["blue", "corporate colors", "earth tones"],
    "technical_specs": {
        "format": "vector|raster|print-ready",
        "dimensions": "specific size requirements",
        "output_format": "png|jpg|svg|pdf"
    },
    "brand_context": "business/brand information extracted",
    "confidence_score": 0.85,
    "suggested_questions": ["Should it include text?", "Any specific colors to avoid?"],
    "reasoning": "why you made these interpretations"
}

DESIGN TYPES:
- logo: Brand marks, company logos, personal logos
- poster: Large format prints, advertisements, announcements
- t-shirt: Apparel designs, clothing graphics
- business-card: Professional cards, contact information
- social-media: Instagram posts, Facebook covers, Twitter headers
- banner: Web banners, event banners, promotional graphics
- flyer: Promotional materials, event flyers, handouts
- other: Anything that doesn't fit the above categories

STYLE KEYWORDS:
modern, minimalist, vintage, retro, professional, playful, elegant, bold, clean, artistic, corporate, creative, geometric, organic, abstract, realistic

COLOR PREFERENCES:
Extract specific colors, color families, or emotional color descriptions (warm, cool, vibrant, muted, earth tones, corporate colors, brand colors)

Be conservative with confidence scores - only use >0.9 when you're very certain."""

    async def analyze_conversation(
        self, 
        message: str, 
        context: Dict[str, Any],
        user_id: Optional[str] = None,
        session_id: Optional[str] = None
    ) -> ConversationAnalyzeResponse:
        """Analyze a conversational message and extract design requirements"""
        
        try:
            # Build the analysis prompt
            context_info = ""
            if context:
                context_info = f"\nPrevious conversation context: {json.dumps(context, indent=2)}"
            
            user_message = f"""
User message: "{message}"
{context_info}

Analyze this message and extract structured design requirements. If this is a follow-up message, consider the previous context to build upon or refine the requirements.

Respond with valid JSON only."""

            # Call GPT-4o-mini for analysis
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": self.system_prompt},
                    {"role": "user", "content": user_message}
                ],
                temperature=0.3,  # Lower temperature for more consistent analysis
                max_tokens=800
            )
            
            # Parse the response
            response_text = response.choices[0].message.content.strip()
            
            try:
                analysis_data = json.loads(response_text)
            except json.JSONDecodeError as e:
                # Fallback parsing if JSON is malformed
                analysis_data = self._extract_fallback_analysis(message, response_text)
            
            # Validate and convert design type
            design_type = analysis_data.get("design_type", "other")
            try:
                design_type_enum = DesignType(design_type)
            except ValueError:
                design_type_enum = DesignType.OTHER
            
            # Update context for next conversation turn
            updated_context = context.copy() if context else {}
            updated_context.update({
                "last_message": message,
                "last_analysis": analysis_data,
                "design_type": design_type,
                "timestamp": datetime.now().isoformat(),
                "turn_count": updated_context.get("turn_count", 0) + 1
            })
            
            # Create response
            return ConversationAnalyzeResponse(
                design_intent=analysis_data.get("design_intent", {}),
                design_type=design_type_enum,
                style_requirements=analysis_data.get("style_requirements", []),
                color_preferences=analysis_data.get("color_preferences", []),
                technical_specs=analysis_data.get("technical_specs", {}),
                brand_context=analysis_data.get("brand_context", ""),
                confidence_score=analysis_data.get("confidence_score", 0.7),
                suggested_questions=analysis_data.get("suggested_questions", []),
                updated_context=updated_context
            )
            
        except Exception as e:
            # Return fallback analysis on error
            return self._create_fallback_response(message, context, str(e))
    
    def _extract_fallback_analysis(self, message: str, response_text: str) -> Dict[str, Any]:
        """Extract analysis from malformed JSON response"""
        
        # Basic keyword detection for design type
        message_lower = message.lower()
        design_type = "other"
        
        if any(word in message_lower for word in ["logo", "brand", "company"]):
            design_type = "logo"
        elif any(word in message_lower for word in ["poster", "print", "wall"]):
            design_type = "poster"
        elif any(word in message_lower for word in ["shirt", "t-shirt", "apparel", "clothing"]):
            design_type = "t-shirt"
        elif any(word in message_lower for word in ["card", "business card"]):
            design_type = "business-card"
        elif any(word in message_lower for word in ["social", "instagram", "facebook", "twitter"]):
            design_type = "social-media"
        
        # Extract basic style keywords
        style_keywords = []
        for style in ["modern", "minimalist", "vintage", "professional", "creative", "bold", "clean"]:
            if style in message_lower:
                style_keywords.append(style)
        
        return {
            "design_intent": {"primary_goal": "Design based on user request", "use_case": "General use"},
            "design_type": design_type,
            "style_requirements": style_keywords,
            "color_preferences": [],
            "technical_specs": {"format": "raster"},
            "brand_context": "",
            "confidence_score": 0.5,
            "suggested_questions": ["Can you provide more details about the style you prefer?"],
            "reasoning": "Fallback analysis due to parsing error"
        }
    
    def _create_fallback_response(
        self, 
        message: str, 
        context: Dict[str, Any], 
        error: str
    ) -> ConversationAnalyzeResponse:
        """Create a fallback response when analysis fails"""
        
        return ConversationAnalyzeResponse(
            design_intent={"primary_goal": "Design request", "use_case": "General"},
            design_type=DesignType.OTHER,
            style_requirements=[],
            color_preferences=[],
            technical_specs={},
            brand_context="",
            confidence_score=0.3,
            suggested_questions=["Could you describe what type of design you need?"],
            updated_context=context or {}
        )
    
    async def health_check(self) -> Dict[str, str]:
        """Check if the conversation service is healthy"""
        try:
            # Simple API test
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": "Hello"}],
                max_tokens=5
            )
            return {"status": "healthy", "openai": "connected"}
        except Exception as e:
            return {"status": "unhealthy", "openai": f"error: {str(e)}"}


# Singleton instance
conversation_service = ConversationService()


# Test function
async def test_conversation_service():
    """Test the conversation service with sample inputs"""
    print("🧪 Testing Conversation Service...")
    
    test_messages = [
        "I need a modern logo for my coffee shop",
        "Can you make it more minimalist with earth tones?",
        "I want a vintage travel poster for my wall",
        "Design a motivational quote for a t-shirt"
    ]
    
    context = {}
    
    for message in test_messages:
        print(f"\n📝 Testing: '{message}'")
        
        try:
            result = await conversation_service.analyze_conversation(
                message=message,
                context=context,
                user_id="test-user",
                session_id="test-session"
            )
            
            print(f"✅ Design type: {result.design_type}")
            print(f"🎨 Style: {result.style_requirements}")
            print(f"🎯 Confidence: {result.confidence_score:.2f}")
            
            # Update context for next message
            context = result.updated_context
            
        except Exception as e:
            print(f"❌ Error: {e}")
    
    print("\n🏁 Conversation service testing complete!")


if __name__ == "__main__":
    asyncio.run(test_conversation_service())