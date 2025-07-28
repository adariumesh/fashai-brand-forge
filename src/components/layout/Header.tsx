
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Palette, User as UserIcon, LogOut, Library, Menu, X, MessageCircle, BarChart3, Crown, Grid, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  user: User | null;
}

export const Header = ({ user }: HeaderProps) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      setMobileMenuOpen(false);
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleNavigation = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  return (
    <>
      <header className="border-b border-promptheos-gold/20 marble-texture backdrop-blur-sm sticky top-0 z-50 divine-shadow">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <div 
            className="flex items-center space-x-2 cursor-pointer" 
            onClick={() => handleNavigation('/')}
          >
            <Palette className="h-8 w-8 text-promptheos-gold" />
            <span className="text-xl md:text-2xl font-bold text-promptheos-charcoal">Promptheos</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/design')}
              className="text-promptheos-gold hover:text-promptheos-gold-light hover:bg-promptheos-gold/10"
            >
              <Palette className="h-4 w-4 mr-2" />
              Create
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/design-ocil')}
              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 relative"
            >
              <Bot className="h-4 w-4 mr-2" />
              OCIL AI
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full"></span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/feed')}
              className="text-promptheos-gold hover:text-promptheos-gold-light hover:bg-promptheos-gold/10"
            >
              <Grid className="h-4 w-4 mr-2" />
              Gallery
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/famous-designs')}
              className="text-promptheos-gold hover:text-promptheos-gold-light hover:bg-promptheos-gold/10"
            >
              <Crown className="h-4 w-4 mr-2" />
              Masters
            </Button>

            {user ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/library')}
                  className="text-promptheos-gold hover:text-promptheos-gold-light hover:bg-promptheos-gold/10"
                >
                  <Library className="h-4 w-4 mr-2" />
                  My Designs
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/creator')}
                  className="text-promptheos-gold hover:text-promptheos-gold-light hover:bg-promptheos-gold/10"
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Creator Hub
                </Button>
                <div className="flex items-center space-x-2 text-promptheos-muted-blue">
                  <UserIcon className="h-4 w-4" />
                  <span className="text-sm">{user.email?.split('@')[0]}</span>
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
                variant="outline"
                size="sm"
                onClick={() => navigate('/auth')}
                className="border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10"
              >
                Sign In
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2"
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6 text-promptheos-charcoal" />
              ) : (
                <Menu className="h-6 w-6 text-promptheos-charcoal" />
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setMobileMenuOpen(false)} />
          <div className="fixed top-16 left-0 right-0 bg-white marble-texture border-b border-promptheos-gold/20 divine-shadow">
            <div className="container mx-auto px-4 py-6 space-y-4">
              {/* Main Actions */}
              <div className="space-y-3">
                <Button
                  onClick={() => handleNavigation('/design')}
                  size="lg"
                  className="w-full gold-gradient text-promptheos-charcoal font-semibold justify-start"
                >
                  <Palette className="h-5 w-5 mr-3" />
                  Create Design
                </Button>

                <Button
                  onClick={() => handleNavigation('/design-ocil')}
                  size="lg"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold justify-start relative"
                >
                  <Bot className="h-5 w-5 mr-3" />
                  OCIL AI Assistant
                  <span className="absolute top-2 right-2 w-2 h-2 bg-yellow-400 rounded-full"></span>
                </Button>

                <Button
                  onClick={() => handleNavigation('/feed')}
                  variant="outline"
                  size="lg"
                  className="w-full border-promptheos-gold/30 text-promptheos-charcoal justify-start"
                >
                  <Grid className="h-5 w-5 mr-3" />
                  Design Gallery
                </Button>

                <Button
                  onClick={() => handleNavigation('/famous-designs')}
                  variant="outline"
                  size="lg"
                  className="w-full border-promptheos-gold/30 text-promptheos-charcoal justify-start"
                >
                  <Crown className="h-5 w-5 mr-3" />
                  Art Masters
                </Button>

                {user && (
                  <>
                    <Button
                      onClick={() => handleNavigation('/library')}
                      variant="outline"
                      size="lg"
                      className="w-full border-promptheos-gold/30 text-promptheos-charcoal justify-start"
                    >
                      <Library className="h-5 w-5 mr-3" />
                      My Designs
                    </Button>
                    <Button
                      onClick={() => handleNavigation('/creator')}
                      variant="outline"
                      size="lg"
                      className="w-full border-promptheos-gold/30 text-promptheos-charcoal justify-start"
                    >
                      <BarChart3 className="h-5 w-5 mr-3" />
                      Creator Hub
                    </Button>
                  </>
                )}

                <Button
                  onClick={() => window.open('mailto:support@promptheos.com', '_blank')}
                  variant="outline"
                  size="lg"
                  className="w-full border-promptheos-gold/30 text-promptheos-charcoal justify-start"
                >
                  <MessageCircle className="h-5 w-5 mr-3" />
                  Support
                </Button>
              </div>

              {/* User Section */}
              <div className="border-t border-promptheos-gold/20 pt-4">
                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 px-3 py-2 bg-promptheos-gold/10 rounded-lg">
                      <UserIcon className="h-5 w-5 text-promptheos-gold" />
                      <span className="text-sm text-promptheos-charcoal font-medium">
                        {user.email}
                      </span>
                    </div>
                    <Button
                      onClick={handleSignOut}
                      variant="outline"
                      size="lg"
                      className="w-full border-red-200 text-red-600 hover:bg-red-50 justify-start"
                    >
                      <LogOut className="h-5 w-5 mr-3" />
                      Sign Out
                    </Button>
                  </div>
                ) : (
                  <Button
                    onClick={() => handleNavigation('/auth')}
                    variant="outline"
                    size="lg"
                    className="w-full border-promptheos-gold/30 text-promptheos-gold hover:bg-promptheos-gold/10 justify-start"
                  >
                    <UserIcon className="h-5 w-5 mr-3" />
                    Sign In
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
