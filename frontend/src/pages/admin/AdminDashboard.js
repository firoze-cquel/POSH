import { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { useAuth } from '../../context/AuthContext';
import { 
  Users, 
  ClipboardCheck, 
  FileText, 
  Award,
  TrendingUp,
  UserCheck,
  UserPlus
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminDashboard = () => {
  const { getAuthHeader } = useAuth();
  const [stats, setStats] = useState({
    importedUsers: 0,
    registeredUsers: 0,
    quizzes: 0,
    results: 0,
    passRate: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [importedRes, registeredRes, quizzesRes, resultsRes] = await Promise.all([
        axios.get(`${API}/admin/imported-users`, { headers: getAuthHeader() }),
        axios.get(`${API}/admin/registered-users`, { headers: getAuthHeader() }),
        axios.get(`${API}/admin/quizzes`, { headers: getAuthHeader() }),
        axios.get(`${API}/admin/user-results`, { headers: getAuthHeader() })
      ]);

      const results = resultsRes.data;
      const passedResults = results.filter(r => r.passed);
      const passRate = results.length > 0 ? Math.round((passedResults.length / results.length) * 100) : 0;

      setStats({
        importedUsers: importedRes.data.length,
        registeredUsers: registeredRes.data.length,
        quizzes: quizzesRes.data.length,
        results: results.length,
        passRate
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Imported Users',
      value: stats.importedUsers,
      icon: UserPlus,
      color: 'bg-blue-100 text-blue-600',
      description: 'Total users imported'
    },
    {
      title: 'Registered Users',
      value: stats.registeredUsers,
      icon: UserCheck,
      color: 'bg-emerald-100 text-emerald-600',
      description: 'Users who registered'
    },
    {
      title: 'Quiz Types',
      value: stats.quizzes,
      icon: ClipboardCheck,
      color: 'bg-purple-100 text-purple-600',
      description: 'Active quizzes'
    },
    {
      title: 'Quiz Attempts',
      value: stats.results,
      icon: FileText,
      color: 'bg-amber-100 text-amber-600',
      description: 'Total quiz submissions'
    },
    {
      title: 'Pass Rate',
      value: `${stats.passRate}%`,
      icon: TrendingUp,
      color: 'bg-green-100 text-green-600',
      description: 'Overall pass rate'
    },
    {
      title: 'Certificates Issued',
      value: stats.results > 0 ? Math.round(stats.results * stats.passRate / 100) : 0,
      icon: Award,
      color: 'bg-orange-100 text-orange-600',
      description: 'Successful completions'
    }
  ];

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-8" data-testid="admin-dashboard">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 font-['Outfit'] mb-2">Dashboard</h1>
          <p className="text-slate-500">Overview of your POSH training portal</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {statCards.map((stat, idx) => (
            <Card 
              key={stat.title}
              className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl animate-fadeIn"
              style={{ animationDelay: `${idx * 0.1}s` }}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">{stat.title}</p>
                    <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
                    <p className="text-xs text-slate-400 mt-1">{stat.description}</p>
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.color}`}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <Card className="bg-slate-900 text-white rounded-2xl overflow-hidden">
          <CardContent className="p-8">
            <h2 className="text-xl font-bold mb-6 font-['Outfit']">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <a 
                href="/admin/users"
                className="p-4 bg-white/10 rounded-xl hover:bg-white/20 transition-all text-center"
                data-testid="quick-action-users"
              >
                <Users className="w-8 h-8 mx-auto mb-2 text-blue-400" />
                <p className="font-medium">Manage Users</p>
              </a>
              <a 
                href="/admin/quizzes"
                className="p-4 bg-white/10 rounded-xl hover:bg-white/20 transition-all text-center"
                data-testid="quick-action-quizzes"
              >
                <ClipboardCheck className="w-8 h-8 mx-auto mb-2 text-purple-400" />
                <p className="font-medium">Manage Quizzes</p>
              </a>
              <a 
                href="/admin/content"
                className="p-4 bg-white/10 rounded-xl hover:bg-white/20 transition-all text-center"
                data-testid="quick-action-content"
              >
                <FileText className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
                <p className="font-medium">Manage Content</p>
              </a>
              <a 
                href="/admin/results"
                className="p-4 bg-white/10 rounded-xl hover:bg-white/20 transition-all text-center"
                data-testid="quick-action-results"
              >
                <Award className="w-8 h-8 mx-auto mb-2 text-amber-400" />
                <p className="font-medium">View Results</p>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
