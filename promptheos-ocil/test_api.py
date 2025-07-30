"""
Test script for OCIL API endpoints
"""

import asyncio
import httpx
import json
import time

API_BASE = "http://localhost:8000"

async def test_ocil_api():
    """Test the complete OCIL API workflow"""
    print("🧪 Testing OCIL API Service...")
    
    async with httpx.AsyncClient() as client:
        
        # Test 1: Health Check
        print("\n1. Testing health check...")
        response = await client.get(f"{API_BASE}/health")
        print(f"✅ Health: {response.status_code} - {response.json()['status']}")
        
        # Test 2: Conversation Analysis
        print("\n2. Testing conversation analysis...")
        conversation_request = {
            "message": "I need a modern logo for my coffee shop called Brew & Bean",
            "context": {},
            "user_id": "test-user-123",
            "session_id": "test-session-456"
        }
        
        response = await client.post(
            f"{API_BASE}/api/conversation/analyze",
            json=conversation_request
        )
        
        if response.status_code == 200:
            analysis = response.json()
            print(f"✅ Analysis successful:")
            print(f"   Design type: {analysis['design_type']}")
            print(f"   Style: {analysis['style_requirements']}")
            print(f"   Confidence: {analysis['confidence_score']}")
            
            # Test 3: Follow-up conversation
            print("\n3. Testing follow-up conversation...")
            followup_request = {
                "message": "Make it more minimalist with earth tones",
                "context": analysis["updated_context"],
                "user_id": "test-user-123", 
                "session_id": "test-session-456"
            }
            
            response = await client.post(
                f"{API_BASE}/api/conversation/analyze",
                json=followup_request
            )
            
            if response.status_code == 200:
                analysis2 = response.json()
                print(f"✅ Follow-up successful:")
                print(f"   Updated style: {analysis2['style_requirements']}")
                print(f"   Colors: {analysis2['color_preferences']}")
                print(f"   Confidence: {analysis2['confidence_score']}")
                
                # Test 4: Design Generation
                print("\n4. Testing design generation...")
                design_request = {
                    "design_brief": analysis2["design_intent"],
                    "user_preferences": {
                        "style": analysis2["style_requirements"],
                        "colors": analysis2["color_preferences"],
                        "design_type": analysis2["design_type"]
                    },
                    "priority": "normal",
                    "user_id": "test-user-123",
                    "session_id": "test-session-456"
                }
                
                response = await client.post(
                    f"{API_BASE}/api/design/generate",
                    json=design_request
                )
                
                if response.status_code == 200:
                    job_info = response.json()
                    job_id = job_info["job_id"]
                    print(f"✅ Design job started: {job_id}")
                    print(f"   Estimated time: {job_info['estimated_time']}s")
                    
                    # Test 5: Job Status Monitoring
                    print("\n5. Monitoring job progress...")
                    for i in range(10):  # Check for up to 100 seconds
                        await asyncio.sleep(2)
                        
                        status_response = await client.get(f"{API_BASE}/api/design/status/{job_id}")
                        if status_response.status_code == 200:
                            status = status_response.json()
                            print(f"   Progress: {status['progress']}% - {status['message']}")
                            
                            if status["status"] == "completed":
                                print("✅ Job completed!")
                                
                                # Test 6: Get Results
                                print("\n6. Getting design results...")
                                result_response = await client.get(f"{API_BASE}/api/design/result/{job_id}")
                                
                                if result_response.status_code == 200:
                                    result = result_response.json()
                                    print(f"✅ Results retrieved:")
                                    print(f"   Designs: {len(result['generated_designs'])}")
                                    print(f"   Processing time: {result['total_processing_time']}s")
                                    print(f"   Cost: ${sum(result['cost_breakdown'].values()):.3f}")
                                    print(f"   Products: {len(result['recommended_products'])}")
                                else:
                                    print(f"❌ Failed to get results: {result_response.status_code}")
                                break
                            elif status["status"] == "failed":
                                print(f"❌ Job failed: {status.get('error', 'Unknown error')}")
                                break
                        else:
                            print(f"❌ Failed to get status: {status_response.status_code}")
                            break
                    else:
                        print("⏰ Job still running after monitoring period")
                        
                else:
                    print(f"❌ Design generation failed: {response.status_code}")
                    print(response.text)
            else:
                print(f"❌ Follow-up analysis failed: {response.status_code}")
        else:
            print(f"❌ Conversation analysis failed: {response.status_code}")
            print(response.text)
    
    print("\n🏁 API testing complete!")

if __name__ == "__main__":
    asyncio.run(test_ocil_api())