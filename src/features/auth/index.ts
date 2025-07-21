/**
 * Authentication Feature Module
 * 
 * This module contains all authentication and user management functionality:
 * - User authentication flows
 * - User profile management
 * - Session management
 * - Authorization hooks
 */

// Export auth components
export { default as AuthPage } from './components/AuthPage';
export { default as UserProfile } from './components/UserProfile';
export { default as EditProfile } from './components/EditProfile';

// Export auth hooks
export { useAuth } from './hooks/useAuth';

// Export auth services
export * from './services/authService';

// Export auth types
export type { User, AuthState, AuthActions } from './types';