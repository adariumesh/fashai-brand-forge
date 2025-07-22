
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { 
  Home, 
  Palette, 
  User, 
  Heart,
  Menu,
  X,
  LogIn,
  LogOut,
  Search
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const MobileNavigationBar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      toast.success('Signed out successfully');
      navigate('/');
    } catch (error) {
      console.error('Sign out error:', error);
      toast.error('Failed to sign out');
    }
  };

  const navigationItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Palette, label: 'Design', path: '/design' },
    { icon: Search, label: 'Gallery', path: '/gallery' },
    { icon: Heart, label: 'Library', path: '/library' },
  ];

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 lg:hidden">
        <div className="grid grid-cols-5 h-16">
          {navigationItems.map(({ icon: Icon, label, path }) => (
            <Button
              key={path}
              variant="ghost"
              onClick={() => navigate(path)}
              className={`h-full rounded-none flex flex-col items-center justify-center gap-1 ${
                isActive(path) 
                  ? 'text-promptheos-gold bg-promptheos-gold/10' 
                  : 'text-gray-600 hover:text-promptheos-gold hover:bg-promptheos-gold/5'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-xs font-medium">{label}</span>
            </Button>
          ))}
          
          {/* Profile/Menu Button */}
          <Button
            variant="ghost"
            onClick={() => setIsMenuOpen(true)}
            className="h-full rounded-none flex flex-col items-center justify-center gap-1 text-gray-600 hover:text-promptheos-gold hover:bg-promptheos-gold/5"
          >
            {user ? <User className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            <span className="text-xs font-medium">{user ? 'Profile' : 'Menu'}</span>
          </Button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setIsMenuOpen(false)} />
          <div className="fixed bottom-0 left-0 right-0 bg-white rounded-t-lg p-6 space-y-4">
            
            {/* Header */}
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-promptheos-charcoal">
                {user ? `Hello, ${user.email?.split('@')[0] || 'User'}` : 'Welcome'}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsMenuOpen(false)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* User Actions */}
            <div className="space-y-2">
              {user ? (
                <>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      navigate('/profile');
                      setIsMenuOpen(false);
                    }}
                  >
                    <User className="w-4 h-4 mr-2" />
                    Profile
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      navigate('/library');
                      setIsMenuOpen(false);
                    }}
                  >
                    <Heart className="w-4 h-4 mr-2" />
                    My Library
                  </Button>

                  <Button
                    variant="outline"
                    className="w-full justify-start text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => {
                      handleSignOut();
                      setIsMenuOpen(false);
                    }}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    navigate('/auth');
                    setIsMenuOpen(false);
                  }}
                >
                  <LogIn className="w-4 h-4 mr-2" />
                  Sign In
                </Button>
              )}
            </div>

            {/* Quick Actions */}
            <div className="pt-4 border-t space-y-2">
              <Button
                className="w-full gold-gradient text-promptheos-charcoal font-semibold"
                onClick={() => {
                  navigate('/design');
                  setIsMenuOpen(false);
                }}
              >
                <Palette className="w-4 h-4 mr-2" />
                Start Designing
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add padding to prevent content from being hidden behind bottom nav */}
      <style dangerouslySetInnerHTML={{
        __html: `
          .mobile-nav-padding {
            padding-bottom: 4rem;
          }
          
          @media (min-width: 1024px) {
            .mobile-nav-padding {
              padding-bottom: 0;
            }
          }
        `
      }} />
    </>
  );
};
