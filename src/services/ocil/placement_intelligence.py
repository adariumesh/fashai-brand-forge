"""
Print Placement Intelligence Agent
Integrated into main Promptheos application
"""

import asyncio
import sys
from pathlib import Path
from typing import Dict, Any, List, Optional
import json
from datetime import datetime
from openai import AsyncOpenAI
import os

class PrintPlacementIntelligenceAgent:
    """Specialized agent with deep knowledge of print placement optimization"""
    
    def __init__(self):
        self.openai_api_key = os.getenv('OPENAI_API_KEY')
        if self.openai_api_key:
            self.openai_client = AsyncOpenAI(api_key=self.openai_api_key)
        else:
            self.openai_client = None
            print("⚠️ OpenAI API key not found - some features may be limited")
        
        # Comprehensive placement specifications
        self.placement_specs = {
            "oversized_tshirt_back": {
                "dimensions": "12x16 inches",
                "safe_area": "10x14 inches",
                "design_types": ["large graphics", "band poster style", "statement pieces", "full-back art"],
                "avoid": ["small text", "fine details", "multiple small elements"],
                "popular_themes": ["vintage", "streetwear", "artistic", "typography-heavy", "abstract"],
                "print_method": "screen printing",
                "optimal_resolution": "300 DPI",
                "color_recommendations": "High contrast, bold colors",
                "design_guidelines": "Center-focused, bold impact, readable from distance"
            },
            "tshirt_back": {
                "dimensions": "10x12 inches", 
                "safe_area": "8x10 inches",
                "design_types": ["medium graphics", "brand messaging", "artistic designs"],
                "avoid": ["overcrowded designs", "text smaller than 12pt"],
                "popular_themes": ["brand identity", "motivational", "lifestyle", "minimalist"],
                "print_method": "screen printing or DTG",
                "optimal_resolution": "300 DPI",
                "color_recommendations": "2-4 colors max for screen printing",
                "design_guidelines": "Balanced composition, clear hierarchy"
            },
            "front_chest": {
                "dimensions": "4x6 inches",
                "safe_area": "3x5 inches", 
                "design_types": ["logos", "small graphics", "pocket designs", "brand marks"],
                "avoid": ["busy designs", "large text blocks", "complex illustrations"],
                "popular_themes": ["minimal", "logo-centric", "brand focused", "clean"],
                "print_method": "screen printing or embroidery",
                "optimal_resolution": "300 DPI",
                "color_recommendations": "1-2 colors, high contrast",
                "design_guidelines": "Simple, recognizable, works at small size"
            },
            "sleeve": {
                "dimensions": "3x10 inches",
                "safe_area": "2.5x8 inches",
                "design_types": ["vertical graphics", "text strips", "brand elements", "small logos"],
                "avoid": ["horizontal layouts", "complex details", "wide designs"],
                "popular_themes": ["brand text", "vertical logos", "minimalist"],
                "print_method": "screen printing",
                "optimal_resolution": "300 DPI", 
                "color_recommendations": "1-2 colors, bold contrast",
                "design_guidelines": "Vertical orientation, simple elements"
            },
            "hoodie_back": {
                "dimensions": "14x18 inches",
                "safe_area": "12x16 inches",
                "design_types": ["extra large graphics", "detailed artwork", "statement pieces"],
                "avoid": ["small elements", "low contrast", "fine lines"],
                "popular_themes": ["streetwear", "oversized graphics", "bold statements"],
                "print_method": "screen printing or DTG",
                "optimal_resolution": "300 DPI",
                "color_recommendations": "Bold, high-impact colors",
                "design_guidelines": "Maximum impact, bold and clear"
            }
        }
        
        # Style-specific recommendations
        self.style_guidelines = {
            "vintage": {
                "design_elements": ["distressed textures", "retro typography", "muted colors", "weathered effects"],
                "color_palettes": ["sepia tones", "muted pastels", "earth tones"],
                "typography": ["serif fonts", "hand-lettered style", "vintage script"],
                "avoid": ["neon colors", "modern sans-serif", "digital effects"]
            },
            "minimalist": {
                "design_elements": ["clean lines", "negative space", "simple shapes", "geometric forms"],
                "color_palettes": ["monochrome", "limited palette", "black and white"],
                "typography": ["clean sans-serif", "simple fonts", "minimal text"],
                "avoid": ["complex illustrations", "multiple colors", "decorative elements"]
            },
            "streetwear": {
                "design_elements": ["bold graphics", "urban themes", "graffiti style", "pop culture references"],
                "color_palettes": ["high contrast", "neon accents", "bold primaries"],
                "typography": ["bold sans-serif", "graffiti fonts", "impact text"],
                "avoid": ["delicate elements", "pastel colors", "formal typography"]
            },
            "band_poster": {
                "design_elements": ["concert imagery", "music themes", "vintage posters", "tour aesthetics"],
                "color_palettes": ["rock poster colors", "high contrast", "retro combinations"],
                "typography": ["rock fonts", "distressed text", "bold headlines"],
                "avoid": ["corporate looks", "minimal design", "subtle elements"]
            }
        }

    async def analyze_placement_requirements(self, user_prompt: str, placement: str, style: str = "") -> Dict[str, Any]:
        """Analyze placement requirements and provide intelligent guidance"""
        try:
            # Get placement specifications
            placement_spec = self.placement_specs.get(placement, self.placement_specs["tshirt_back"])
            
            # Analyze design requirements
            design_analysis = await self._analyze_design_requirements(user_prompt, placement)
            
            # Get style-specific guidelines
            style_guidance = self._get_style_guidance(style, design_analysis)
            
            # Create placement-optimized recommendations
            optimization_recommendations = self._create_optimization_recommendations(
                placement_spec, design_analysis, style_guidance
            )
            
            # Generate production specifications
            production_specs = self._generate_production_specs(placement_spec, design_analysis)
            
            return {
                "success": True,
                "placement": placement,
                "specifications": placement_spec,
                "design_analysis": design_analysis,
                "style_guidance": style_guidance,
                "optimization_recommendations": optimization_recommendations,
                "production_specs": production_specs,
                "optimal_dimensions": placement_spec["dimensions"]
            }
            
        except Exception as e:
            print(f"❌ Placement analysis failed: {str(e)}")
            return {
                "success": False,
                "error": str(e),
                "fallback_specs": self._get_fallback_specs(placement)
            }

    async def _analyze_design_requirements(self, user_prompt: str, placement: str) -> Dict[str, Any]:
        """Analyze what the user wants and how it fits the placement"""
        
        if not self.openai_client:
            # Fallback analysis without OpenAI
            return self._basic_prompt_analysis(user_prompt)
        
        analysis_prompt = f"""Analyze this design request for {placement} printing:

User Request: "{user_prompt}"
Placement: {placement}

Determine:
1. Design complexity (simple/medium/complex)
2. Text content (heavy/medium/light/none)
3. Primary style (vintage/modern/minimalist/streetwear/artistic)
4. Subject matter (logo/illustration/typography/mixed)
5. Target audience (corporate/casual/streetwear/artistic)
6. Color preference (monochrome/limited/full-color)

Consider print production requirements for {placement}.

Respond with JSON:
{{
    "complexity": "simple|medium|complex",
    "text_content": "heavy|medium|light|none",
    "primary_style": "vintage|modern|minimalist|streetwear|artistic|band_poster",
    "subject_matter": "logo|illustration|typography|mixed",
    "target_audience": "corporate|casual|streetwear|artistic|fitness",
    "color_preference": "monochrome|limited|full-color",
    "design_elements": ["element1", "element2"],
    "print_suitability_score": 8.5,
    "placement_optimization_notes": "specific guidance for this placement"
}}"""

        try:
            response = await self.openai_client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": analysis_prompt}],
                temperature=0.3,
                max_tokens=400
            )
            
            return json.loads(response.choices[0].message.content)
            
        except Exception as e:
            print(f"Design analysis failed: {e}")
            return self._basic_prompt_analysis(user_prompt)

    def _basic_prompt_analysis(self, user_prompt: str) -> Dict[str, Any]:
        """Basic prompt analysis without OpenAI"""
        prompt_lower = user_prompt.lower()
        
        # Simple keyword-based analysis
        complexity = "medium"
        if any(word in prompt_lower for word in ["simple", "minimal", "clean"]):
            complexity = "simple"
        elif any(word in prompt_lower for word in ["detailed", "complex", "intricate"]):
            complexity = "complex"
            
        style = "modern"
        if any(word in prompt_lower for word in ["vintage", "retro", "classic"]):
            style = "vintage"
        elif any(word in prompt_lower for word in ["minimal", "clean", "simple"]):
            style = "minimalist"
        elif any(word in prompt_lower for word in ["street", "urban", "graffiti"]):
            style = "streetwear"
        
        return {
            "complexity": complexity,
            "text_content": "medium",
            "primary_style": style,
            "subject_matter": "mixed",
            "target_audience": "casual",
            "color_preference": "limited",
            "design_elements": ["graphic", "text"],
            "print_suitability_score": 7.0,
            "placement_optimization_notes": "Standard placement requirements"
        }

    def _get_style_guidance(self, extracted_style: str, design_analysis: Dict[str, Any]) -> Dict[str, Any]:
        """Get style-specific guidance for the design"""
        
        # Determine primary style
        primary_style = extracted_style or design_analysis.get("primary_style", "modern")
        
        # Get style guidelines
        style_guide = self.style_guidelines.get(primary_style, {
            "design_elements": ["clean design", "balanced composition"],
            "color_palettes": ["balanced colors"],
            "typography": ["readable fonts"],
            "avoid": ["cluttered designs"]
        })
        
        return {
            "primary_style": primary_style,
            "guidelines": style_guide,
            "style_confidence": 0.8 if extracted_style else 0.6
        }

    def _create_optimization_recommendations(
        self, 
        placement_spec: Dict[str, Any], 
        design_analysis: Dict[str, Any],
        style_guidance: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Create specific optimization recommendations for this placement and design"""
        
        recommendations = {
            "layout_optimization": [],
            "design_elements": [],
            "typography_guidance": [],
            "color_strategy": [],
            "production_tips": []
        }
        
        # Layout optimization based on placement
        dimensions = placement_spec.get("dimensions", "")
        if "back" in dimensions:
            recommendations["layout_optimization"].extend([
                "Center the main design element for maximum impact",
                "Use the full print area for bold graphics",
                "Ensure design works when viewed from a distance"
            ])
        elif "front" in dimensions or "chest" in dimensions:
            recommendations["layout_optimization"].extend([
                "Keep design compact and recognizable",
                "Position slightly left of center for natural viewing",
                "Ensure readability at chest level"
            ])
        
        # Add more recommendations based on analysis
        complexity = design_analysis.get("complexity", "medium")
        if complexity == "simple":
            recommendations["design_elements"].extend([
                "Focus on single strong element",
                "Use negative space effectively",
                "Ensure high contrast"
            ])
        elif complexity == "complex":
            recommendations["design_elements"].extend([
                "Organize elements with clear hierarchy",
                "Group related elements together",
                "Avoid overcrowding the design area"
            ])
        
        return recommendations

    def _generate_production_specs(self, placement_spec: Dict[str, Any], design_analysis: Dict[str, Any]) -> Dict[str, Any]:
        """Generate specific production specifications"""
        
        return {
            "print_dimensions": placement_spec["dimensions"],
            "safe_area": placement_spec["safe_area"],
            "recommended_resolution": placement_spec["optimal_resolution"],
            "color_mode": "RGB for design, CMYK for print",
            "file_format": "PNG with transparency or PDF vector",
            "print_method": placement_spec["print_method"],
            "color_count": self._recommend_color_count(design_analysis),
            "production_notes": [
                "Include 0.125\" bleed for edge prints",
                "Avoid fine details smaller than 1pt",
                "Use vector graphics when possible"
            ]
        }

    def _recommend_color_count(self, design_analysis: Dict[str, Any]) -> str:
        """Recommend optimal color count for production"""
        
        color_pref = design_analysis.get("color_preference", "limited")
        complexity = design_analysis.get("complexity", "medium")
        
        if color_pref == "monochrome":
            return "1-2 colors (cost-effective)"
        elif color_pref == "limited" or complexity == "simple":
            return "2-4 colors (balanced cost/impact)"
        else:
            return "Full color (DTG or digital printing)"

    def _get_fallback_specs(self, placement: str) -> Dict[str, Any]:
        """Get fallback specifications when analysis fails"""
        
        return {
            "placement": placement,
            "dimensions": "8x10 inches",
            "design_type": "medium graphic",
            "recommendations": ["Keep design simple and bold", "Use high contrast", "Center main elements"],
            "production_method": "screen printing",
            "confidence": 0.5
        }