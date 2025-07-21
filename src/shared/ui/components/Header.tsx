import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Palette, User as UserIcon, LogOut, Library, Menu, X, MessageCircle, BarChart3, Crown, Grid } from 'lucide-react';
import { Button } from '../../../components/ui/button';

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

  const NavigationItems = () => (
    <>
      <Button 
        variant="ghost" 
        onClick={() => { navigate('/design'); setMobileMenuOpen(false); }}
        className="text-white hover:text-purple-200 hover:bg-purple-800/50"
      >
        <Palette className="h-4 w-4 mr-2" />
        Create
      </Button>
      
      <Button 
        variant="ghost" 
        onClick={() => { navigate('/library'); setMobileMenuOpen(false); }}
        className="text-white hover:text-purple-200 hover:bg-purple-800/50"
      >
        <Library className="h-4 w-4 mr-2" />
        Library
      </Button>
      
      <Button 
        variant="ghost" 
        onClick={() => { navigate('/catalog'); setMobileMenuOpen(false); }}
        className="text-white hover:text-purple-200 hover:bg-purple-800/50"
      >
        <Grid className="h-4 w-4 mr-2" />
        Catalog
      </Button>

      {user?.email === 'umeshka@umd.edu' && (
        <>
          <Button 
            variant="ghost" 
            onClick={() => { navigate('/admin'); setMobileMenuOpen(false); }}
            className="text-white hover:text-purple-200 hover:bg-purple-800/50"
          >
            <BarChart3 className="h-4 w-4 mr-2" />
            Admin
          </Button>
          <Button 
            variant="ghost" 
            onClick={() => { navigate('/creator-dashboard'); setMobileMenuOpen(false); }}
            className="text-white hover:text-purple-200 hover:bg-purple-800/50"
          >
            <Crown className="h-4 w-4 mr-2" />
            Creator
          </Button>
        </>
      )}
    </>
  );

  return (
    <header className="bg-gradient-to-r from-purple-700 to-purple-900 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div 
            className="font-bold text-xl cursor-pointer flex items-center"
            onClick={() => navigate('/')}
          >
            <Palette className="h-6 w-6 mr-2" />
            Promptheos
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-4">
            <NavigationItems />
          </nav>

          {/* User Menu */}
          <div className="flex items-center space-x-4">
            {user ? (
              <>
                {/* Desktop User Menu */}
                <div className="hidden md:flex items-center space-x-4">
                  <Button 
                    variant="ghost" 
                    onClick={() => navigate('/profile')}
                    className="text-white hover:text-purple-200 hover:bg-purple-800/50"
                  >
                    <UserIcon className="h-4 w-4 mr-2" />
                    Profile
                  </Button>
                  <Button 
                    variant="ghost" 
                    onClick={handleSignOut}
                    className="text-white hover:text-purple-200 hover:bg-purple-800/50"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </Button>
                </div>

                {/* Mobile Menu Button */}
                <Button
                  variant="ghost"
                  className="md:hidden text-white hover:text-purple-200 hover:bg-purple-800/50"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </Button>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Button 
                  variant="ghost" 
                  onClick={() => navigate('/auth')}
                  className="text-white hover:text-purple-200 hover:bg-purple-800/50"
                >
                  Sign In
                </Button>
                <Button 
                  onClick={() => navigate('/auth')}
                  className="bg-white text-purple-700 hover:bg-purple-50"
                >
                  Get Started
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && user && (
          <div className="md:hidden border-t border-purple-600 pt-4 pb-4">
            <nav className="flex flex-col space-y-2">
              <NavigationItems />
              <div className="border-t border-purple-600 pt-2 mt-2">
                <Button 
                  variant="ghost" 
                  onClick={() => { navigate('/profile'); setMobileMenuOpen(false); }}
                  className="w-full justify-start text-white hover:text-purple-200 hover:bg-purple-800/50"
                >
                  <UserIcon className="h-4 w-4 mr-2" />
                  Profile
                </Button>
                <Button 
                  variant="ghost" 
                  onClick={handleSignOut}
                  className="w-full justify-start text-white hover:text-purple-200 hover:bg-purple-800/50"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};