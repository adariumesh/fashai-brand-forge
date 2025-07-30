"""
Base Agent Class
Abstract base class for all OCIL agents
"""

from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
import time
import logging
from config.models import OCILState, AgentResult, AgentType


class BaseAgent(ABC):
    """Abstract base class for all OCIL agents"""
    
    def __init__(self, agent_type: AgentType, name: str):
        self.agent_type = agent_type
        self.name = name
        self.logger = logging.getLogger(f"ocil.agents.{name}")
        
    @abstractmethod
    async def process(self, state: OCILState) -> AgentResult:
        """Process the current state and return results"""
        pass
    
    @abstractmethod
    def validate_input(self, state: OCILState) -> bool:
        """Validate that the input state is suitable for this agent"""
        pass
    
    def create_result(
        self, 
        success: bool, 
        processing_time: float,
        output: Optional[Dict[str, Any]] = None,
        metadata: Optional[Dict[str, Any]] = None,
        error: Optional[str] = None,
        warnings: Optional[list] = None
    ) -> AgentResult:
        """Create a standardized agent result"""
        
        return AgentResult(
            agent_type=self.agent_type,
            success=success,
            processing_time=processing_time,
            output=output or {},
            metadata=metadata or {},
            error=error,
            warnings=warnings or []
        )
    
    async def execute(self, state: OCILState) -> AgentResult:
        """Execute the agent with timing and error handling"""
        start_time = time.time()
        
        try:
            self.logger.info(f"🤖 Starting {self.name} agent")
            
            # Validate input
            if not self.validate_input(state):
                return self.create_result(
                    success=False,
                    processing_time=time.time() - start_time,
                    error=f"Invalid input state for {self.name} agent"
                )
            
            # Process the state
            result = await self.process(state)
            
            # Update processing time
            result.processing_time = time.time() - start_time
            
            if result.success:
                self.logger.info(f"✅ {self.name} agent completed successfully in {result.processing_time:.2f}s")
            else:
                self.logger.error(f"❌ {self.name} agent failed: {result.error}")
            
            return result
            
        except Exception as e:
            processing_time = time.time() - start_time
            error_msg = f"Unexpected error in {self.name} agent: {str(e)}"
            
            self.logger.exception(error_msg)
            
            return self.create_result(
                success=False,
                processing_time=processing_time,
                error=error_msg
            )
    
    def log_state_info(self, state: OCILState, message: str = ""):
        """Log current state information for debugging"""
        self.logger.debug(f"{message}")
        self.logger.debug(f"  Workflow ID: {state.workflow_id}")
        self.logger.debug(f"  User Prompt: {state.user_prompt[:100]}...")
        self.logger.debug(f"  Enhanced Prompt: {state.enhanced_prompt[:100] if state.enhanced_prompt else 'None'}...")
        self.logger.debug(f"  Generated Images: {len(state.generated_images)}")
        self.logger.debug(f"  Quality Scores: {state.quality_scores}")
        self.logger.debug(f"  Errors: {len(state.errors)}")


# Utility decorators for agents
def require_prompt(func):
    """Decorator to ensure user_prompt exists"""
    def wrapper(self, state: OCILState, *args, **kwargs):
        if not state.user_prompt:
            raise ValueError("user_prompt is required")
        return func(self, state, *args, **kwargs)
    return wrapper


def require_enhanced_prompt(func):
    """Decorator to ensure enhanced_prompt exists"""
    def wrapper(self, state: OCILState, *args, **kwargs):
        if not state.enhanced_prompt:
            raise ValueError("enhanced_prompt is required (run prompt enhancer first)")
        return func(self, state, *args, **kwargs)
    return wrapper


def require_generated_images(func):
    """Decorator to ensure generated images exist"""
    def wrapper(self, state: OCILState, *args, **kwargs):
        if not state.generated_images:
            raise ValueError("generated_images is required (run image generator first)")
        return func(self, state, *args, **kwargs)
    return wrapper


if __name__ == "__main__":
    # Test base agent functionality
    from config.models import create_workflow_state
    
    class TestAgent(BaseAgent):
        def __init__(self):
            super().__init__(AgentType.PROMPT_ENHANCER, "test_agent")
        
        async def process(self, state: OCILState) -> AgentResult:
            return self.create_result(
                success=True,
                processing_time=0.5,
                output={"test": "data"}
            )
        
        def validate_input(self, state: OCILState) -> bool:
            return bool(state.user_prompt)
    
    # Test the base agent
    import asyncio
    
    async def test():
        agent = TestAgent()
        state = create_workflow_state("test prompt")
        result = await agent.execute(state)
        print(f"✅ Agent test: {result.success}")
        print(f"   Processing time: {result.processing_time:.3f}s")
        print(f"   Output: {result.output}")
    
    asyncio.run(test())