import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';

interface CanvasDesign {
  imageUrl: string;
  prompt: string;
  enhancedPrompt?: string;
}

interface CanvasContextType {
  // Design state
  currentDesign: CanvasDesign | null;
  setCurrentDesign: (design: CanvasDesign | null) => void;
  
  // User state
  user: User | null;
  setUser: (user: User | null) => void;
  
  // Canvas state
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  error: string | null;
  setError: (error: string | null) => void;
  
  // Simple data for callbacks (no functions)
  designChangeData: string | null;
  exportData: string | null;
  shouldGoBack: boolean;
  
  // Methods
  updateDesign: (updates: Partial<CanvasDesign>) => void;
  clearError: () => void;
  triggerDesignChange: (data: string) => void;
  triggerExport: (data: string) => void;
  triggerBack: () => void;
}

const CanvasContext = createContext<CanvasContextType | undefined>(undefined);

interface CanvasProviderProps {
  children: ReactNode;
  initialDesign?: CanvasDesign;
  user?: User | null;
}

export const CanvasProvider: React.FC<CanvasProviderProps> = ({
  children,
  initialDesign = null,
  user = null
}) => {
  const [currentDesign, setCurrentDesign] = useState<CanvasDesign | null>(initialDesign);
  const [currentUser, setCurrentUser] = useState<User | null>(user);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Simple data states instead of function callbacks
  const [designChangeData, setDesignChangeData] = useState<string | null>(null);
  const [exportData, setExportData] = useState<string | null>(null);
  const [shouldGoBack, setShouldGoBack] = useState(false);

  const updateDesign = useCallback((updates: Partial<CanvasDesign>) => {
    setCurrentDesign(prev => prev ? { ...prev, ...updates } : null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Trigger functions that set data instead of calling callbacks
  const triggerDesignChange = useCallback((data: string) => {
    setDesignChangeData(data);
  }, []);

  const triggerExport = useCallback((data: string) => {
    setExportData(data);
  }, []);

  const triggerBack = useCallback(() => {
    setShouldGoBack(true);
  }, []);

  const contextValue: CanvasContextType = {
    currentDesign,
    setCurrentDesign,
    user: currentUser,
    setUser: setCurrentUser,
    isLoading,
    setIsLoading,
    error,
    setError,
    designChangeData,
    exportData,
    shouldGoBack,
    updateDesign,
    clearError,
    triggerDesignChange,
    triggerExport,
    triggerBack
  };

  return (
    <CanvasContext.Provider value={contextValue}>
      {children}
    </CanvasContext.Provider>
  );
};

export const useCanvas = (): CanvasContextType => {
  const context = useContext(CanvasContext);
  if (context === undefined) {
    throw new Error('useCanvas must be used within a CanvasProvider');
  }
  return context;
};

export default CanvasContext;