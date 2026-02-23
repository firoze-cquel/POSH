import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Shield, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const userData = await login(email, password);
      toast.success('Welcome back!');
      navigate(userData.is_admin ? '/admin' : '/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="split-screen min-h-screen">
      {/* Left side - Form */}
      <div className="flex flex-col justify-center px-8 lg:px-16 py-12 bg-white">
        <div className="max-w-md w-full mx-auto">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-12">
            <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 font-['Outfit']">POSH Training</h1>
              <p className="text-sm text-slate-500">Compliance Portal</p>
            </div>
          </div>

          {/* Welcome text */}
          <div className="mb-8 animate-fadeIn">
            <h2 className="text-3xl font-bold text-slate-900 font-['Outfit'] mb-2">Welcome back</h2>
            <p className="text-slate-500">Enter your credentials to access your account</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6 animate-fadeIn stagger-1">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700 font-medium">Email address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="h-12 bg-slate-50 border-transparent focus:border-slate-300 focus:bg-white rounded-xl"
                data-testid="login-email-input"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-700 font-medium">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-12 bg-slate-50 border-transparent focus:border-slate-300 focus:bg-white rounded-xl pr-12"
                  data-testid="login-password-input"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  data-testid="toggle-password-visibility"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white rounded-full font-medium transition-all hover:scale-[1.02] active:scale-[0.98]"
              data-testid="login-submit-btn"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          {/* Register link */}
          <p className="mt-8 text-center text-slate-500 animate-fadeIn stagger-2">
            Don't have an account?{' '}
            <Link to="/register" className="text-emerald-600 font-medium hover:text-emerald-700" data-testid="register-link">
              Register here
            </Link>
          </p>

          {/* Admin setup link */}
          <p className="mt-4 text-center text-slate-400 text-sm animate-fadeIn stagger-3">
            <Link to="/admin-setup" className="hover:text-slate-600" data-testid="admin-setup-link">
              Admin Setup
            </Link>
          </p>
        </div>
      </div>

      {/* Right side - Image */}
      <div className="hidden lg:block relative overflow-hidden">
        <div className="absolute inset-0 bg-slate-900">
          <img
            src="https://images.unsplash.com/photo-1758691736975-9f7f643d178e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzh8MHwxfHNlYXJjaHwxfHxkaXZlcnNlJTIwY29ycG9yYXRlJTIwdGVhbSUyMG1lZXRpbmd8ZW58MHx8fHwxNzcxODI4MzkzfDA&ixlib=rb-4.1.0&q=85"
            alt="Corporate team meeting"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent"></div>
        </div>
        
        {/* Overlay content */}
        <div className="absolute bottom-0 left-0 right-0 p-12">
          <div className="max-w-lg">
            <h3 className="text-3xl font-bold text-white font-['Outfit'] mb-4">
              Creating Safe Workplaces Together
            </h3>
            <p className="text-slate-300 text-lg leading-relaxed">
              Empower your organization with comprehensive POSH training. Build awareness, ensure compliance, and foster a respectful work environment.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
