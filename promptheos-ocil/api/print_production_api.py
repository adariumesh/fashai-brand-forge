"""
Print-Production OCIL FastAPI Service
API endpoints for frontend integration with the OCIL system
"""

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Dict, Any, Optional, List
import asyncio
import logging
import sys
from pathlib import Path

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from print_production_ocil import PrintProductionOCIL

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Print-Production OCIL API",
    description="Orchestrated Creative Intelligence Layer for print-ready clothing designs",
    version="1.0.0"
)

# Configure CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://promptheos.com"],  # Add your frontend domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize OCIL system
ocil = PrintProductionOCIL()

# Pydantic models for API requests/responses
class StartConversationRequest(BaseModel):
    user_id: str = Field(..., description="Unique user identifier")
    initial_prompt: str = Field(..., description="Initial design request")

class ContinueConversationRequest(BaseModel):
    session_id: str = Field(..., description="Session identifier")
    user_response: str = Field(..., description="User's response to follow-up question")

class IterateDesignRequest(BaseModel):
    session_id: str = Field(..., description="Session identifier")
    iteration_request: str = Field(..., description="What changes to make to the design")

class SaveToLibraryRequest(BaseModel):
    session_id: str = Field(..., description="Session identifier")
    design_name: str = Field(..., description="Name for the saved design")
    user_id: str = Field(..., description="User identifier")

class ConversationResponse(BaseModel):
    session_id: str
    status: str  # "needs_info", "completed", "error"
    message: str
    design: Optional[Dict[str, Any]] = None
    metadata: Optional[Dict[str, Any]] = None
    information_completeness: Optional[float] = None
    estimated_rounds: Optional[int] = None
    can_iterate: Optional[bool] = None

class IterationResponse(BaseModel):
    session_id: str
    status: str  # "iteration_completed", "error"
    design: Optional[Dict[str, Any]] = None
    metadata: Optional[Dict[str, Any]] = None
    message: str
    can_iterate: Optional[bool] = None

class SessionStatusResponse(BaseModel):
    session_id: str
    status: str
    conversation_rounds: int
    has_design: bool
    can_iterate: bool
    created_at: Optional[str] = None
    last_activity: str


@app.post("/api/conversation/start", response_model=ConversationResponse)
async def start_conversation(request: StartConversationRequest):
    """
    Start a new design conversation
    
    This endpoint analyzes the user's initial prompt and either:
    1. Proceeds directly to generation if sufficient information is provided
    2. Returns a smart follow-up question to gather missing requirements
    """
    try:
        logger.info(f"🚀 Starting conversation for user {request.user_id}")
        
        result = await ocil.start_conversation(
            user_id=request.user_id,
            initial_prompt=request.initial_prompt
        )
        
        return ConversationResponse(**result)
        
    except Exception as e:
        logger.error(f"❌ Start conversation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/conversation/continue", response_model=ConversationResponse)
async def continue_conversation(request: ContinueConversationRequest):
    """
    Continue an existing conversation with user's response
    
    Processes the user's response to a follow-up question and either:
    1. Proceeds to generation if now sufficient information is available
    2. Asks another optimized follow-up question if more details needed
    """
    try:
        logger.info(f"💬 Continuing conversation {request.session_id}")
        
        result = await ocil.continue_conversation(
            session_id=request.session_id,
            user_response=request.user_response
        )
        
        return ConversationResponse(**result)
        
    except Exception as e:
        logger.error(f"❌ Continue conversation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/design/iterate", response_model=IterationResponse)
async def iterate_design(request: IterateDesignRequest):
    """
    Iterate on an existing design based on user feedback
    
    Allows users to request changes to a completed design:
    - "Make it more colorful"
    - "Change the style to minimalist"
    - "Add more grunge effects"
    """
    try:
        logger.info(f"🔄 Iterating design for session {request.session_id}")
        
        result = await ocil.iterate_design(
            session_id=request.session_id,
            iteration_request=request.iteration_request
        )
        
        return IterationResponse(**result)
        
    except Exception as e:
        logger.error(f"❌ Design iteration failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/session/{session_id}/status", response_model=SessionStatusResponse)
async def get_session_status(session_id: str):
    """
    Get current status of a conversation session
    
    Useful for frontend to check session state and determine next actions
    """
    try:
        result = ocil.get_session_status(session_id)
        
        if result["status"] == "not_found":
            raise HTTPException(status_code=404, detail="Session not found")
        
        return SessionStatusResponse(**result)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Get session status failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/design/save-to-library")
async def save_to_library(request: SaveToLibraryRequest, background_tasks: BackgroundTasks):
    """
    Save a completed design to the user's library
    
    This endpoint integrates with Supabase to:
    1. Download the generated image
    2. Convert to base64 for permanent storage
    3. Save to the assets table with metadata
    """
    try:
        logger.info(f"💾 Saving design to library for session {request.session_id}")
        
        # Get session data
        session_status = ocil.get_session_status(request.session_id)
        
        if session_status["status"] != "completed":
            raise HTTPException(
                status_code=400, 
                detail="Cannot save incomplete design. Complete the design first."
            )
        
        # Schedule background task to save to Supabase
        background_tasks.add_task(
            _save_design_to_supabase,
            request.session_id,
            request.design_name,
            request.user_id
        )
        
        return {
            "status": "saving",
            "message": f"Saving '{request.design_name}' to your library...",
            "session_id": request.session_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Save to library failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


async def _save_design_to_supabase(session_id: str, design_name: str, user_id: str):
    """
    Background task to save design to Supabase
    """
    try:
        # This would integrate with your existing Supabase storage system
        # For now, we'll log the save operation
        
        logger.info(f"💾 [BACKGROUND] Saving design {design_name} for user {user_id}")
        
        # In production, this would:
        # 1. Get session data from OCIL
        # 2. Download image from URL
        # 3. Convert to base64
        # 4. Save to Supabase assets table with metadata
        
        session_data = ocil.sessions.get(session_id)
        if session_data:
            design_metadata = {
                "design_name": design_name,
                "placement": session_data.get("design_requirements", {}).get("placement"),
                "style": session_data.get("design_requirements", {}).get("style"),
                "model_used": session_data.get("generation_result", {}).get("model_used"),
                "generation_cost": session_data.get("generation_result", {}).get("cost"),
                "conversation_rounds": len(session_data.get("conversation_history", [])) // 2,
                "print_ready": True,
                "ocil_generated": True,
                "created_via": "print_production_ocil"
            }
            
            logger.info(f"💾 Design metadata prepared: {design_metadata}")
            # Here you would call your Supabase storage service
            
    except Exception as e:
        logger.error(f"❌ Background save failed: {str(e)}")


@app.get("/api/health")
async def health_check():
    """
    Health check endpoint
    """
    return {
        "status": "healthy",
        "service": "Print-Production OCIL API",
        "version": "1.0.0",
        "timestamp": "2025-01-25T12:00:00Z"
    }


@app.get("/api/capabilities")
async def get_capabilities():
    """
    Get OCIL system capabilities
    """
    return {
        "supported_placements": [
            "oversized_tshirt_back",
            "tshirt_back", 
            "front_chest",
            "hoodie_back",
            "sleeve"
        ],
        "supported_styles": [
            "vintage",
            "minimalist",
            "streetwear", 
            "artistic",
            "band_poster",
            "modern"
        ],
        "ai_models": [
            "dalle3",
            "stable_diffusion"
        ],
        "features": [
            "placement_intelligence",
            "research_enhanced_generation",
            "conversation_optimization",
            "design_iteration",
            "session_memory",
            "print_production_optimization"
        ],
        "max_conversation_rounds": 2,
        "average_generation_time": "15-45 seconds",
        "cost_range": "$0.002 - $0.040 per design"
    }


# Error handlers
@app.exception_handler(404)
async def not_found_handler(request, exc):
    return {
        "status": "error",
        "error": "not_found",
        "message": "The requested resource was not found",
        "detail": str(exc.detail) if hasattr(exc, 'detail') else None
    }


@app.exception_handler(500)
async def internal_error_handler(request, exc):
    return {
        "status": "error", 
        "error": "internal_server_error",
        "message": "An internal server error occurred",
        "detail": "Please try again or contact support if the issue persists"
    }


if __name__ == "__main__":
    import uvicorn
    
    print("🚀 Starting Print-Production OCIL API Server...")
    print("📍 Endpoints:")
    print("   POST /api/conversation/start - Start new design conversation")
    print("   POST /api/conversation/continue - Continue conversation")
    print("   POST /api/design/iterate - Iterate on design")
    print("   GET  /api/session/{id}/status - Get session status")
    print("   POST /api/design/save-to-library - Save to library")
    print("   GET  /api/capabilities - Get system capabilities")
    print("   GET  /api/health - Health check")
    
    uvicorn.run(
        "print_production_api:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_level="info"
    )