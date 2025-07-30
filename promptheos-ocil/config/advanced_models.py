"""
Advanced State-of-the-Art OCIL Models
Sophisticated data structures for multi-agent collaboration
"""

from typing import Dict, Any, List, Optional, Union
from pydantic import BaseModel, Field
from enum import Enum
from datetime import datetime
import uuid


class AgentRole(str, Enum):
    """Advanced agent roles in the OCIL ecosystem"""
    RESEARCH_AGENT = "research_agent"
    DESIGN_STRATEGIST = "design_strategist" 
    CREATIVE_DIRECTOR = "creative_director"
    QUALITY_CRITIC = "quality_critic"
    PRODUCT_EXPERT = "product_expert"
    LEARNING_AGENT = "learning_agent"
    ORCHESTRATOR = "orchestrator"


class WorkflowPhase(str, Enum):
    """Phases of the advanced OCIL workflow"""
    CONVERSATION_ANALYSIS = "conversation_analysis"
    RESEARCH_GATHERING = "research_gathering"
    STRATEGY_CREATION = "strategy_creation"
    CREATIVE_DIRECTION = "creative_direction"
    DESIGN_GENERATION = "design_generation"
    QUALITY_ASSESSMENT = "quality_assessment"
    ITERATIVE_IMPROVEMENT = "iterative_improvement"
    PRODUCT_OPTIMIZATION = "product_optimization"
    FINAL_DELIVERY = "final_delivery"


class ToolType(str, Enum):
    """Available tools for agents"""
    WEB_SEARCH = "web_search"
    WIKIPEDIA = "wikipedia"
    BRAND_RESEARCH = "brand_research"
    TREND_ANALYSIS = "trend_analysis"
    MARKET_DATA = "market_data"
    IMAGE_ANALYSIS = "image_analysis"
    COLOR_PALETTE = "color_palette"
    FONT_ANALYSIS = "font_analysis"


class AgentMessage(BaseModel):
    """Message between agents"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    from_agent: AgentRole = Field(..., description="Sending agent")
    to_agent: AgentRole = Field(..., description="Receiving agent")
    message_type: str = Field(..., description="Type of message")
    content: Dict[str, Any] = Field(..., description="Message content")
    priority: int = Field(default=5, ge=1, le=10, description="Message priority")
    timestamp: datetime = Field(default_factory=datetime.now)
    requires_response: bool = Field(default=False)


class ResearchFindings(BaseModel):
    """Research agent findings"""
    design_trends: List[str] = Field(default_factory=list)
    competitor_analysis: List[Dict[str, Any]] = Field(default_factory=list)
    brand_context: Dict[str, Any] = Field(default_factory=dict)
    market_insights: Dict[str, Any] = Field(default_factory=dict)
    color_trends: List[str] = Field(default_factory=list)
    typography_trends: List[str] = Field(default_factory=list)
    confidence_score: float = Field(default=0.0, ge=0, le=1)
    sources: List[str] = Field(default_factory=list)


class DesignStrategy(BaseModel):
    """Design strategist output"""
    strategic_direction: str = Field(..., description="Overall design direction")
    target_audience: Dict[str, Any] = Field(default_factory=dict)
    brand_positioning: str = Field("", description="Brand positioning strategy")
    visual_hierarchy: List[str] = Field(default_factory=list)
    color_strategy: Dict[str, Any] = Field(default_factory=dict)
    typography_strategy: Dict[str, Any] = Field(default_factory=dict)
    competitive_differentiation: List[str] = Field(default_factory=list)
    success_metrics: List[str] = Field(default_factory=list)
    confidence_score: float = Field(default=0.0, ge=0, le=1)


class CreativeDirection(BaseModel):
    """Creative director decisions"""
    selected_ai_models: List[str] = Field(default_factory=list)
    generation_parameters: Dict[str, Any] = Field(default_factory=dict)
    style_specifications: Dict[str, Any] = Field(default_factory=dict)
    technical_requirements: Dict[str, Any] = Field(default_factory=dict)
    variation_strategy: str = Field("", description="Strategy for generating variations")
    cost_optimization: Dict[str, float] = Field(default_factory=dict)
    expected_iterations: int = Field(default=1)
    confidence_score: float = Field(default=0.0, ge=0, le=1)


class QualityCritique(BaseModel):
    """Quality critic assessment"""
    overall_score: float = Field(..., ge=0, le=10)
    technical_score: float = Field(..., ge=0, le=10)
    creative_score: float = Field(..., ge=0, le=10)
    strategic_alignment_score: float = Field(..., ge=0, le=10)
    market_viability_score: float = Field(..., ge=0, le=10)
    
    strengths: List[str] = Field(default_factory=list)
    weaknesses: List[str] = Field(default_factory=list)
    improvement_suggestions: List[str] = Field(default_factory=list)
    
    requires_revision: bool = Field(default=False)
    revision_priority: int = Field(default=5, ge=1, le=10)
    
    detailed_feedback: Dict[str, Any] = Field(default_factory=dict)
    confidence_score: float = Field(default=0.0, ge=0, le=1)


class ProductMatch(BaseModel):
    """Advanced product matching"""
    product_id: str = Field(..., description="Product identifier")
    product_name: str = Field(..., description="Product name")
    category: str = Field(..., description="Product category")
    
    # Advanced matching scores
    design_compatibility_score: float = Field(..., ge=0, le=10)
    market_demand_score: float = Field(..., ge=0, le=10)
    profit_potential_score: float = Field(..., ge=0, le=10)
    trend_alignment_score: float = Field(..., ge=0, le=10)
    
    # Business metrics
    estimated_demand: int = Field(default=0)
    profit_margin: float = Field(default=0.0)
    production_complexity: str = Field("medium")
    time_to_market: int = Field(default=7)  # days
    
    # Reasoning
    match_reasoning: List[str] = Field(default_factory=list)
    risk_factors: List[str] = Field(default_factory=list)
    opportunities: List[str] = Field(default_factory=list)
    
    overall_confidence: float = Field(default=0.0, ge=0, le=1)


class AdvancedOCILState(BaseModel):
    """State-of-the-art OCIL state with multi-agent coordination"""
    
    # Core workflow data
    workflow_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: Optional[str] = Field(None)
    session_id: Optional[str] = Field(None)
    
    # Conversation context
    user_prompt: str = Field(..., description="Original user input")
    conversation_history: List[Dict[str, Any]] = Field(default_factory=list)
    extracted_intent: Dict[str, Any] = Field(default_factory=dict)
    
    # Multi-agent collaboration
    agent_messages: List[AgentMessage] = Field(default_factory=list)
    active_agents: List[AgentRole] = Field(default_factory=list)
    current_phase: WorkflowPhase = Field(WorkflowPhase.CONVERSATION_ANALYSIS)
    
    # Agent outputs
    research_findings: Optional[ResearchFindings] = Field(None)
    design_strategy: Optional[DesignStrategy] = Field(None)
    creative_direction: Optional[CreativeDirection] = Field(None)
    quality_critiques: List[QualityCritique] = Field(default_factory=list)
    product_matches: List[ProductMatch] = Field(default_factory=list)
    
    # Generation results
    generated_designs: List[Dict[str, Any]] = Field(default_factory=list)
    selected_design: Optional[Dict[str, Any]] = Field(None)
    iterations_completed: int = Field(default=0)
    
    # Workflow control
    decision_tree: Dict[str, Any] = Field(default_factory=dict)
    conditional_routing: List[str] = Field(default_factory=list)
    parallel_processes: List[str] = Field(default_factory=list)
    
    # Performance tracking
    started_at: datetime = Field(default_factory=datetime.now)
    completed_at: Optional[datetime] = Field(None)
    total_processing_time: Optional[float] = Field(None)
    cost_breakdown: Dict[str, float] = Field(default_factory=dict)
    
    # Quality and learning
    overall_confidence: float = Field(default=0.0, ge=0, le=1)
    success_metrics: Dict[str, float] = Field(default_factory=dict)
    learning_insights: List[str] = Field(default_factory=list)
    
    # Error handling
    errors: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    recovery_actions: List[str] = Field(default_factory=list)


class WorkflowDecision(BaseModel):
    """Decision point in the workflow"""
    decision_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    decision_point: str = Field(..., description="What decision needs to be made")
    available_options: List[str] = Field(..., description="Available options")
    decision_factors: Dict[str, float] = Field(..., description="Factors influencing decision")
    selected_option: Optional[str] = Field(None)
    confidence: float = Field(default=0.0, ge=0, le=1)
    reasoning: str = Field("", description="Why this decision was made")
    timestamp: datetime = Field(default_factory=datetime.now)


class AgentPerformanceMetrics(BaseModel):
    """Performance metrics for individual agents"""
    agent_role: AgentRole = Field(..., description="Agent being measured")
    tasks_completed: int = Field(default=0)
    average_processing_time: float = Field(default=0.0)
    success_rate: float = Field(default=0.0, ge=0, le=1)
    confidence_accuracy: float = Field(default=0.0, ge=0, le=1)
    cost_efficiency: float = Field(default=0.0)
    collaboration_score: float = Field(default=0.0, ge=0, le=10)
    learning_rate: float = Field(default=0.0)


# Utility functions
def create_advanced_workflow_state(
    user_prompt: str, 
    user_id: Optional[str] = None,
    session_id: Optional[str] = None
) -> AdvancedOCILState:
    """Create a new advanced workflow state"""
    return AdvancedOCILState(
        user_prompt=user_prompt,
        user_id=user_id,
        session_id=session_id
    )


def create_agent_message(
    from_agent: AgentRole,
    to_agent: AgentRole,
    message_type: str,
    content: Dict[str, Any],
    priority: int = 5,
    requires_response: bool = False
) -> AgentMessage:
    """Create a new agent message"""
    return AgentMessage(
        from_agent=from_agent,
        to_agent=to_agent,
        message_type=message_type,
        content=content,
        priority=priority,
        requires_response=requires_response
    )


if __name__ == "__main__":
    # Test the advanced models
    state = create_advanced_workflow_state(
        "I need a modern logo for my AI startup",
        user_id="test-user",
        session_id="test-session"
    )
    
    print(f"✅ Created advanced workflow state: {state.workflow_id}")
    print(f"   Current phase: {state.current_phase}")
    print(f"   User prompt: {state.user_prompt}")
    
    # Test agent message creation
    message = create_agent_message(
        from_agent=AgentRole.RESEARCH_AGENT,
        to_agent=AgentRole.DESIGN_STRATEGIST,
        message_type="research_complete",
        content={"findings": "AI startup trends analyzed"},
        priority=8,
        requires_response=True
    )
    
    print(f"✅ Created agent message: {message.id}")
    print(f"   From: {message.from_agent} → To: {message.to_agent}")
    print(f"   Priority: {message.priority}, Requires response: {message.requires_response}")
    
    print("\n🚀 Advanced OCIL models ready for state-of-the-art implementation!")