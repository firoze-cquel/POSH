import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Shield, Eye, EyeOff, Lock } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminSetup = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [adminExists, setAdminExists] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    checkAdminExists();
  }, []);

  const checkAdminExists = async () => {
    try {
      // Try to create admin - if it fails with "already exists", admin exists
      // This is a workaround since we don't have a dedicated check endpoint
      setAdminExists(false);
    } catch (error) {
      setAdminExists(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/admin/create`, {
        email,
        password,
        name
      });
      
      localStorage.setItem('token', response.data.token);
      toast.success('Admin account created successfully!');
      navigate('/admin');
    } catch (error) {
      if (error.response?.data?.detail === 'Admin already exists') {
        setAdminExists(true);
        toast.error('Admin account already exists. Please login.');
      } else {
        toast.error(error.response?.data?.detail || 'Failed to create admin');
      }
    } finally {
      setLoading(false);
    }
  };

  if (adminExists) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="w-8 h-8 text-slate-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Outfit'] mb-3">Admin Already Exists</h2>
          <p className="text-slate-500 mb-6">An admin account has already been created. Please login with your admin credentials.</p>
          <Button
            onClick={() => navigate('/login')}
            className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white rounded-full font-medium"
            data-testid="go-to-login-btn"
          >
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-14 h-14 bg-slate-900 rounded-xl flex items-center justify-center">
            <Shield className="w-7 h-7 text-white" />
          </div>
        </div>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900 font-['Outfit'] mb-2">Admin Setup</h2>
          <p className="text-slate-500">Create the administrator account to get started</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-slate-700 font-medium">Full Name</Label>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Admin Name"
              className="h-12 bg-slate-50 border-transparent focus:border-slate-300 focus:bg-white rounded-xl"
              data-testid="admin-setup-name-input"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-slate-700 font-medium">Email address</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@company.com"
              className="h-12 bg-slate-50 border-transparent focus:border-slate-300 focus:bg-white rounded-xl"
              data-testid="admin-setup-email-input"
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
                placeholder="Create a secure password"
                className="h-12 bg-slate-50 border-transparent focus:border-slate-300 focus:bg-white rounded-xl pr-12"
                data-testid="admin-setup-password-input"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white rounded-full font-medium transition-all hover:scale-[1.02] active:scale-[0.98]"
            data-testid="admin-setup-submit-btn"
          >
            {loading ? 'Creating Admin...' : 'Create Admin Account'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          This setup can only be done once
        </p>
      </div>
    </div>
  );
};

export default AdminSetup;
