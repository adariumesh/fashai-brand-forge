
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Palette, User as UserIcon, LogOut, Library, Package, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  user: User | null;
}

export const Header = ({ user }: HeaderProps) => {
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <header className="border-b border-promptheos-gold/20 marble-texture backdrop-blur-sm sticky top-0 z-50 divine-shadow">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div 
          className="flex items-center space-x-2 cursor-pointer" 
          onClick={() => navigate('/')}
        >
          <Palette className="h-8 w-8 text-promptheos-gold" />
          <span className="text-2xl font-bold text-promptheos-charcoal">Promptheos</span>
        </div>

        <nav className="hidden md:flex items-center space-x-8">
          <button 
            onClick={() => navigate('/storefront')}
            className="text-promptheos-muted-blue hover:text-promptheos-gold transition-colors"
          >
            Shop Designs
          </button>
          <button 
            onClick={() => navigate('/catalog')}
            className="text-promptheos-muted-blue hover:text-promptheos-gold transition-colors"
          >
            Products
          </button>
          <a href="#features" className="text-promptheos-muted-blue hover:text-promptheos-gold transition-colors">
            Features
          </a>
          <a href="#how-it-works" className="text-promptheos-muted-blue hover:text-promptheos-gold transition-colors">
            How It Works
          </a>
        </nav>

        <div className="flex items-center space-x-4">
          {user ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/storefront')}
                className="text-promptheos-gold hover:text-promptheos-gold-light hover:bg-promptheos-gold/10"
              >
                <Store className="h-4 w-4 mr-2" />
                Shop
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/library')}
                className="text-promptheos-gold hover:text-promptheos-gold-light hover:bg-promptheos-gold/10"
              >
                <Library className="h-4 w-4 mr-2" />
                Library
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/design')}
                className="text-promptheos-gold hover:text-promptheos-gold-light hover:bg-promptheos-gold/10"
              >
                <Palette className="h-4 w-4 mr-2" />
                Create
              </Button>
              <div className="flex items-center space-x-2 text-promptheos-muted-blue">
                <UserIcon className="h-4 w-4" />
                <span className="text-sm">{user.email}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="text-red-500 hover:text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button
              onClick={() => navigate('/auth')}
              className="gold-gradient text-promptheos-charcoal hover:gold-glow font-semibold"
            >
              Sign In
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};
