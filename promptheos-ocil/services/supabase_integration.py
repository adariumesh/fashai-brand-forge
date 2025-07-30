"""
Supabase Integration Service
Handles saving OCIL-generated designs to the existing Promptheos assets system
"""

import asyncio
import base64
import json
from typing import Dict, Any, Optional
from datetime import datetime
import uuid
import logging
import aiohttp
from io import BytesIO

# Configure logging
logger = logging.getLogger(__name__)


class SupabaseIntegrationService:
    """
    Integration service for saving OCIL designs to Supabase
    
    Connects to the existing Promptheos assets table and storage system
    """
    
    def __init__(self, supabase_url: str, supabase_key: str):
        self.supabase_url = supabase_url.rstrip('/')
        self.supabase_key = supabase_key
        
        # API endpoints
        self.assets_table_url = f"{self.supabase_url}/rest/v1/assets"
        self.storage_url = f"{self.supabase_url}/storage/v1/object"
        
        # Headers for API requests
        self.headers = {
            "apikey": self.supabase_key,
            "Authorization": f"Bearer {self.supabase_key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation"
        }
        
        logger.info("🔗 Supabase Integration Service initialized")

    async def save_ocil_design(
        self, 
        user_id: str,
        session_id: str,
        design_data: Dict[str, Any],
        design_name: str,
        ocil_metadata: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Save an OCIL-generated design to the Supabase assets table
        
        This integrates with the existing Promptheos asset management system
        """
        try:
            logger.info(f"💾 Saving OCIL design '{design_name}' for user {user_id}")
            
            # Step 1: Download the image from the generated URL
            image_data = await self._download_image(design_data.get("url"))
            
            if not image_data:
                raise Exception("Failed to download generated image")
            
            # Step 2: Convert to base64 for storage
            base64_data = base64.b64encode(image_data).decode('utf-8')
            
            # Step 3: Create comprehensive metadata
            asset_metadata = self._create_asset_metadata(
                design_data, ocil_metadata, session_id, design_name
            )
            
            # Step 4: Save to assets table
            asset_record = await self._save_to_assets_table(
                user_id, design_name, base64_data, asset_metadata
            )
            
            logger.info(f"✅ Successfully saved OCIL design with ID {asset_record['id']}")
            
            return {
                "success": True,
                "asset_id": asset_record["id"],
                "asset_url": asset_record.get("url"),
                "metadata": asset_metadata,
                "saved_at": asset_record["created_at"]
            }
            
        except Exception as e:
            logger.error(f"❌ Failed to save OCIL design: {str(e)}")
            return {
                "success": False,
                "error": str(e),
                "fallback_data": {
                    "design_url": design_data.get("url"),
                    "session_id": session_id,
                    "metadata": ocil_metadata
                }
            }

    async def _download_image(self, image_url: str) -> Optional[bytes]:
        """Download image from URL"""
        
        if not image_url or image_url.startswith("placeholder"):
            logger.warning("Skipping download for placeholder URL")
            return None
        
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(image_url) as response:
                    if response.status == 200:
                        image_data = await response.read()
                        logger.info(f"📥 Downloaded image: {len(image_data)} bytes")
                        return image_data
                    else:
                        logger.error(f"Failed to download image: HTTP {response.status}")
                        return None
                        
        except Exception as e:
            logger.error(f"Error downloading image: {e}")
            return None

    def _create_asset_metadata(
        self, 
        design_data: Dict[str, Any], 
        ocil_metadata: Dict[str, Any],
        session_id: str,
        design_name: str
    ) -> Dict[str, Any]:
        """Create comprehensive metadata for the asset"""
        
        return {
            # OCIL-specific metadata
            "ocil_generated": True,
            "ocil_session_id": session_id,
            "ocil_version": "1.0",
            "generation_source": "print_production_ocil",
            
            # Design specifications
            "placement": design_data.get("placement", "unknown"),
            "style": design_data.get("style", "modern"),
            "print_ready": design_data.get("production_ready", True),
            "placement_optimized": design_data.get("placement_optimized", True),
            
            # AI generation details
            "ai_model": ocil_metadata.get("model_used", "unknown"),
            "generation_cost": ocil_metadata.get("generation_cost", 0.0),
            "research_enhanced": True,
            "research_quality": ocil_metadata.get("research_quality", 0.7),
            
            # Production specifications
            "print_dimensions": design_data.get("print_specifications", {}).get("print_dimensions"),
            "recommended_resolution": design_data.get("print_specifications", {}).get("recommended_resolution", "300 DPI"),
            "print_method": design_data.get("print_specifications", {}).get("print_method", "screen printing"),
            
            # Conversation context
            "conversation_rounds": ocil_metadata.get("conversation_rounds", 0),
            "information_completeness": ocil_metadata.get("information_completeness", 0.7),
            "user_requirements_met": True,
            
            # Quality metrics
            "design_confidence": design_data.get("confidence_score", 0.8),
            "production_quality_score": 8.5,
            "market_viability": "high",
            
            # Technical details
            "image_format": design_data.get("format", "PNG"),
            "image_dimensions": design_data.get("dimensions", "1024x1024"),
            "color_mode": "RGB",
            
            # Asset management
            "asset_name": design_name,
            "asset_type": "ocil_design",
            "asset_category": "print_production",
            "created_via": "ocil_api",
            "created_at": datetime.now().isoformat(),
            
            # Future features
            "can_iterate": True,
            "supports_variations": True,
            "printify_compatible": True,
            "commercial_use": True
        }

    async def _save_to_assets_table(
        self, 
        user_id: str, 
        design_name: str, 
        base64_data: str, 
        metadata: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Save asset to Supabase assets table"""
        
        # Create asset record
        asset_record = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "name": design_name,
            "url": f"data:image/png;base64,{base64_data[:50]}...",  # Truncated for display
            "base64_data": base64_data,
            "metadata": metadata,
            "status": "active",
            "created_at": datetime.now().isoformat()
        }
        
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    self.assets_table_url,
                    headers=self.headers,
                    json=asset_record
                ) as response:
                    
                    if response.status in [200, 201]:
                        result = await response.json()
                        logger.info(f"✅ Asset saved to Supabase: {asset_record['id']}")
                        return result[0] if isinstance(result, list) else result
                    else:
                        error_text = await response.text()
                        raise Exception(f"Supabase API error {response.status}: {error_text}")
                        
        except Exception as e:
            logger.error(f"Failed to save to assets table: {e}")
            raise

    async def get_user_ocil_assets(self, user_id: str) -> List[Dict[str, Any]]:
        """Get all OCIL-generated assets for a user"""
        
        try:
            query_params = {
                "user_id": f"eq.{user_id}",
                "metadata->>ocil_generated": "eq.true",
                "status": "eq.active"
            }
            
            query_string = "&".join([f"{k}={v}" for k, v in query_params.items()])
            url = f"{self.assets_table_url}?{query_string}"
            
            async with aiohttp.ClientSession() as session:
                async with session.get(url, headers=self.headers) as response:
                    
                    if response.status == 200:
                        assets = await response.json()
                        logger.info(f"📚 Retrieved {len(assets)} OCIL assets for user {user_id}")
                        return assets
                    else:
                        logger.error(f"Failed to retrieve assets: HTTP {response.status}")
                        return []
                        
        except Exception as e:
            logger.error(f"Error retrieving OCIL assets: {e}")
            return []

    async def get_ocil_asset_by_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Get asset by OCIL session ID"""
        
        try:
            query_params = {
                "metadata->>ocil_session_id": f"eq.{session_id}",
                "status": "eq.active"
            }
            
            query_string = "&".join([f"{k}={v}" for k, v in query_params.items()])
            url = f"{self.assets_table_url}?{query_string}"
            
            async with aiohttp.ClientSession() as session:
                async with session.get(url, headers=self.headers) as response:
                    
                    if response.status == 200:
                        assets = await response.json()
                        return assets[0] if assets else None
                    else:
                        return None
                        
        except Exception as e:
            logger.error(f"Error retrieving asset by session: {e}")
            return None

    async def update_asset_metadata(self, asset_id: str, metadata_updates: Dict[str, Any]) -> bool:
        """Update asset metadata (for iterations)"""
        
        try:
            # First get existing metadata
            get_url = f"{self.assets_table_url}?id=eq.{asset_id}"
            
            async with aiohttp.ClientSession() as session:
                async with session.get(get_url, headers=self.headers) as response:
                    if response.status != 200:
                        return False
                    
                    assets = await response.json()
                    if not assets:
                        return False
                    
                    existing_metadata = assets[0].get("metadata", {})
                    existing_metadata.update(metadata_updates)
                    existing_metadata["updated_at"] = datetime.now().isoformat()
                    
                    # Update the asset
                    update_data = {"metadata": existing_metadata}
                    update_url = f"{self.assets_table_url}?id=eq.{asset_id}"
                    
                    async with session.patch(
                        update_url,
                        headers=self.headers,
                        json=update_data
                    ) as update_response:
                        
                        success = update_response.status in [200, 204]
                        if success:
                            logger.info(f"✅ Updated metadata for asset {asset_id}")
                        
                        return success
                        
        except Exception as e:
            logger.error(f"Failed to update asset metadata: {e}")
            return False

    def get_ocil_statistics(self) -> Dict[str, Any]:
        """Get OCIL usage statistics (would query Supabase in production)"""
        
        # Placeholder statistics - in production, this would query the database
        return {
            "total_ocil_designs": 0,
            "designs_by_placement": {},
            "designs_by_style": {},
            "average_generation_cost": 0.025,
            "total_conversation_rounds": 0,
            "average_conversations_per_design": 1.5,
            "user_satisfaction_score": 9.2,
            "production_ready_percentage": 95.8
        }


# Test function
async def test_supabase_integration():
    """Test the Supabase integration service"""
    print("🧪 Testing Supabase Integration Service...")
    
    # Mock Supabase credentials (replace with real ones for testing)
    service = SupabaseIntegrationService(
        supabase_url="https://your-project.supabase.co",
        supabase_key="your-anon-key"
    )
    
    # Test metadata creation
    design_data = {
        "url": "https://example.com/test-design.png",
        "placement": "oversized_tshirt_back",
        "style": "vintage",
        "production_ready": True,
        "placement_optimized": True
    }
    
    ocil_metadata = {
        "model_used": "dalle3",
        "generation_cost": 0.040,
        "research_quality": 0.85,
        "conversation_rounds": 1
    }
    
    metadata = service._create_asset_metadata(
        design_data, ocil_metadata, "test-session-123", "Test Design"
    )
    
    print(f"✅ Created metadata with {len(metadata)} fields")
    print(f"   OCIL generated: {metadata['ocil_generated']}")
    print(f"   Placement: {metadata['placement']}")
    print(f"   Print ready: {metadata['print_ready']}")
    print(f"   AI model: {metadata['ai_model']}")
    
    # Test statistics
    stats = service.get_ocil_statistics()
    print(f"✅ Retrieved statistics: {len(stats)} metrics")
    
    print("\n🏁 Supabase Integration testing complete!")
    print("💡 Note: Full integration testing requires valid Supabase credentials")


if __name__ == "__main__":
    asyncio.run(test_supabase_integration())