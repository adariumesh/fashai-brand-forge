"""
Advanced Research Agent
State-of-the-art agent with web search, trend analysis, and market research capabilities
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
    AdvancedOCILState, AgentRole, AgentMessage, ResearchFindings, 
    ToolType, create_agent_message
)
from config.settings import get_settings

# Tool imports (with fallbacks for missing dependencies)
try:
    from duckduckgo_search import DDGS
    DDGS_AVAILABLE = True
except ImportError:
    DDGS_AVAILABLE = False
    
try:
    import wikipedia
    WIKIPEDIA_AVAILABLE = True
except ImportError:
    WIKIPEDIA_AVAILABLE = False


class AdvancedResearchAgent(BaseAgent):
    """State-of-the-art research agent with tool integration"""
    
    def __init__(self):
        super().__init__(AgentType.PROMPT_ENHANCER, "advanced_research_agent")
        self.settings = get_settings()
        self.openai_client = AsyncOpenAI(api_key=self.settings.openai_api_key)
        self.agent_role = AgentRole.RESEARCH_AGENT
        
        # Research tools
        self.available_tools = []
        if DDGS_AVAILABLE:
            self.available_tools.append(ToolType.WEB_SEARCH)
        if WIKIPEDIA_AVAILABLE:
            self.available_tools.append(ToolType.WIKIPEDIA)
        
        # Research analysis prompt
        self.analysis_prompt = """You are an expert design researcher with access to real-time web data. 

Your job is to analyze design requirements and conduct comprehensive research to inform strategic design decisions.

Available tools: {tools}

When analyzing user requirements, research:
1. Current design trends in the relevant industry/category
2. Competitor analysis and market positioning  
3. Brand context and industry standards
4. Color and typography trends
5. Target audience preferences
6. Market demand and opportunities

Provide comprehensive findings with confidence scores and source attribution.

Respond with JSON in this format:
{{
    "design_trends": ["trend1", "trend2"],
    "competitor_analysis": [{{"company": "name", "approach": "description"}}],
    "brand_context": {{"industry": "info", "standards": "requirements"}},
    "market_insights": {{"demand": "high/medium/low", "opportunities": ["opp1"]}},
    "color_trends": ["#color1", "earth-tones"],
    "typography_trends": ["sans-serif", "modern"],
    "confidence_score": 0.85,
    "sources": ["source1", "source2"],
    "research_strategy": "methodology used"
}}"""

    def validate_input(self, state: AdvancedOCILState) -> bool:
        """Validate that we have sufficient input for research"""
        return bool(state.user_prompt and len(state.user_prompt.strip()) > 0)

    async def process(self, state: AdvancedOCILState) -> Dict[str, Any]:
        """Conduct comprehensive research for design strategy"""
        try:
            self.logger.info("🔍 Starting advanced research phase")
            
            # Extract research queries from user intent
            research_queries = await self._generate_research_queries(state)
            
            # Conduct multi-source research
            research_data = {}
            for query_type, query in research_queries.items():
                self.logger.info(f"🔍 Researching: {query_type}")
                data = await self._conduct_research(query_type, query)
                research_data[query_type] = data
            
            # Analyze and synthesize findings
            findings = await self._analyze_research_findings(state, research_data)
            
            # Update state with research findings
            state.research_findings = findings
            
            # Send message to next agent
            message = create_agent_message(
                from_agent=self.agent_role,
                to_agent=AgentRole.DESIGN_STRATEGIST,
                message_type="research_complete",
                content={
                    "findings": findings.model_dump(),
                    "confidence": findings.confidence_score,
                    "research_queries": research_queries
                },
                priority=8,
                requires_response=True
            )
            state.agent_messages.append(message)
            
            self.logger.info(f"✅ Research completed with confidence: {findings.confidence_score:.2f}")
            
            return {
                "success": True,
                "findings": findings.model_dump(),
                "research_queries": research_queries,
                "tools_used": self.available_tools,
                "processing_time": 0  # Will be set by base class
            }
            
        except Exception as e:
            self.logger.error(f"❌ Research failed: {str(e)}")
            return {
                "success": False,
                "error": str(e),
                "fallback_research": await self._create_fallback_research(state)
            }

    async def _generate_research_queries(self, state: AdvancedOCILState) -> Dict[str, str]:
        """Generate targeted research queries based on user intent"""
        
        prompt = f"""Analyze this design request and generate specific research queries:

User Request: "{state.user_prompt}"
Context: {state.extracted_intent}

Generate 5 specific research queries that would provide valuable insights for this design project:

1. Industry/trend query
2. Competitor analysis query  
3. Brand/market context query
4. Visual/aesthetic query
5. Target audience query

Respond with JSON:
{{
    "industry_trends": "specific search query",
    "competitor_analysis": "specific search query", 
    "brand_context": "specific search query",
    "visual_trends": "specific search query",
    "audience_research": "specific search query"
}}"""

        try:
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=300
            )
            
            query_data = json.loads(response.choices[0].message.content)
            return query_data
            
        except Exception as e:
            self.logger.warning(f"Failed to generate research queries: {e}")
            # Fallback queries
            return {
                "industry_trends": f"{state.user_prompt} design trends 2024",
                "competitor_analysis": f"{state.user_prompt} competitor examples",
                "brand_context": f"{state.user_prompt} brand guidelines",
                "visual_trends": f"{state.user_prompt} color typography trends",
                "audience_research": f"{state.user_prompt} target audience preferences"
            }

    async def _conduct_research(self, query_type: str, query: str) -> Dict[str, Any]:
        """Conduct research using available tools"""
        research_results = {
            "query": query,
            "results": [],
            "sources": [],
            "timestamp": datetime.now().isoformat()
        }
        
        # Web search using DuckDuckGo
        if DDGS_AVAILABLE and ToolType.WEB_SEARCH in self.available_tools:
            try:
                with DDGS() as ddgs:
                    results = list(ddgs.text(query, max_results=5))
                    for result in results:
                        research_results["results"].append({
                            "title": result.get("title", ""),
                            "snippet": result.get("body", ""),
                            "url": result.get("href", "")
                        })
                        research_results["sources"].append(result.get("href", ""))
                        
                self.logger.info(f"🌐 Found {len(results)} web results for {query_type}")
                        
            except Exception as e:
                self.logger.warning(f"Web search failed for {query}: {e}")
        
        # Wikipedia search for general knowledge
        if WIKIPEDIA_AVAILABLE and ToolType.WIKIPEDIA in self.available_tools:
            try:
                # Extract key terms for Wikipedia search
                search_terms = query.split()[:3]  # Use first 3 words
                search_query = " ".join(search_terms)
                
                pages = wikipedia.search(search_query, results=3)
                for page_title in pages:
                    try:
                        page = wikipedia.page(page_title)
                        research_results["results"].append({
                            "title": page.title,
                            "snippet": page.summary[:200] + "...",
                            "url": page.url,
                            "source": "wikipedia"
                        })
                        research_results["sources"].append(page.url)
                    except wikipedia.exceptions.DisambiguationError:
                        continue
                    except wikipedia.exceptions.PageError:
                        continue
                        
                self.logger.info(f"📚 Found {len(pages)} Wikipedia results for {query_type}")
                        
            except Exception as e:
                self.logger.warning(f"Wikipedia search failed for {query}: {e}")
        
        return research_results

    async def _analyze_research_findings(
        self, 
        state: AdvancedOCILState, 
        research_data: Dict[str, Any]
    ) -> ResearchFindings:
        """Analyze and synthesize research findings using GPT-4o-mini"""
        
        # Prepare research summary for analysis
        research_summary = {}
        all_sources = []
        
        for query_type, data in research_data.items():
            research_summary[query_type] = {
                "query": data["query"],
                "results_count": len(data["results"]),
                "key_findings": [r["snippet"] for r in data["results"][:3]]  # Top 3 results
            }
            all_sources.extend(data["sources"])
        
        analysis_prompt = f"""Analyze this research data and extract actionable design insights:

Original Request: "{state.user_prompt}"

Research Findings:
{json.dumps(research_summary, indent=2)}

Synthesize this research into comprehensive design guidance:

{self.analysis_prompt.format(tools=self.available_tools)}"""

        try:
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": analysis_prompt}],
                temperature=0.4,
                max_tokens=800
            )
            
            analysis_data = json.loads(response.choices[0].message.content)
            
            return ResearchFindings(
                design_trends=analysis_data.get("design_trends", []),
                competitor_analysis=analysis_data.get("competitor_analysis", []),
                brand_context=analysis_data.get("brand_context", {}),
                market_insights=analysis_data.get("market_insights", {}),
                color_trends=analysis_data.get("color_trends", []),
                typography_trends=analysis_data.get("typography_trends", []),
                confidence_score=analysis_data.get("confidence_score", 0.7),
                sources=list(set(all_sources))  # Remove duplicates
            )
            
        except Exception as e:
            self.logger.error(f"Research analysis failed: {e}")
            return await self._create_fallback_research(state)

    async def _create_fallback_research(self, state: AdvancedOCILState) -> ResearchFindings:
        """Create fallback research when tools fail"""
        
        # Basic analysis based on user prompt keywords
        prompt_lower = state.user_prompt.lower()
        
        # Infer design trends based on keywords
        trends = []
        if "modern" in prompt_lower:
            trends.extend(["minimalist", "clean lines", "contemporary"])
        if "vintage" in prompt_lower:
            trends.extend(["retro", "classic", "nostalgic"])
        if "logo" in prompt_lower:
            trends.extend(["scalable", "memorable", "brand-focused"])
        
        return ResearchFindings(
            design_trends=trends or ["professional", "clean", "modern"],
            competitor_analysis=[{
                "note": "Fallback analysis - limited research tools available",
                "recommendation": "Manual competitor research recommended"
            }],
            brand_context={"status": "fallback", "needs_manual_research": True},
            market_insights={"status": "limited", "confidence": "low"},
            color_trends=["modern palette", "brand appropriate"],
            typography_trends=["clean", "readable"],
            confidence_score=0.3,
            sources=["fallback_analysis"]
        )


# Test function
async def test_research_agent():
    """Test the advanced research agent"""
    print("🧪 Testing Advanced Research Agent...")
    
    from config.advanced_models import create_advanced_workflow_state
    
    # Create test state
    state = create_advanced_workflow_state(
        "I need a modern logo for my AI-powered fitness app startup",
        user_id="test-user",
        session_id="test-session"
    )
    
    # Add some extracted intent
    state.extracted_intent = {
        "design_type": "logo",
        "industry": "fitness_tech",
        "style": "modern",
        "target": "AI startup"
    }
    
    # Test research agent
    agent = AdvancedResearchAgent()
    result = await agent.process(state)
    
    if result["success"]:
        print("✅ Research completed successfully!")
        print(f"   Tools used: {result['tools_used']}")
        print(f"   Confidence: {result['findings']['confidence_score']:.2f}")
        print(f"   Design trends: {result['findings']['design_trends']}")
        print(f"   Sources: {len(result['findings']['sources'])}")
        print(f"   Agent messages: {len(state.agent_messages)}")
    else:
        print(f"❌ Research failed: {result.get('error', 'Unknown error')}")
        if "fallback_research" in result:
            print("🔄 Fallback research available")
    
    print("\n🏁 Advanced research agent testing complete!")


if __name__ == "__main__":
    asyncio.run(test_research_agent())