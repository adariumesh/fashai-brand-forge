"""
Session Memory Service
Handles persistent session storage for iterative design refinement
"""

import json
import asyncio
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta
import uuid
import logging

# Configure logging
logger = logging.getLogger(__name__)


class SessionMemoryService:
    """
    Session memory service for storing conversation state and design context
    
    In production, this would integrate with Redis or a database.
    For development, using in-memory storage with optional file persistence.
    """
    
    def __init__(self, persist_to_file: bool = True, session_timeout: int = 3600):
        self.sessions = {}
        self.persist_to_file = persist_to_file
        self.session_timeout = session_timeout  # seconds
        self.file_path = "session_storage.json"
        
        # Load existing sessions if available
        if self.persist_to_file:
            self._load_sessions()
        
        logger.info(f"🧠 Session Memory Service initialized (timeout: {session_timeout}s)")

    async def create_session(self, user_id: str, initial_data: Dict[str, Any]) -> str:
        """Create a new session with initial data"""
        
        session_id = str(uuid.uuid4())
        
        session_data = {
            "session_id": session_id,
            "user_id": user_id,
            "created_at": datetime.now().isoformat(),
            "last_accessed": datetime.now().isoformat(),
            "status": "active",
            "conversation_context": {
                "conversation_history": [],
                "design_requirements": {},
                "user_preferences": {},
                "iteration_history": []
            },
            "design_state": {
                "current_design": None,
                "previous_designs": [],
                "generation_metadata": {}
            },
            "ocil_state": initial_data
        }
        
        self.sessions[session_id] = session_data
        
        if self.persist_to_file:
            await self._save_sessions()
        
        logger.info(f"📝 Created session {session_id} for user {user_id}")
        return session_id

    async def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Get session data by ID"""
        
        if session_id not in self.sessions:
            logger.warning(f"❌ Session {session_id} not found")
            return None
        
        session = self.sessions[session_id]
        
        # Check if session has expired
        last_accessed = datetime.fromisoformat(session["last_accessed"])
        if datetime.now() - last_accessed > timedelta(seconds=self.session_timeout):
            logger.warning(f"⏰ Session {session_id} expired")
            await self.delete_session(session_id)
            return None
        
        # Update last accessed time
        session["last_accessed"] = datetime.now().isoformat()
        
        if self.persist_to_file:
            await self._save_sessions()
        
        return session

    async def update_session(self, session_id: str, updates: Dict[str, Any]) -> bool:
        """Update session data"""
        
        session = await self.get_session(session_id)
        if not session:
            return False
        
        # Deep merge updates
        self._deep_merge(session, updates)
        session["last_accessed"] = datetime.now().isoformat()
        
        if self.persist_to_file:
            await self._save_sessions()
        
        logger.debug(f"📝 Updated session {session_id}")
        return True

    async def add_conversation_message(self, session_id: str, role: str, content: str) -> bool:
        """Add a message to the conversation history"""
        
        session = await self.get_session(session_id)
        if not session:
            return False
        
        message = {
            "role": role,
            "content": content,
            "timestamp": datetime.now().isoformat()
        }
        
        session["conversation_context"]["conversation_history"].append(message)
        
        if self.persist_to_file:
            await self._save_sessions()
        
        return True

    async def update_design_state(self, session_id: str, design_data: Dict[str, Any]) -> bool:
        """Update the design state with new generation"""
        
        session = await self.get_session(session_id)
        if not session:
            return False
        
        # Archive current design to previous designs
        if session["design_state"]["current_design"]:
            session["design_state"]["previous_designs"].append({
                "design": session["design_state"]["current_design"],
                "archived_at": datetime.now().isoformat()
            })
        
        # Set new current design
        session["design_state"]["current_design"] = design_data
        session["design_state"]["generation_metadata"] = design_data.get("metadata", {})
        
        if self.persist_to_file:
            await self._save_sessions()
        
        logger.info(f"🎨 Updated design state for session {session_id}")
        return True

    async def add_iteration(self, session_id: str, iteration_request: str, result: Dict[str, Any]) -> bool:
        """Add an iteration to the session history"""
        
        session = await self.get_session(session_id)
        if not session:
            return False
        
        iteration = {
            "request": iteration_request,
            "result": result,
            "timestamp": datetime.now().isoformat(),
            "iteration_number": len(session["conversation_context"]["iteration_history"]) + 1
        }
        
        session["conversation_context"]["iteration_history"].append(iteration)
        
        if self.persist_to_file:
            await self._save_sessions()
        
        logger.info(f"🔄 Added iteration {iteration['iteration_number']} to session {session_id}")
        return True

    async def get_conversation_context(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Get conversation context for intelligent follow-up"""
        
        session = await self.get_session(session_id)
        if not session:
            return None
        
        return {
            "conversation_history": session["conversation_context"]["conversation_history"],
            "design_requirements": session["conversation_context"]["design_requirements"],
            "user_preferences": session["conversation_context"]["user_preferences"],
            "iteration_count": len(session["conversation_context"]["iteration_history"]),
            "has_current_design": session["design_state"]["current_design"] is not None
        }

    async def get_design_history(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Get design generation history"""
        
        session = await self.get_session(session_id)
        if not session:
            return None
        
        return {
            "current_design": session["design_state"]["current_design"],
            "previous_designs": session["design_state"]["previous_designs"],
            "iteration_history": session["conversation_context"]["iteration_history"],
            "total_iterations": len(session["conversation_context"]["iteration_history"])
        }

    async def delete_session(self, session_id: str) -> bool:
        """Delete a session"""
        
        if session_id in self.sessions:
            del self.sessions[session_id]
            
            if self.persist_to_file:
                await self._save_sessions()
            
            logger.info(f"🗑️ Deleted session {session_id}")
            return True
        
        return False

    async def cleanup_expired_sessions(self) -> int:
        """Clean up expired sessions"""
        
        expired_sessions = []
        current_time = datetime.now()
        
        for session_id, session in self.sessions.items():
            last_accessed = datetime.fromisoformat(session["last_accessed"])
            if current_time - last_accessed > timedelta(seconds=self.session_timeout):
                expired_sessions.append(session_id)
        
        for session_id in expired_sessions:
            await self.delete_session(session_id)
        
        if expired_sessions:
            logger.info(f"🧹 Cleaned up {len(expired_sessions)} expired sessions")
        
        return len(expired_sessions)

    async def get_user_sessions(self, user_id: str) -> List[Dict[str, Any]]:
        """Get all active sessions for a user"""
        
        user_sessions = []
        
        for session_id, session in self.sessions.items():
            if session["user_id"] == user_id:
                # Check if not expired
                last_accessed = datetime.fromisoformat(session["last_accessed"])
                if datetime.now() - last_accessed <= timedelta(seconds=self.session_timeout):
                    user_sessions.append({
                        "session_id": session_id,
                        "created_at": session["created_at"],
                        "last_accessed": session["last_accessed"],
                        "status": session["status"],
                        "has_design": session["design_state"]["current_design"] is not None,
                        "conversation_rounds": len(session["conversation_context"]["conversation_history"]) // 2,
                        "iteration_count": len(session["conversation_context"]["iteration_history"])
                    })
        
        return user_sessions

    def _deep_merge(self, base_dict: Dict, update_dict: Dict):
        """Deep merge two dictionaries"""
        
        for key, value in update_dict.items():
            if key in base_dict and isinstance(base_dict[key], dict) and isinstance(value, dict):
                self._deep_merge(base_dict[key], value)
            else:
                base_dict[key] = value

    def _load_sessions(self):
        """Load sessions from file"""
        
        try:
            with open(self.file_path, 'r') as f:
                self.sessions = json.load(f)
            logger.info(f"📂 Loaded {len(self.sessions)} sessions from file")
        except FileNotFoundError:
            logger.info("📂 No existing session file found - starting fresh")
        except Exception as e:
            logger.error(f"❌ Failed to load sessions: {e}")

    async def _save_sessions(self):
        """Save sessions to file"""
        
        try:
            with open(self.file_path, 'w') as f:
                json.dump(self.sessions, f, indent=2, default=str)
            logger.debug(f"💾 Saved {len(self.sessions)} sessions to file")
        except Exception as e:
            logger.error(f"❌ Failed to save sessions: {e}")

    def get_stats(self) -> Dict[str, Any]:
        """Get session memory statistics"""
        
        active_sessions = len(self.sessions)
        total_conversations = sum(
            len(session["conversation_context"]["conversation_history"]) 
            for session in self.sessions.values()
        )
        total_designs = sum(
            1 for session in self.sessions.values() 
            if session["design_state"]["current_design"] is not None
        )
        total_iterations = sum(
            len(session["conversation_context"]["iteration_history"])
            for session in self.sessions.values()
        )
        
        return {
            "active_sessions": active_sessions,
            "total_conversations": total_conversations,
            "total_designs": total_designs,
            "total_iterations": total_iterations,
            "average_conversations_per_session": total_conversations / max(active_sessions, 1),
            "average_iterations_per_session": total_iterations / max(active_sessions, 1)
        }


# Test function
async def test_session_memory():
    """Test the session memory service"""
    print("🧪 Testing Session Memory Service...")
    
    # Initialize service
    memory = SessionMemoryService(persist_to_file=False)  # Don't persist during testing
    
    # Test 1: Create session
    session_id = await memory.create_session(
        user_id="test-user",
        initial_data={"user_prompt": "Test design request"}
    )
    print(f"✅ Created session: {session_id}")
    
    # Test 2: Add conversation messages
    await memory.add_conversation_message(session_id, "user", "I want a vintage design")
    await memory.add_conversation_message(session_id, "assistant", "What placement would you like?")
    await memory.add_conversation_message(session_id, "user", "Back of t-shirt")
    print("✅ Added conversation messages")
    
    # Test 3: Update design state
    design_data = {
        "url": "https://example.com/design.png",
        "placement": "tshirt_back",
        "style": "vintage",
        "metadata": {"model": "dalle3", "cost": 0.040}
    }
    await memory.update_design_state(session_id, design_data)
    print("✅ Updated design state")
    
    # Test 4: Add iteration
    await memory.add_iteration(
        session_id, 
        "Make it more colorful", 
        {"url": "https://example.com/design-v2.png", "changes": "increased_saturation"}
    )
    print("✅ Added design iteration")
    
    # Test 5: Get conversation context
    context = await memory.get_conversation_context(session_id)
    print(f"✅ Got conversation context: {context['iteration_count']} iterations")
    
    # Test 6: Get design history
    history = await memory.get_design_history(session_id)
    print(f"✅ Got design history: {history['total_iterations']} total iterations")
    
    # Test 7: Get stats
    stats = memory.get_stats()
    print(f"✅ Memory stats: {stats['active_sessions']} sessions, {stats['total_designs']} designs")
    
    print("\n🏁 Session Memory Service testing complete!")


if __name__ == "__main__":
    asyncio.run(test_session_memory())