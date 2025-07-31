"""
OCIL Data Models and Schemas
Defines the data structures used throughout the OCIL system
"""

from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Any
from enum import Enum
from datetime import datetime


class AgentType(str, Enum):
    """Types of OCIL agents"""
    PROMPT_ENHANCER = "prompt_enhancer"
    IMAGE_GENERATOR = "image_generator"
    QUALITY_ASSESSOR = "quality_assessor"
    PRODUCT_MATCHER = "product_matcher"


class GenerationModel(str, Enum):
    """Supported AI generation models"""
    DALLE_3 = "dalle-3"
    STABLE_DIFFUSION = "stable-diffusion" 
    LEONARDO_AI = "leonardo-ai"
    PLAYGROUND_AI = "playground-ai"
    MIDJOURNEY = "midjourney"  # Legacy - maps to leonardo-ai


class QualityLevel(str, Enum):
    """Quality assessment levels"""
    EXCEPTIONAL = "exceptional"  # 9-10
    GOOD = "good"               # 7-8
    AVERAGE = "average"         # 5-6
    POOR = "poor"              # 1-4


class OCILState(BaseModel):
    """Main state object that flows through all agents"""
    
    # Input
    user_prompt: str = Field(..., description="Original user input")
    user_id: Optional[str] = Field(None, description="User identifier")
    
    # Enhanced Prompt
    enhanced_prompt: Optional[str] = Field(None, description="AI-optimized prompt")
    style_analysis: Dict[str, Any] = Field(default_factory=dict)
    
    # Generation
    generated_images: List[Dict[str, Any]] = Field(default_factory=list)
    selected_model: Optional[GenerationModel] = Field(None)
    generation_attempts: int = Field(default=0)
    
    # Quality Assessment
    quality_scores: Dict[str, float] = Field(default_factory=dict)
    quality_level: Optional[QualityLevel] = Field(None)
    selected_image: Optional[Dict[str, Any]] = Field(None)
    
    # Product Matching
    recommended_products: List[Dict[str, Any]] = Field(default_factory=list)
    optimal_product: Optional[Dict[str, Any]] = Field(None)
    
    # Metadata
    workflow_id: str = Field(..., description="Unique workflow identifier")
    started_at: datetime = Field(default_factory=datetime.now)
    completed_at: Optional[datetime] = Field(None)
    processing_time: Optional[float] = Field(None)
    
    # Error Handling
    errors: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)


class PromptAnalysis(BaseModel):
    """Result of prompt enhancement analysis"""
    original_prompt: str
    enhanced_prompt: str
    style_keywords: List[str]
    technical_parameters: Dict[str, str]
    confidence_score: float
    suggested_model: GenerationModel


class GeneratedImage(BaseModel):
    """Generated image with metadata"""
    image_url: str
    base64_data: Optional[str] = None
    model_used: GenerationModel
    generation_time: float
    seed: Optional[int] = None
    parameters: Dict[str, Any] = Field(default_factory=dict)


class QualityAssessment(BaseModel):
    """Quality assessment results"""
    overall_score: float = Field(..., ge=0, le=10)
    technical_score: float = Field(..., ge=0, le=10)
    design_score: float = Field(..., ge=0, le=10)
    commercial_score: float = Field(..., ge=0, le=10)
    
    quality_level: QualityLevel
    feedback: str
    suggestions: List[str] = Field(default_factory=list)
    
    # Detailed metrics
    resolution: Optional[tuple] = None
    color_profile: Optional[str] = None
    print_ready: bool = False


class ProductMatch(BaseModel):
    """Product matching recommendation"""
    product_id: str
    product_name: str
    category: str
    confidence_score: float = Field(..., ge=0, le=10)
    
    # Product details
    price: float
    profit_margin: float
    estimated_demand: float
    
    # Match reasoning
    match_reasons: List[str]
    design_fit_score: float
    market_potential: float


class AgentResult(BaseModel):
    """Standard result format for all agents"""
    agent_type: AgentType
    success: bool
    processing_time: float
    
    # Results
    output: Dict[str, Any] = Field(default_factory=dict)
    metadata: Dict[str, Any] = Field(default_factory=dict)
    
    # Error handling
    error: Optional[str] = None
    warnings: List[str] = Field(default_factory=list)


class WorkflowMetrics(BaseModel):
    """Performance metrics for workflow monitoring"""
    workflow_id: str
    user_id: Optional[str]
    
    # Timing
    total_processing_time: float
    agent_timings: Dict[AgentType, float]
    
    # Quality
    final_quality_score: float
    generation_attempts: int
    success_rate: float
    
    # Business metrics
    estimated_cost: float
    user_satisfaction: Optional[float] = None
    
    # System metrics
    timestamp: datetime = Field(default_factory=datetime.now)
    errors_encountered: int = 0


# Utility functions for model operations
def create_workflow_state(user_prompt: str, user_id: Optional[str] = None) -> OCILState:
    """Create a new workflow state"""
    import uuid
    
    return OCILState(
        user_prompt=user_prompt,
        user_id=user_id,
        workflow_id=str(uuid.uuid4())
    )


def quality_score_to_level(score: float) -> QualityLevel:
    """Convert numeric quality score to quality level"""
    if score >= 9.0:
        return QualityLevel.EXCEPTIONAL
    elif score >= 7.0:
        return QualityLevel.GOOD
    elif score >= 5.0:
        return QualityLevel.AVERAGE
    else:
        return QualityLevel.POOR


if __name__ == "__main__":
    # Test model creation
    state = create_workflow_state("test logo design", "user-123")
    print(f"✅ Created workflow state: {state.workflow_id}")
    print(f"   User prompt: {state.user_prompt}")
    print(f"   Started at: {state.started_at}")
    
    # Test quality level conversion
    for score in [9.5, 8.0, 6.0, 3.0]:
        level = quality_score_to_level(score)
        print(f"   Score {score} → {level.value}")