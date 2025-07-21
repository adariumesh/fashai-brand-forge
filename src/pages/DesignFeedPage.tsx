// Design Feed Page - Pinterest-like gallery page
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Header } from '@/components/layout/Header';
import { DesignFeed } from '@/components/gallery/DesignFeed';
import { logger } from '@/utils/logger';

interface FeedItem {
  id: string;
  type: 'historical' | 'user-created';
  title: string;
  imageUrl: string;
  author: string;
  createdAt: string;
  tags: string[];
  style: string;
  views: number;
  likes: number;
  shares: number;
  confidence?: number;
  period?: string;
  movement?: string;
  isIconic?: boolean;
  isTrending?: boolean;
  prompt?: string;
  enhancedPrompt?: string;
}

export const DesignFeedPage: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Get initial user
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleDesignSelect = (design: FeedItem) => {
    // Navigate to design detail or open modal
    logger.info('Selected design:', design);
  };

  const handleRecreateDesign = (prompt: string) => {
    // Navigate to design page with pre-filled prompt
    navigate('/design', { 
      state: { 
        initialPrompt: prompt,
        source: 'feed-recreation'
      }
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-promptheos-cream via-white to-promptheos-gold/5 marble-texture">
      <Header user={user} />
      <main className="container mx-auto px-4 py-8">
        <DesignFeed
          onDesignSelect={handleDesignSelect}
          onRecreateDesign={handleRecreateDesign}
        />
      </main>
    </div>
  );
};

export default DesignFeedPage;