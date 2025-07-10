import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from '@/hooks/useAuth'

// Create a custom render function that includes providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          {children}
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) => render(ui, { wrapper: AllTheProviders, ...options })

export * from '@testing-library/react'
export { customRender as render }

// Mock data factories
export const mockUser = {
  id: 'test-user-id',
  email: 'test@promptheus.com',
  user_metadata: {
    name: 'Test User',
    avatar_url: 'https://example.com/avatar.jpg'
  }
}

export const mockDesign = {
  id: 'test-design-id',
  title: 'Test Design',
  prompt: 'A beautiful sunset over mountains',
  image_url: 'https://example.com/design.jpg',
  user_id: 'test-user-id',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
}

export const mockProduct = {
  id: 'test-product-id',
  printify_id: '123',
  title: 'Test T-Shirt',
  description: 'A comfortable cotton t-shirt',
  base_price: 19.99,
  images: [{ src: 'https://example.com/product.jpg', alt: 'Test Product' }],
  variants: [
    {
      id: 'variant-1',
      title: 'Medium / Black',
      price: 19.99,
      sku: 'TEST-M-BLACK'
    }
  ]
}

// Mock Supabase client for tests
export const mockSupabaseClient = {
  auth: {
    getSession: () => Promise.resolve({ data: { session: null }, error: null }),
    signInWithPassword: () => Promise.resolve({ data: { user: mockUser }, error: null }),
    signOut: () => Promise.resolve({ error: null }),
    onAuthStateChange: () => ({
      data: { subscription: { unsubscribe: () => {} } }
    })
  },
  from: () => ({
    select: () => ({
      eq: () => ({
        single: () => Promise.resolve({ data: mockDesign, error: null })
      }),
      limit: () => Promise.resolve({ data: [mockDesign], error: null })
    }),
    insert: () => Promise.resolve({ data: mockDesign, error: null }),
    update: () => Promise.resolve({ data: mockDesign, error: null }),
    delete: () => Promise.resolve({ error: null })
  }),
  functions: {
    invoke: () => Promise.resolve({ data: { success: true }, error: null })
  }
}