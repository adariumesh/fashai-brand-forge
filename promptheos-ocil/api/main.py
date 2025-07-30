"""
OCIL Backend API Service
FastAPI application for conversational AI design generation
"""

import sys
from pathlib import Path
from typing import Dict, Any
import uuid
from datetime import datetime
import asyncio

from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent))

from api.models.requests import (
    ConversationAnalyzeRequest, ConversationAnalyzeResponse,
    DesignGenerateRequest, DesignGenerateResponse,
    DesignStatusResponse, DesignResultResponse,
    HealthCheckResponse, ErrorResponse,
    JobStatus
)
from api.services.conversation_service import conversation_service
from config.settings import get_settings

# Initialize FastAPI app
app = FastAPI(
    title="OCIL - Orchestrated Creative Intelligence Layer",
    description="AI-powered conversational design generation API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration for Promptheos frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],  # Add your frontend URLs
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory job storage (in production, use Redis or database)
jobs_storage: Dict[str, Dict[str, Any]] = {}

# Settings
settings = get_settings()


@app.get("/", response_model=Dict[str, str])
async def root():
    """Root endpoint with API information"""
    return {
        "service": "OCIL API",
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs",
        "health": "/health"
    }


@app.get("/health", response_model=HealthCheckResponse)
async def health_check():
    """Health check endpoint"""
    try:
        # Check conversation service
        conv_health = await conversation_service.health_check()
        
        services_status = {
            "conversation_service": conv_health.get("status", "unknown"),
            "openai": conv_health.get("openai", "unknown"),
            "database": "not_implemented",  # TODO: Add when integrated
            "redis": "not_implemented"      # TODO: Add when job queue implemented
        }
        
        overall_status = "healthy" if all(
            status == "healthy" or status == "connected" 
            for status in services_status.values() 
            if status != "not_implemented"
        ) else "degraded"
        
        return HealthCheckResponse(
            status=overall_status,
            timestamp=datetime.now().isoformat(),
            version="1.0.0",
            services=services_status
        )
        
    except Exception as e:
        return HealthCheckResponse(
            status="unhealthy",
            timestamp=datetime.now().isoformat(),
            version="1.0.0",
            services={"error": str(e)}
        )


@app.post("/api/conversation/analyze", response_model=ConversationAnalyzeResponse)
async def analyze_conversation(request: ConversationAnalyzeRequest):
    """
    Analyze conversational input and extract design requirements
    
    This endpoint processes natural language input from users and extracts:
    - Design intent and type
    - Style requirements  
    - Color preferences
    - Technical specifications
    - Brand context
    """
    try:
        result = await conversation_service.analyze_conversation(
            message=request.message,
            context=request.context,
            user_id=request.user_id,
            session_id=request.session_id
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Conversation analysis failed: {str(e)}"
        )


@app.post("/api/design/generate", response_model=DesignGenerateResponse)
async def generate_design(request: DesignGenerateRequest, background_tasks: BackgroundTasks):
    """
    Start an async design generation job
    
    Creates a background job for AI-powered design generation based on
    structured design brief from conversation analysis.
    """
    try:
        # Generate unique job ID
        job_id = str(uuid.uuid4())
        
        # Create job record
        job_data = {
            "job_id": job_id,
            "status": JobStatus.QUEUED,
            "request": request.dict(),
            "created_at": datetime.now().isoformat(),
            "progress": 0,
            "message": "Design generation queued",
            "estimated_time": 30,  # seconds
            "result": None,
            "error": None
        }
        
        # Store job
        jobs_storage[job_id] = job_data
        
        # Start background task
        background_tasks.add_task(process_design_generation, job_id, request)
        
        return DesignGenerateResponse(
            job_id=job_id,
            estimated_time=30,
            status="queued",
            message="Design generation started. Use /api/design/status/{job_id} to check progress."
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to start design generation: {str(e)}"
        )


@app.get("/api/design/status/{job_id}", response_model=DesignStatusResponse)
async def get_design_status(job_id: str):
    """
    Get the status of a design generation job
    
    Returns current progress, status, and estimated remaining time
    for a running design generation job.
    """
    if job_id not in jobs_storage:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = jobs_storage[job_id]
    
    return DesignStatusResponse(
        job_id=job_id,
        status=JobStatus(job["status"]),
        progress=job["progress"],
        message=job["message"],
        estimated_remaining=job.get("estimated_remaining"),
        error=job.get("error")
    )


@app.get("/api/design/result/{job_id}", response_model=DesignResultResponse)
async def get_design_result(job_id: str):
    """
    Get the result of a completed design generation job
    
    Returns the generated designs, metadata, and recommendations
    for a completed job. Only available when job status is 'completed'.
    """
    if job_id not in jobs_storage:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = jobs_storage[job_id]
    
    if job["status"] != JobStatus.COMPLETED:
        if job["status"] == JobStatus.FAILED:
            raise HTTPException(
                status_code=400, 
                detail=f"Job failed: {job.get('error', 'Unknown error')}"
            )
        else:
            raise HTTPException(
                status_code=400, 
                detail=f"Job not completed yet. Current status: {job['status']}"
            )
    
    return DesignResultResponse(**job["result"])


async def process_design_generation(job_id: str, request: DesignGenerateRequest):
    """
    Background task to process design generation
    
    This function runs the actual OCIL orchestration pipeline:
    1. Convert design brief to OCIL state
    2. Run prompt enhancement
    3. Generate images with optimal models  
    4. Assess quality
    5. Match products
    6. Store results
    """
    try:
        job = jobs_storage[job_id]
        
        # Update status to processing
        job["status"] = JobStatus.PROCESSING
        job["progress"] = 10
        job["message"] = "Starting AI orchestration..."
        
        # Simulate the actual OCIL workflow (TODO: Replace with real implementation)
        await simulate_ocil_workflow(job_id, request)
        
    except Exception as e:
        # Mark job as failed
        job = jobs_storage[job_id]
        job["status"] = JobStatus.FAILED
        job["error"] = str(e)
        job["message"] = f"Design generation failed: {str(e)}"
        job["progress"] = 0


async def simulate_ocil_workflow(job_id: str, request: DesignGenerateRequest):
    """
    Simulate the OCIL workflow for now
    TODO: Replace with actual OCIL orchestration
    """
    job = jobs_storage[job_id]
    
    # Step 1: Prompt Enhancement
    job["progress"] = 25
    job["message"] = "Enhancing prompt with GPT-4o-mini..."
    await asyncio.sleep(2)  # Simulate processing time
    
    # Step 2: Image Generation  
    job["progress"] = 50
    job["message"] = "Generating images with optimal AI model..."
    await asyncio.sleep(10)  # Simulate generation time
    
    # Step 3: Quality Assessment
    job["progress"] = 75
    job["message"] = "Assessing design quality..."
    await asyncio.sleep(2)
    
    # Step 4: Product Matching
    job["progress"] = 90
    job["message"] = "Finding optimal products..."
    await asyncio.sleep(1)
    
    # Complete job with mock results
    job["status"] = JobStatus.COMPLETED
    job["progress"] = 100
    job["message"] = "Design generation completed successfully!"
    job["result"] = {
        "job_id": job_id,
        "status": JobStatus.COMPLETED,
        "generated_designs": [
            {
                "image_url": "https://example.com/generated-design.png",
                "base64_data": None,
                "model_used": "dalle-3",
                "generation_time": 12.5,
                "quality_score": 8.7,
                "parameters": {"size": "1024x1024", "quality": "hd"},
                "metadata": {"cost": 0.04, "attempts": 1}
            }
        ],
        "conversation_context": request.design_brief,
        "total_processing_time": 15.5,
        "cost_breakdown": {"prompt_enhancement": 0.002, "image_generation": 0.04},
        "recommended_products": [
            {"id": "t-shirt-001", "name": "Premium T-Shirt", "confidence": 9.2},
            {"id": "mug-001", "name": "Ceramic Mug", "confidence": 7.8}
        ],
        "error": None
    }


@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc: HTTPException):
    """Custom HTTP exception handler"""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": "HTTP_ERROR",
            "message": exc.detail,
            "timestamp": datetime.now().isoformat(),
            "status_code": exc.status_code
        }
    )


@app.exception_handler(Exception)
async def general_exception_handler(request, exc: Exception):
    """General exception handler"""
    return JSONResponse(
        status_code=500,
        content={
            "error": "INTERNAL_ERROR", 
            "message": "An unexpected error occurred",
            "details": str(exc),
            "timestamp": datetime.now().isoformat()
        }
    )


if __name__ == "__main__":
    # Run the API server
    uvicorn.run(
        "api.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )