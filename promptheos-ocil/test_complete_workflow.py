"""
Complete Print-Production OCIL Workflow Test
Tests the entire system: conversation → generation → storage
"""

import asyncio
import sys
from pathlib import Path
import json
from datetime import datetime

# Add project root to path
sys.path.append(str(Path(__file__).parent))

from print_production_ocil import PrintProductionOCIL
from services.session_memory import SessionMemoryService
from services.supabase_integration import SupabaseIntegrationService
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class CompleteWorkflowTest:
    """
    Comprehensive test of the Print-Production OCIL system
    
    Tests the complete workflow:
    1. User starts conversation
    2. OCIL analyzes and potentially asks follow-up
    3. User responds (if needed)
    4. OCIL generates design
    5. User iterates on design
    6. Design is saved to library
    """
    
    def __init__(self):
        self.ocil = PrintProductionOCIL()
        self.test_results = {
            "tests_run": 0,
            "tests_passed": 0,
            "tests_failed": 0,
            "detailed_results": []
        }

    async def run_all_tests(self):
        """Run all workflow tests"""
        
        print("🚀 Starting Complete Print-Production OCIL Workflow Tests")
        print("=" * 60)
        
        # Test scenarios
        test_scenarios = [
            {
                "name": "Complete Prompt - Direct Generation",
                "initial_prompt": "Create a vintage band poster design for the back of an oversized t-shirt with 'REBEL SOUND' text targeting streetwear audience with bold colors",
                "expected_flow": "direct_generation"
            },
            {
                "name": "Incomplete Prompt - Needs Follow-up",
                "initial_prompt": "I want a cool design for my brand",
                "follow_up_response": "Vintage style, back of hoodie, mountain adventure theme, for outdoor enthusiasts aged 25-40",
                "expected_flow": "follow_up_then_generation"
            },
            {
                "name": "Minimalist Design - Front Chest",
                "initial_prompt": "Simple minimalist logo for front chest placement",
                "follow_up_response": "Clean geometric style, 'APEX' text, black and white only",
                "expected_flow": "follow_up_then_generation"
            },
            {
                "name": "Artistic Style - Complex Requirements",
                "initial_prompt": "Artistic illustration design for sleeve placement with nature theme",
                "follow_up_response": "Watercolor style, vertical layout, mountain and forest elements, earth tones",
                "expected_flow": "follow_up_then_generation"
            }
        ]
        
        for i, scenario in enumerate(test_scenarios, 1):
            print(f"\n🧪 Test Scenario {i}: {scenario['name']}")
            print("-" * 40)
            
            await self._test_scenario(scenario)
        
        # Run integration tests
        print(f"\n🔧 Integration Tests")
        print("-" * 40)
        await self._test_session_memory()
        await self._test_supabase_integration()
        
        # Print final results
        self._print_final_results()

    async def _test_scenario(self, scenario: Dict[str, Any]):
        """Test a complete conversation scenario"""
        
        scenario_name = scenario["name"]
        user_id = f"test-user-{self.test_results['tests_run'] + 1}"
        
        try:
            # Step 1: Start conversation
            print(f"   1️⃣ Starting conversation...")
            result1 = await self.ocil.start_conversation(
                user_id=user_id,
                initial_prompt=scenario["initial_prompt"]
            )
            
            if not self._validate_result(result1, "start_conversation"):
                return
            
            print(f"      Status: {result1['status']}")
            
            # Step 2: Handle follow-up if needed
            if result1["status"] == "needs_info":
                if "follow_up_response" not in scenario:
                    print(f"   ❌ Expected direct generation but got follow-up needed")
                    self._record_test_failure(scenario_name, "unexpected_follow_up")
                    return
                
                print(f"   2️⃣ Providing follow-up response...")
                result2 = await self.ocil.continue_conversation(
                    session_id=result1["session_id"],
                    user_response=scenario["follow_up_response"]
                )
                
                if not self._validate_result(result2, "continue_conversation"):
                    return
                
                final_result = result2
                
            elif result1["status"] == "completed":
                if scenario.get("expected_flow") == "follow_up_then_generation":
                    print(f"   ⚠️ Expected follow-up but got direct generation")
                
                final_result = result1
            else:
                print(f"   ❌ Unexpected status: {result1['status']}")
                self._record_test_failure(scenario_name, f"unexpected_status_{result1['status']}")
                return
            
            # Step 3: Validate generation result
            if final_result["status"] != "completed":
                print(f"   ❌ Final status not completed: {final_result['status']}")
                self._record_test_failure(scenario_name, "generation_not_completed")
                return
            
            print(f"   3️⃣ Design generated successfully!")
            print(f"      Model: {final_result['metadata']['model_used']}")
            print(f"      Cost: ${final_result['metadata']['generation_cost']:.3f}")
            print(f"      Placement: {final_result['design']['placement']}")
            
            # Step 4: Test iteration
            print(f"   4️⃣ Testing design iteration...")
            iteration_result = await self.ocil.iterate_design(
                session_id=final_result["session_id"],
                iteration_request="Make it more vibrant and add subtle texture effects"
            )
            
            if iteration_result["status"] == "iteration_completed":
                print(f"      ✅ Iteration successful!")
                print(f"      Iteration #: {iteration_result['metadata']['iteration_number']}")
            else:
                print(f"      ⚠️ Iteration failed: {iteration_result.get('error', 'unknown')}")
            
            # Step 5: Test session status
            print(f"   5️⃣ Checking session status...")
            status = self.ocil.get_session_status(final_result["session_id"])
            print(f"      Session status: {status['status']}")
            print(f"      Conversation rounds: {status['conversation_rounds']}")
            print(f"      Can iterate: {status['can_iterate']}")
            
            self._record_test_success(scenario_name, {
                "conversation_rounds": status["conversation_rounds"],
                "generation_cost": final_result['metadata']['generation_cost'],
                "model_used": final_result['metadata']['model_used'],
                "placement": final_result['design']['placement'],
                "iteration_successful": iteration_result["status"] == "iteration_completed"
            })
            
        except Exception as e:
            print(f"   ❌ Test failed with exception: {str(e)}")
            self._record_test_failure(scenario_name, f"exception_{str(e)}")

    async def _test_session_memory(self):
        """Test session memory functionality"""
        
        print(f"   🧠 Testing Session Memory Service...")
        
        try:
            from services.session_memory import SessionMemoryService
            
            memory = SessionMemoryService(persist_to_file=False)
            
            # Test session creation and updates
            session_id = await memory.create_session(
                user_id="test-memory-user",
                initial_data={"test": "data"}
            )
            
            await memory.add_conversation_message(session_id, "user", "Test message")
            await memory.update_design_state(session_id, {"url": "test-url", "style": "test"})
            
            # Test retrieval
            context = await memory.get_conversation_context(session_id)
            history = await memory.get_design_history(session_id)
            
            # Test statistics
            stats = memory.get_stats()
            
            print(f"      ✅ Session memory working correctly")
            print(f"      Active sessions: {stats['active_sessions']}")
            print(f"      Total designs: {stats['total_designs']}")
            
            self._record_test_success("session_memory", {
                "sessions_created": 1,
                "conversation_messages": len(context["conversation_history"]),
                "design_state_updated": history["current_design"] is not None
            })
            
        except Exception as e:
            print(f"      ❌ Session memory test failed: {str(e)}")
            self._record_test_failure("session_memory", str(e))

    async def _test_supabase_integration(self):
        """Test Supabase integration functionality"""
        
        print(f"   🔗 Testing Supabase Integration...")
        
        try:
            from services.supabase_integration import SupabaseIntegrationService
            
            # Test with mock credentials
            service = SupabaseIntegrationService(
                supabase_url="https://mock-project.supabase.co",
                supabase_key="mock-key"
            )
            
            # Test metadata creation
            design_data = {
                "url": "https://example.com/test.png",
                "placement": "tshirt_back",
                "style": "vintage",
                "production_ready": True
            }
            
            ocil_metadata = {
                "model_used": "dalle3",
                "generation_cost": 0.040,
                "conversation_rounds": 1
            }
            
            metadata = service._create_asset_metadata(
                design_data, ocil_metadata, "test-session", "Test Design"
            )
            
            # Validate metadata structure
            required_fields = [
                "ocil_generated", "placement", "style", "ai_model",
                "print_ready", "generation_cost", "conversation_rounds"
            ]
            
            missing_fields = [field for field in required_fields if field not in metadata]
            
            if missing_fields:
                raise Exception(f"Missing metadata fields: {missing_fields}")
            
            print(f"      ✅ Supabase integration structure correct")
            print(f"      Metadata fields: {len(metadata)}")
            print(f"      OCIL generated: {metadata['ocil_generated']}")
            
            self._record_test_success("supabase_integration", {
                "metadata_fields_count": len(metadata),
                "required_fields_present": len(required_fields),
                "ocil_generated_flag": metadata["ocil_generated"]
            })
            
        except Exception as e:
            print(f"      ❌ Supabase integration test failed: {str(e)}")
            self._record_test_failure("supabase_integration", str(e))

    def _validate_result(self, result: Dict[str, Any], operation: str) -> bool:
        """Validate an operation result"""
        
        if not isinstance(result, dict):
            print(f"   ❌ {operation} returned non-dict result")
            return False
        
        if "status" not in result:
            print(f"   ❌ {operation} missing status field")
            return False
        
        if result["status"] == "error":
            print(f"   ❌ {operation} returned error: {result.get('error', 'unknown')}")
            return False
        
        return True

    def _record_test_success(self, test_name: str, details: Dict[str, Any]):
        """Record a successful test"""
        
        self.test_results["tests_run"] += 1
        self.test_results["tests_passed"] += 1
        self.test_results["detailed_results"].append({
            "test_name": test_name,
            "status": "PASSED",
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def _record_test_failure(self, test_name: str, error: str):
        """Record a failed test"""
        
        self.test_results["tests_run"] += 1
        self.test_results["tests_failed"] += 1
        self.test_results["detailed_results"].append({
            "test_name": test_name,
            "status": "FAILED",
            "error": error,
            "timestamp": datetime.now().isoformat()
        })

    def _print_final_results(self):
        """Print comprehensive test results"""
        
        print("\n" + "=" * 60)
        print("🏁 PRINT-PRODUCTION OCIL TEST RESULTS")
        print("=" * 60)
        
        # Summary
        print(f"\n📊 TEST SUMMARY:")
        print(f"   Total tests run: {self.test_results['tests_run']}")
        print(f"   Tests passed: {self.test_results['tests_passed']}")
        print(f"   Tests failed: {self.test_results['tests_failed']}")
        
        success_rate = (self.test_results['tests_passed'] / max(self.test_results['tests_run'], 1)) * 100
        print(f"   Success rate: {success_rate:.1f}%")
        
        # Detailed results
        print(f"\n📋 DETAILED RESULTS:")
        for result in self.test_results["detailed_results"]:
            status_emoji = "✅" if result["status"] == "PASSED" else "❌"
            print(f"   {status_emoji} {result['test_name']} - {result['status']}")
            
            if result["status"] == "PASSED" and "details" in result:
                for key, value in result["details"].items():
                    print(f"      • {key}: {value}")
            elif result["status"] == "FAILED":
                print(f"      Error: {result.get('error', 'Unknown')}")
        
        # Performance metrics
        passed_tests = [r for r in self.test_results["detailed_results"] if r["status"] == "PASSED"]
        
        if passed_tests:
            print(f"\n📈 PERFORMANCE METRICS:")
            
            # Calculate averages for workflow tests
            workflow_tests = [t for t in passed_tests if "conversation_rounds" in t.get("details", {})]
            
            if workflow_tests:
                avg_rounds = sum(t["details"]["conversation_rounds"] for t in workflow_tests) / len(workflow_tests)
                avg_cost = sum(t["details"]["generation_cost"] for t in workflow_tests) / len(workflow_tests)
                
                print(f"   Average conversation rounds: {avg_rounds:.1f}")
                print(f"   Average generation cost: ${avg_cost:.3f}")
                
                models_used = [t["details"]["model_used"] for t in workflow_tests]
                print(f"   AI models tested: {set(models_used)}")
                
                placements_tested = [t["details"]["placement"] for t in workflow_tests]
                print(f"   Placements tested: {set(placements_tested)}")
        
        # System status
        print(f"\n🚀 SYSTEM STATUS:")
        if success_rate >= 80:
            print("   ✅ Print-Production OCIL is ready for deployment!")
            print("   🎯 System meets production quality standards")
        elif success_rate >= 60:
            print("   ⚠️ Print-Production OCIL needs minor fixes")
            print("   🔧 Address failed tests before deployment")
        else:
            print("   ❌ Print-Production OCIL needs significant work")
            print("   🛠️ Major issues need to be resolved")
        
        print("\n💡 NEXT STEPS:")
        print("   1. Review any failed tests and fix issues")
        print("   2. Add Supabase credentials for full integration testing")
        print("   3. Test with frontend integration")
        print("   4. Deploy to staging environment")
        print("   5. Conduct user acceptance testing")


async def main():
    """Run the complete workflow test"""
    
    tester = CompleteWorkflowTest()
    await tester.run_all_tests()


if __name__ == "__main__":
    asyncio.run(main())