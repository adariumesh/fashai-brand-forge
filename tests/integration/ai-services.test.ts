import { describe, it, expect, vi, beforeEach } from 'vitest'
import { 
  generateWithMultiModal,
  enhancePrompt,
  removeBackground
} from '@/lib/multiModalAI'

// Mock external API calls
global.fetch = vi.fn()

describe('AI Services Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.VITE_OPENAI_API_KEY = 'test-openai-key'
    process.env.VITE_REPLICATE_API_TOKEN = 'test-replicate-token'
  })

  describe('Multi-Modal AI Generation', () => {
    it('should generate image with OpenAI DALL-E', async () => {
      const mockResponse = {
        data: [
          {
            url: 'https://oaidalleapiprodscus.blob.core.windows.net/test-image.png'
          }
        ]
      }

      ;(fetch as any).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      })

      const result = await generateWithMultiModal({
        prompt: 'A beautiful sunset over mountains',
        style: 'photorealistic',
        service: 'openai'
      })

      expect(result).toEqual({
        imageUrl: 'https://oaidalleapiprodscus.blob.core.windows.net/test-image.png',
        enhancedPrompt: 'A beautiful sunset over mountains',
        service: 'openai'
      })

      expect(fetch).toHaveBeenCalledWith(
        'https://api.openai.com/v1/images/generations',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-openai-key'
          })
        })
      )
    })

    it('should generate image with Replicate', async () => {
      const mockPrediction = {
        id: 'pred_123',
        status: 'succeeded',
        output: [
          'https://replicate.delivery/test-image.jpg'
        ]
      }

      ;(fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ id: 'pred_123' })
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve(mockPrediction)
        })

      const result = await generateWithMultiModal({
        prompt: 'A futuristic cityscape',
        style: 'digital-art',
        service: 'replicate'
      })

      expect(result).toEqual({
        imageUrl: 'https://replicate.delivery/test-image.jpg',
        enhancedPrompt: 'A futuristic cityscape',
        service: 'replicate'
      })
    })

    it('should handle API errors gracefully', async () => {
      ;(fetch as any).mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests'
      })

      await expect(
        generateWithMultiModal({
          prompt: 'Test prompt',
          style: 'photorealistic',
          service: 'openai'
        })
      ).rejects.toThrow('AI service error: 429 Too Many Requests')
    })

    it('should fallback to alternative service', async () => {
      // First service fails
      ;(fetch as any)
        .mockResolvedValueOnce({
          ok: false,
          status: 500
        })
        // Second service succeeds
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({
            data: [{ url: 'https://fallback-image.jpg' }]
          })
        })

      const result = await generateWithMultiModal({
        prompt: 'Test prompt',
        style: 'photorealistic',
        service: 'auto' // Auto-select with fallback
      })

      expect(result.imageUrl).toBe('https://fallback-image.jpg')
    })
  })

  describe('Prompt Enhancement', () => {
    it('should enhance basic prompts', async () => {
      const mockResponse = {
        choices: [
          {
            message: {
              content: 'A stunning, photorealistic sunset over majestic mountains with warm golden light, dramatic clouds, and serene atmosphere'
            }
          }
        ]
      }

      ;(fetch as any).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      })

      const result = await enhancePrompt('sunset mountains')

      expect(result).toBe('A stunning, photorealistic sunset over majestic mountains with warm golden light, dramatic clouds, and serene atmosphere')
    })

    it('should handle enhancement errors', async () => {
      ;(fetch as any).mockResolvedValue({
        ok: false,
        status: 400
      })

      // Should return original prompt on error
      const result = await enhancePrompt('simple prompt')
      expect(result).toBe('simple prompt')
    })
  })

  describe('Background Removal', () => {
    it('should remove background from image', async () => {
      const mockResponse = {
        url: 'https://imagekit.io/processed-no-bg.png'
      }

      ;(fetch as any).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      })

      const result = await removeBackground('https://example.com/original.jpg')

      expect(result).toBe('https://imagekit.io/processed-no-bg.png')
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('imagekit.io'),
        expect.objectContaining({
          method: 'POST'
        })
      )
    })

    it('should handle processing errors', async () => {
      ;(fetch as any).mockResolvedValue({
        ok: false,
        status: 422,
        json: () => Promise.resolve({
          error: 'Invalid image format'
        })
      })

      await expect(
        removeBackground('https://example.com/invalid.txt')
      ).rejects.toThrow('Background removal failed: Invalid image format')
    })

    it('should timeout on slow processing', async () => {
      ;(fetch as any).mockImplementation(() => 
        new Promise(resolve => 
          setTimeout(() => resolve({ ok: true, json: () => ({}) }), 10000)
        )
      )

      await expect(
        removeBackground('https://example.com/slow.jpg', { timeout: 1000 })
      ).rejects.toThrow('timeout')
    }, 2000)
  })

  describe('Service Health Checks', () => {
    it('should check OpenAI service health', async () => {
      ;(fetch as any).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ object: 'list' })
      })

      const isHealthy = await checkServiceHealth('openai')
      expect(isHealthy).toBe(true)
    })

    it('should detect unhealthy services', async () => {
      ;(fetch as any).mockResolvedValue({
        ok: false,
        status: 503
      })

      const isHealthy = await checkServiceHealth('replicate')
      expect(isHealthy).toBe(false)
    })
  })
})

// Helper function for service health checks
async function checkServiceHealth(service: string): Promise<boolean> {
  try {
    const endpoints = {
      openai: 'https://api.openai.com/v1/models',
      replicate: 'https://api.replicate.com/v1/models'
    }

    const response = await fetch(endpoints[service as keyof typeof endpoints], {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${service === 'openai' ? process.env.VITE_OPENAI_API_KEY : process.env.VITE_REPLICATE_API_TOKEN}`
      }
    })

    return response.ok
  } catch {
    return false
  }
}