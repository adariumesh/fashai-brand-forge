"""
OCIL Configuration Settings
Manages all environment variables and system configuration
"""

from pydantic_settings import BaseSettings
from typing import Optional
import os


class OCILSettings(BaseSettings):
    """Configuration settings for OCIL system"""
    
    # AI Model API Keys
    openai_api_key: str
    huggingface_api_key: Optional[str] = None
    leonardo_api_key: Optional[str] = None
    playground_api_key: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    
    # Supabase Configuration
    supabase_url: str
    supabase_key: str
    
    # Printify Integration
    printify_api_token: str
    
    # Workflow Configuration
    max_generation_attempts: int = 3
    quality_threshold: float = 7.0
    timeout_seconds: int = 120
    
    # System Settings
    debug: bool = False
    log_level: str = "INFO"
    
    # Rate Limiting
    daily_generation_limit: int = 100
    concurrent_workflows: int = 3
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


# Global settings instance
settings = OCILSettings()


def get_settings() -> OCILSettings:
    """Get global settings instance"""
    return settings


def validate_api_keys():
    """Validate that required API keys are present"""
    required_keys = {
        "OpenAI": settings.openai_api_key,
        "Supabase": settings.supabase_key,
        "Printify": settings.printify_api_token,
    }
    
    missing_keys = [name for name, key in required_keys.items() if not key]
    
    if missing_keys:
        raise ValueError(f"Missing required API keys: {', '.join(missing_keys)}")
    
    print("✅ All required API keys validated")


if __name__ == "__main__":
    # Test configuration loading
    try:
        validate_api_keys()
        print(f"🔧 OCIL Configuration loaded successfully")
        print(f"   Debug Mode: {settings.debug}")
        print(f"   Log Level: {settings.log_level}")
        print(f"   Quality Threshold: {settings.quality_threshold}")
        print(f"   Max Attempts: {settings.max_generation_attempts}")
    except Exception as e:
        print(f"❌ Configuration error: {e}")
        print("💡 Make sure to copy .env.example to .env and fill in your API keys")