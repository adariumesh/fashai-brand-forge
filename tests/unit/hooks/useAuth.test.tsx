import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useAuth, AuthProvider } from '@/hooks/useAuth'
import { mockSupabaseClient, mockUser } from '@/test/utils'

// Mock Supabase
vi.mock('@/integrations/supabase/client', () => ({
  supabase: mockSupabaseClient
}))

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
)

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should initialize with no user', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    
    expect(result.current.user).toBeNull()
    expect(result.current.loading).toBe(true)
  })

  it('should handle sign in', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    
    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    const signInResult = await result.current.signIn('test@promptheus.com', 'password')
    
    expect(signInResult.success).toBe(true)
    expect(signInResult.user).toEqual(mockUser)
  })

  it('should handle sign out', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper })
    
    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    const signOutResult = await result.current.signOut()
    
    expect(signOutResult.success).toBe(true)
  })

  it('should handle authentication errors', async () => {
    const errorMock = {
      ...mockSupabaseClient,
      auth: {
        ...mockSupabaseClient.auth,
        signInWithPassword: () => Promise.resolve({ 
          data: { user: null }, 
          error: { message: 'Invalid credentials' } 
        })
      }
    }

    vi.doMock('@/integrations/supabase/client', () => ({
      supabase: errorMock
    }))

    const { result } = renderHook(() => useAuth(), { wrapper })
    
    const signInResult = await result.current.signIn('test@promptheus.com', 'wrongpassword')
    
    expect(signInResult.success).toBe(false)
    expect(signInResult.error).toBe('Invalid credentials')
  })
})