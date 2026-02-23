import { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { useAuth } from '../../context/AuthContext';
import { 
  Award, 
  CheckCircle2,
  XCircle,
  Search,
  TrendingUp
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminResults = () => {
  const { getAuthHeader } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    try {
      const response = await axios.get(`${API}/admin/user-results`, { headers: getAuthHeader() });
      setResults(response.data);
    } catch (error) {
      console.error('Error fetching results:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredResults = results.filter(r =>
    r.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.user_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.quiz_title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const passedCount = results.filter(r => r.passed).length;
  const avgScore = results.length > 0 
    ? Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length)
    : 0;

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
      <div className="space-y-6" data-testid="admin-results">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 font-['Outfit'] mb-2">Quiz Results</h1>
          <p className="text-slate-500">View all user quiz attempts and scores</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-white border-slate-100 rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Award className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{results.length}</p>
                <p className="text-sm text-slate-500">Total Attempts</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-100 rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{passedCount}</p>
                <p className="text-sm text-slate-500">Passed</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-100 rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{results.length - passedCount}</p>
                <p className="text-sm text-slate-500">Failed</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-100 rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{avgScore}%</p>
                <p className="text-sm text-slate-500">Average Score</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search by name, email, or quiz..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-12 rounded-xl"
            data-testid="search-results-input"
          />
        </div>

        {/* Results Table */}
        <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="font-['Outfit']">All Results</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {filteredResults.length === 0 ? (
              <div className="p-12 text-center">
                <Award className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-slate-500">No results found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Quiz</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredResults.sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at)).map((result) => (
                    <TableRow key={result.id} data-testid={`result-row-${result.id}`}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{result.user_name}</p>
                          <p className="text-sm text-slate-500">{result.user_email}</p>
                        </div>
                      </TableCell>
                      <TableCell>{result.quiz_title}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className={`text-lg font-bold ${result.passed ? 'text-emerald-600' : 'text-red-600'}`}>
                            {result.percentage}%
                          </span>
                          <span className="text-sm text-slate-400">
                            ({result.score}/{result.total_questions})
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {result.passed ? (
                          <Badge className="bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Passed
                          </Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-700">
                            <XCircle className="w-3 h-3 mr-1" />
                            Failed
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-500 text-sm">
                        {formatDate(result.completed_at)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminResults;
