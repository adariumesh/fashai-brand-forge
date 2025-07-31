"""
API Request Models
Pydantic models for API request/response validation
"""

from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
from enum import Enum


class DesignType(str, Enum):
    """Supported design types"""
    LOGO = "logo"
    POSTER = "poster"
    T_SHIRT = "t-shirt"
    BUSINESS_CARD = "business-card"
    SOCIAL_MEDIA = "social-media"
    BANNER = "banner"
    FLYER = "flyer"
    OTHER = "other"


class ConversationAnalyzeRequest(BaseModel):
    """Request for conversation analysis endpoint"""
    message: str = Field(..., description="User's conversational message")
    context: Dict[str, Any] = Field(default_factory=dict, description="Previous conversation context")
    user_id: Optional[str] = Field(None, description="User identifier")
    session_id: Optional[str] = Field(None, description="Conversation session ID")


class ConversationAnalyzeResponse(BaseModel):
    """Response from conversation analysis"""
    design_intent: Dict[str, Any] = Field(..., description="Extracted design intent")
    design_type: DesignType = Field(..., description="Identified design type")
    style_requirements: List[str] = Field(default_factory=list, description="Style and aesthetic requirements")
    color_preferences: List[str] = Field(default_factory=list, description="Color preferences")
    technical_specs: Dict[str, Any] = Field(default_factory=dict, description="Technical specifications")
    brand_context: str = Field("", description="Brand or business context")
    confidence_score: float = Field(..., ge=0, le=1, description="Confidence in analysis")
    suggested_questions: List[str] = Field(default_factory=list, description="Follow-up questions to ask user")
    updated_context: Dict[str, Any] = Field(default_factory=dict, description="Updated conversation context")


class DesignGenerateRequest(BaseModel):
    """Request for design generation endpoint"""
    design_brief: Dict[str, Any] = Field(..., description="Structured design brief from conversation")
    user_preferences: Dict[str, Any] = Field(default_factory=dict, description="User preferences and constraints")
    priority: str = Field("normal", description="Generation priority (low, normal, high)")
    user_id: Optional[str] = Field(None, description="User identifier")
    session_id: Optional[str] = Field(None, description="Session identifier")


class DesignGenerateResponse(BaseModel):
    """Response from design generation (async job created)"""
    job_id: str = Field(..., description="Unique job identifier")
    estimated_time: int = Field(..., description="Estimated completion time in seconds")
    status: str = Field("queued", description="Initial job status")
    message: str = Field(..., description="Human-readable status message")


class JobStatus(str, Enum):
    """Job status values"""
    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class DesignStatusResponse(BaseModel):
    """Response for job status check"""
    job_id: str = Field(..., description="Job identifier")
    status: JobStatus = Field(..., description="Current job status")
    progress: int = Field(..., ge=0, le=100, description="Progress percentage")
    message: str = Field(..., description="Current status message")
    estimated_remaining: Optional[int] = Field(None, description="Estimated remaining time in seconds")
    error: Optional[str] = Field(None, description="Error message if failed")


class GeneratedDesign(BaseModel):
    """Generated design result"""
    image_url: str = Field(..., description="Generated image URL")
    base64_data: Optional[str] = Field(None, description="Base64 encoded image data")
    model_used: str = Field(..., description="AI model used for generation")
    generation_time: float = Field(..., description="Time taken to generate")
    quality_score: float = Field(..., ge=0, le=10, description="Quality assessment score")
    parameters: Dict[str, Any] = Field(default_factory=dict, description="Generation parameters used")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Additional metadata")


class DesignResultResponse(BaseModel):
    """Response for completed design job"""
    job_id: str = Field(..., description="Job identifier")
    status: JobStatus = Field(..., description="Final job status")
    generated_designs: List[GeneratedDesign] = Field(default_factory=list, description="Generated designs")
    conversation_context: Dict[str, Any] = Field(default_factory=dict, description="Conversation context used")
    total_processing_time: float = Field(..., description="Total processing time")
    cost_breakdown: Dict[str, float] = Field(default_factory=dict, description="Cost breakdown by service")
    recommended_products: List[Dict[str, Any]] = Field(default_factory=list, description="Recommended Printify products")
    error: Optional[str] = Field(None, description="Error message if failed")


class HealthCheckResponse(BaseModel):
    """Health check response"""
    status: str = Field("healthy", description="Service health status")
    timestamp: str = Field(..., description="Current timestamp")
    version: str = Field("1.0.0", description="API version")
    services: Dict[str, str] = Field(default_factory=dict, description="Dependent service status")


class ErrorResponse(BaseModel):
    """Standard error response"""
    error: str = Field(..., description="Error type")
    message: str = Field(..., description="Human-readable error message")
    details: Optional[Dict[str, Any]] = Field(None, description="Additional error details")
    timestamp: str = Field(..., description="Error timestamp")
    request_id: Optional[str] = Field(None, description="Request identifier for tracking")