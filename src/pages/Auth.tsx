
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Palette, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Temporary test account creation (bypasses captcha)
  const createTestAccount = async () => {
    setLoading(true);
    try {
      // Use a test email that doesn't require verification
      const testEmail = `test${Date.now()}@test.com`;
      const testPassword = 'testpassword123';
      
      const { data, error } = await supabase.auth.signUp({
        email: testEmail,
        password: testPassword,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            email_confirm: true // Try to auto-confirm
          }
        },
      });
      
      if (error) throw error;
      
      toast({
        title: "Test account created!",
        description: `Email: ${testEmail}, Password: ${testPassword}`,
      });
      
      // Auto-login with test account
      setTimeout(async () => {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email: testEmail,
          password: testPassword,
        });
        
        if (!loginError) {
          navigate('/design');
        }
      }, 1000);
      
    } catch (error: unknown) {
      toast({
        title: "Error creating test account",
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (error) throw error;
        
        toast({
          title: "Welcome back!",
          description: "You have successfully signed in.",
        });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            captchaToken: null, // Temporarily disable captcha
          },
        });
        
        if (error) throw error;
        
        toast({
          title: "Account created!",
          description: "Welcome to Promptheos. You can now start creating designs.",
        });
      }
      navigate('/design');
    } catch (error: unknown) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen marble-texture divine-pattern flex items-center justify-center p-4">
      <Card className="w-full max-w-md marble-texture border-promptheos-gold/20 divine-shadow">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            <Palette className="h-8 w-8 text-promptheos-gold mr-2" />
            <span className="text-2xl font-bold text-promptheos-charcoal">Promptheos</span>
          </div>
          <CardTitle className="text-promptheos-charcoal">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </CardTitle>
          <CardDescription className="text-promptheos-muted-blue">
            {isLogin ? 'Sign in to continue creating' : 'Start your creative journey'}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-white/80 border-promptheos-gold/30 text-promptheos-charcoal placeholder:text-promptheos-muted-blue/60 focus:ring-promptheos-gold"
              />
            </div>
            
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-white/80 border-promptheos-gold/30 text-promptheos-charcoal placeholder:text-promptheos-muted-blue/60 focus:ring-promptheos-gold"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-promptheos-muted-blue hover:text-promptheos-charcoal"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            
            <Button
              type="submit"
              className="w-full gold-gradient text-promptheos-charcoal hover:gold-glow font-semibold"
              disabled={loading}
            >
              {loading ? 'Loading...' : (isLogin ? 'Sign In' : 'Create Account')}
            </Button>
          </form>
          
          <div className="mt-4 text-center">
            <Button
              onClick={createTestAccount}
              variant="outline"
              className="w-full mb-4"
              disabled={loading}
            >
              🧪 Create Test Account (Bypass Captcha)
            </Button>
          </div>
          
          <div className="mt-2 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-promptheos-gold hover:text-promptheos-gold-light text-sm"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
