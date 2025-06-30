#!/usr/bin/env node

/**
 * Simple workflow test script to verify our Edge Functions work correctly
 * This tests the complete Design → Refine → Place workflow
 */

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://your-project.supabase.co'
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'your-anon-key'

console.log('🧪 Testing Promptheos Workflow End-to-End')
console.log('=' .repeat(50))

async function testWorkflow() {
  try {
    console.log('\n1. Testing Health Check...')
    const healthResponse = await fetch(`${SUPABASE_URL}/functions/v1/health-check`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    })
    
    if (healthResponse.ok) {
      const health = await healthResponse.json()
      console.log('✅ Health check passed')
      console.log(`   Status: ${health.status}`)
      console.log(`   AI Services: ${health.summary?.ai_services?.enabled || 0}`)
      console.log(`   Mockup Services: ${health.summary?.mockup_services?.enabled || 0}`)
    } else {
      console.log('❌ Health check failed')
      console.log(`   Status: ${healthResponse.status}`)
    }

    console.log('\n2. Testing Workflow Test Function...')
    const workflowResponse = await fetch(`${SUPABASE_URL}/functions/v1/workflow-test?mock=true`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        type: 'full',
        mock: true
      })
    })
    
    if (workflowResponse.ok) {
      const workflow = await workflowResponse.json()
      console.log('✅ Workflow test completed')
      console.log(`   Test ID: ${workflow.test_id}`)
      console.log(`   Status: ${workflow.status}`)
      console.log(`   Steps: ${workflow.steps?.length || 0}`)
      console.log(`   Duration: ${workflow.total_duration}ms`)
      
      if (workflow.summary) {
        console.log(`   Success: ${workflow.summary.successful_steps}/${workflow.summary.total_steps}`)
        console.log(`   Failed: ${workflow.summary.failed_steps}`)
        console.log(`   Warnings: ${workflow.summary.warning_steps}`)
      }
      
      if (workflow.steps) {
        console.log('\n   Step Details:')
        workflow.steps.forEach((step, i) => {
          const status = step.status === 'success' ? '✅' : 
                        step.status === 'error' ? '❌' : '⚠️'
          console.log(`   ${i + 1}. ${status} ${step.step} (${step.duration}ms)`)
          if (step.error) {
            console.log(`      Error: ${step.error}`)
          }
        })
      }
    } else {
      console.log('❌ Workflow test failed')
      console.log(`   Status: ${workflowResponse.status}`)
      const error = await workflowResponse.text()
      console.log(`   Error: ${error}`)
    }

    console.log('\n3. Testing AI Asset Generation...')
    const assetResponse = await fetch(`${SUPABASE_URL}/functions/v1/create-asset`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt: 'minimalist cat logo design',
        mock: true
      })
    })
    
    if (assetResponse.ok) {
      const asset = await assetResponse.json()
      console.log('✅ Asset generation test passed')
      console.log(`   Asset URL: ${asset.asset_url}`)
      console.log(`   Analysis: ${asset.design_analysis?.style || 'N/A'}`)
    } else {
      console.log('❌ Asset generation test failed')
      console.log(`   Status: ${assetResponse.status}`)
    }

    console.log('\n4. Testing Publication Agent...')
    const publicationResponse = await fetch(`${SUPABASE_URL}/functions/v1/create-publication`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        assetUrl: 'https://via.placeholder.com/1024x1024',
        productId: 'basic-tshirt',
        placements: ['front-center'],
        mock: true
      })
    })
    
    if (publicationResponse.ok) {
      const publication = await publicationResponse.json()
      console.log('✅ Publication test passed')
      console.log(`   Mockups: ${publication.mockups?.length || 0}`)
      console.log(`   Placements: ${publication.suggested_placements?.join(', ') || 'N/A'}`)
    } else {
      console.log('❌ Publication test failed')
      console.log(`   Status: ${publicationResponse.status}`)
    }

  } catch (error) {
    console.error('❌ Test suite failed:', error.message)
  }

  console.log('\n' + '=' .repeat(50))
  console.log('🎯 Workflow testing complete!')
  console.log('\nNext steps:')
  console.log('1. Visit /dev-testing in your app to run interactive tests')
  console.log('2. Configure AI service API keys for real testing')
  console.log('3. Test the complete user journey from Design → Refine → Place')
}

// Run the test if this file is executed directly
if (require.main === module) {
  testWorkflow()
}

module.exports = { testWorkflow }