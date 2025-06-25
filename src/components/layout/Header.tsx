
import { User } from 'firebase/auth';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useNavigate } from 'react-router-dom';
import { Palette, User as UserIcon, LogOut, Library } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  user: User | null;
}

export const Header = ({ user }: HeaderProps) => {
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <header className="border-b border-purple-800/30 bg-slate-900/90 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div 
          className="flex items-center space-x-2 cursor-pointer" 
          onClick={() => navigate('/')}
        >
          <Palette className="h-8 w-8 text-purple-400" />
          <span className="text-2xl font-bold text-white">FashAI</span>
        </div>

        <nav className="hidden md:flex items-center space-x-8">
          <a href="#features" className="text-gray-300 hover:text-purple-400 transition-colors">
            Features
          </a>
          <a href="#how-it-works" className="text-gray-300 hover:text-purple-400 transition-colors">
            How It Works
          </a>
        </nav>

        <div className="flex items-center space-x-4">
          {user ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/library')}
                className="text-purple-400 hover:text-purple-300"
              >
                <Library className="h-4 w-4 mr-2" />
                Library
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/design')}
                className="text-purple-400 hover:text-purple-300"
              >
                <Palette className="h-4 w-4 mr-2" />
                Create
              </Button>
              <div className="flex items-center space-x-2 text-gray-300">
                <UserIcon className="h-4 w-4" />
                <span className="text-sm">{user.email}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="text-red-400 hover:text-red-300"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button
              onClick={() => navigate('/auth')}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              Sign In
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};
