"""
Advanced Design Strategist Agent
Creates comprehensive design strategies based on research findings and user intent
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
from config.advanced_models import (
    AdvancedOCILState, AgentRole, AgentMessage, DesignStrategy, 
    ResearchFindings, create_agent_message
)
from config.settings import get_settings


class AdvancedDesignStrategist(BaseAgent):
    """Strategic design planning agent with comprehensive analysis capabilities"""
    
    def __init__(self):
        super().__init__(AgentType.PROMPT_ENHANCER, "advanced_design_strategist")
        self.settings = get_settings()
        self.openai_client = AsyncOpenAI(api_key=self.settings.openai_api_key)
        self.agent_role = AgentRole.DESIGN_STRATEGIST
        
        # Strategy creation prompt
        self.strategy_prompt = """You are a senior design strategist with 15+ years of experience creating award-winning brand identities and design systems.

Your expertise includes:
- Brand positioning and differentiation strategy
- Target audience analysis and persona development
- Visual identity systems and design language creation
- Competitive landscape analysis and positioning
- Cross-platform design consistency and scalability

Given research findings and user requirements, create a comprehensive design strategy that serves as the foundation for all creative decisions.

Respond with JSON in this exact format:
{
    "strategic_direction": "clear, actionable strategic statement",
    "target_audience": {
        "primary": "detailed primary audience description",
        "secondary": "secondary audience if applicable",
        "demographics": "age, income, interests, behavior",
        "psychographics": "values, motivations, lifestyle"
    },
    "brand_positioning": "unique market position and value proposition",
    "visual_hierarchy": ["most important element", "secondary element", "supporting elements"],
    "color_strategy": {
        "primary_colors": ["#hex1", "#hex2"],
        "color_psychology": "emotional impact and meaning",
        "application_guidelines": "how colors should be used"
    },
    "typography_strategy": {
        "primary_typeface": "recommended font family or style",
        "hierarchy": "headline, body, caption guidelines",
        "personality": "modern, classic, friendly, etc."
    },
    "competitive_differentiation": ["unique aspect 1", "unique aspect 2"],
    "success_metrics": ["measurable outcome 1", "measurable outcome 2"],
    "confidence_score": 0.85
}

Focus on strategic thinking that will guide all subsequent creative decisions. Consider scalability, memorability, and market impact."""

    def validate_input(self, state: AdvancedOCILState) -> bool:
        """Validate that we have research findings to work with"""
        return bool(state.user_prompt and (state.research_findings or state.extracted_intent))

    async def process(self, state: AdvancedOCILState) -> Dict[str, Any]:
        """Create comprehensive design strategy based on research and user intent"""
        try:
            self.logger.info("🎯 Starting strategic design planning")
            
            # Analyze user intent and research findings
            strategy_input = await self._prepare_strategy_input(state)
            
            # Create comprehensive design strategy
            strategy = await self._create_design_strategy(strategy_input)
            
            # Validate and enhance strategy
            enhanced_strategy = await self._enhance_strategy(state, strategy)
            
            # Update state with strategy
            state.design_strategy = enhanced_strategy
            
            # Send strategic direction to Creative Director
            message = create_agent_message(
                from_agent=self.agent_role,
                to_agent=AgentRole.CREATIVE_DIRECTOR,
                message_type="strategy_complete",
                content={
                    "strategy": enhanced_strategy.model_dump(),
                    "confidence": enhanced_strategy.confidence_score,
                    "strategic_priorities": self._extract_priorities(enhanced_strategy)
                },
                priority=9,
                requires_response=True
            )
            state.agent_messages.append(message)
            
            # Also notify Product Expert for market alignment
            product_message = create_agent_message(
                from_agent=self.agent_role,
                to_agent=AgentRole.PRODUCT_EXPERT,
                message_type="strategy_for_product_alignment",
                content={
                    "target_audience": enhanced_strategy.target_audience,
                    "brand_positioning": enhanced_strategy.brand_positioning,
                    "success_metrics": enhanced_strategy.success_metrics
                },
                priority=7,
                requires_response=False
            )
            state.agent_messages.append(product_message)
            
            self.logger.info(f"✅ Design strategy completed with confidence: {enhanced_strategy.confidence_score:.2f}")
            
            return {
                "success": True,
                "strategy": enhanced_strategy.model_dump(),
                "strategic_priorities": self._extract_priorities(enhanced_strategy),
                "collaboration_messages": 2,
                "processing_time": 0
            }
            
        except Exception as e:
            self.logger.error(f"❌ Strategy creation failed: {str(e)}")
            # Create fallback strategy
            fallback_strategy = await self._create_fallback_strategy(state)
            state.design_strategy = fallback_strategy
            
            return {
                "success": False,
                "error": str(e),
                "fallback_strategy": fallback_strategy.model_dump()
            }

    async def _prepare_strategy_input(self, state: AdvancedOCILState) -> Dict[str, Any]:
        """Prepare comprehensive input for strategy creation"""
        
        strategy_input = {
            "user_request": state.user_prompt,
            "extracted_intent": state.extracted_intent,
            "conversation_context": state.conversation_history
        }
        
        # Include research findings if available
        if state.research_findings:
            strategy_input["research"] = {
                "design_trends": state.research_findings.design_trends,
                "competitor_analysis": state.research_findings.competitor_analysis,
                "brand_context": state.research_findings.brand_context,
                "market_insights": state.research_findings.market_insights,
                "color_trends": state.research_findings.color_trends,
                "typography_trends": state.research_findings.typography_trends,
                "confidence": state.research_findings.confidence_score
            }
        
        # Add any agent messages for context
        relevant_messages = [
            msg for msg in state.agent_messages 
            if msg.to_agent == self.agent_role or msg.from_agent == AgentRole.RESEARCH_AGENT
        ]
        strategy_input["agent_insights"] = [msg.content for msg in relevant_messages]
        
        return strategy_input

    async def _create_design_strategy(self, strategy_input: Dict[str, Any]) -> DesignStrategy:
        """Create comprehensive design strategy using GPT-4o-mini"""
        
        prompt = f"""Create a comprehensive design strategy based on this information:

User Request: "{strategy_input['user_request']}"

Extracted Intent: {json.dumps(strategy_input.get('extracted_intent', {}), indent=2)}

Research Findings: {json.dumps(strategy_input.get('research', {}), indent=2)}

Agent Insights: {json.dumps(strategy_input.get('agent_insights', []), indent=2)}

{self.strategy_prompt}"""

        try:
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are a world-class design strategist."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.4,  # Balanced creativity and consistency
                max_tokens=1000
            )
            
            strategy_data = json.loads(response.choices[0].message.content)
            
            return DesignStrategy(
                strategic_direction=strategy_data.get("strategic_direction", ""),
                target_audience=strategy_data.get("target_audience", {}),
                brand_positioning=strategy_data.get("brand_positioning", ""),
                visual_hierarchy=strategy_data.get("visual_hierarchy", []),
                color_strategy=strategy_data.get("color_strategy", {}),
                typography_strategy=strategy_data.get("typography_strategy", {}),
                competitive_differentiation=strategy_data.get("competitive_differentiation", []),
                success_metrics=strategy_data.get("success_metrics", []),
                confidence_score=strategy_data.get("confidence_score", 0.7)
            )
            
        except Exception as e:
            self.logger.error(f"Strategy creation failed: {e}")
            # Return fallback strategy
            return await self._create_fallback_strategy_from_input(strategy_input)

    async def _enhance_strategy(self, state: AdvancedOCILState, strategy: DesignStrategy) -> DesignStrategy:
        """Enhance strategy with additional analysis and validation"""
        
        # Cross-reference with research findings for consistency
        if state.research_findings:
            # Ensure color strategy aligns with trends
            if state.research_findings.color_trends:
                current_colors = strategy.color_strategy.get("primary_colors", [])
                if not current_colors:
                    # Suggest colors based on trends
                    strategy.color_strategy["trend_alignment"] = state.research_findings.color_trends[:3]
            
            # Ensure typography aligns with trends
            if state.research_findings.typography_trends:
                if not strategy.typography_strategy.get("primary_typeface"):
                    strategy.typography_strategy["trending_options"] = state.research_findings.typography_trends[:2]
        
        # Add scalability considerations
        strategy.success_metrics.extend([
            "Cross-platform consistency",
            "Scalability across touchpoints",
            "Brand recognition metrics"
        ])
        
        # Boost confidence if strategy is well-supported by research
        if state.research_findings and state.research_findings.confidence_score > 0.7:
            strategy.confidence_score = min(strategy.confidence_score + 0.1, 1.0)
        
        return strategy

    async def _create_fallback_strategy(self, state: AdvancedOCILState) -> DesignStrategy:
        """Create basic strategy when primary process fails"""
        
        # Extract basic info from user prompt
        prompt_lower = state.user_prompt.lower()
        
        # Infer design type and industry
        design_type = "logo" if "logo" in prompt_lower else "design"
        industry = "technology" if any(word in prompt_lower for word in ["tech", "ai", "app", "startup"]) else "general"
        
        return DesignStrategy(
            strategic_direction=f"Create a professional {design_type} that establishes strong brand presence in the {industry} market",
            target_audience={
                "primary": "Professional decision-makers and end users",
                "demographics": "25-45, tech-savvy, quality-conscious",
                "psychographics": "Values innovation, reliability, and modern aesthetics"
            },
            brand_positioning="Professional, trustworthy, and forward-thinking",
            visual_hierarchy=["Primary brand element", "Supporting text", "Additional details"],
            color_strategy={
                "primary_colors": ["#2563EB", "#1F2937"],  # Professional blue and gray
                "color_psychology": "Trust, professionalism, innovation",
                "application_guidelines": "Use primary blue for emphasis, gray for balance"
            },
            typography_strategy={
                "primary_typeface": "Clean, modern sans-serif",
                "hierarchy": "Bold headings, regular body text",
                "personality": "Professional, approachable, modern"
            },
            competitive_differentiation=["Professional execution", "Modern aesthetic", "Memorable design"],
            success_metrics=["Brand recognition", "Professional perception", "Memorability"],
            confidence_score=0.5  # Lower confidence for fallback
        )

    async def _create_fallback_strategy_from_input(self, strategy_input: Dict[str, Any]) -> DesignStrategy:
        """Create fallback strategy from prepared input"""
        user_request = strategy_input.get("user_request", "")
        
        return await self._create_fallback_strategy(type('State', (), {'user_prompt': user_request})())

    def _extract_priorities(self, strategy: DesignStrategy) -> List[str]:
        """Extract key strategic priorities for other agents"""
        priorities = []
        
        if strategy.strategic_direction:
            priorities.append(f"Strategic Direction: {strategy.strategic_direction}")
        
        if strategy.competitive_differentiation:
            priorities.append(f"Key Differentiators: {', '.join(strategy.competitive_differentiation[:2])}")
        
        if strategy.target_audience.get("primary"):
            priorities.append(f"Primary Audience: {strategy.target_audience['primary']}")
        
        if strategy.visual_hierarchy:
            priorities.append(f"Visual Priority: {strategy.visual_hierarchy[0]}")
        
        return priorities


# Test function
async def test_design_strategist():
    """Test the advanced design strategist agent"""
    print("🧪 Testing Advanced Design Strategist Agent...")
    
    from config.advanced_models import create_advanced_workflow_state, ResearchFindings
    
    # Create test state with research findings
    state = create_advanced_workflow_state(
        "I need a modern logo for my AI-powered fitness app startup",
        user_id="test-user",
        session_id="test-session"
    )
    
    # Add mock research findings
    state.research_findings = ResearchFindings(
        design_trends=["minimalist", "gradient overlays", "geometric shapes"],
        competitor_analysis=[
            {"company": "Fitbit", "approach": "Simple, health-focused branding"},
            {"company": "MyFitnessPal", "approach": "Friendly, accessible design"}
        ],
        brand_context={"industry": "fitness tech", "standards": "mobile-first, energetic"},
        market_insights={"demand": "high", "opportunities": ["AI differentiation", "personalization"]},
        color_trends=["#FF6B6B", "#4ECDC4", "#45B7D1"],
        typography_trends=["modern sans-serif", "rounded letterforms"],
        confidence_score=0.8,
        sources=["design_trends_2024", "competitor_research"]
    )
    
    # Add extracted intent
    state.extracted_intent = {
        "design_type": "logo",
        "industry": "fitness_tech",
        "style": "modern",
        "target": "AI startup",
        "key_features": ["AI", "fitness", "app"]
    }
    
    # Test strategist agent
    agent = AdvancedDesignStrategist()
    result = await agent.process(state)
    
    if result["success"]:
        print("✅ Design strategy completed successfully!")
        print(f"   Confidence: {result['strategy']['confidence_score']:.2f}")
        print(f"   Strategic Direction: {result['strategy']['strategic_direction'][:100]}...")
        print(f"   Target Audience: {result['strategy']['target_audience']['primary'][:80]}...")
        print(f"   Brand Positioning: {result['strategy']['brand_positioning'][:80]}...")
        print(f"   Collaboration Messages: {result['collaboration_messages']}")
        print(f"   Strategic Priorities: {len(result['strategic_priorities'])}")
    else:
        print(f"❌ Strategy creation failed: {result.get('error', 'Unknown error')}")
        if "fallback_strategy" in result:
            print("🔄 Fallback strategy created")
    
    print("\n🏁 Advanced design strategist testing complete!")


if __name__ == "__main__":
    asyncio.run(test_design_strategist())