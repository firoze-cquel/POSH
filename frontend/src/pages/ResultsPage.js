import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserLayout } from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Award, 
  CheckCircle2, 
  XCircle,
  Calendar,
  Target,
  Download
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ResultsPage = () => {
  const { getAuthHeader } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    try {
      const response = await axios.get(`${API}/user/results`, { headers: getAuthHeader() });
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
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <UserLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
        </div>
      </UserLayout>
    );
  }

  if (results.length === 0) {
    return (
      <UserLayout>
        <div className="text-center py-16" data-testid="no-results">
          <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Award className="w-10 h-10 text-slate-400" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Outfit'] mb-2">No Results Yet</h2>
          <p className="text-slate-500 mb-6">Complete a quiz to see your results here.</p>
          <Link to="/quiz">
            <Button className="rounded-full" data-testid="take-quiz-btn">Take Quiz</Button>
          </Link>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout>
      <div className="space-y-8" data-testid="results-page">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 font-['Outfit'] mb-2">Quiz Results</h1>
          <p className="text-slate-500">View your quiz attempts and download certificates</p>
        </div>

        {/* Results List */}
        <div className="space-y-4">
          {results.map((result, idx) => (
            <Card 
              key={result.id} 
              className={`bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl overflow-hidden animate-fadeIn`}
              style={{ animationDelay: `${idx * 0.1}s` }}
              data-testid={`result-card-${result.id}`}
            >
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  {/* Left - Info */}
                  <div className="flex items-start gap-4">
                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                      result.passed ? 'bg-emerald-100' : 'bg-red-100'
                    }`}>
                      {result.passed ? (
                        <CheckCircle2 className="w-7 h-7 text-emerald-600" />
                      ) : (
                        <XCircle className="w-7 h-7 text-red-600" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-semibold text-slate-900">{result.quiz_title}</h3>
                        <Badge className={result.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}>
                          {result.passed ? 'Passed' : 'Failed'}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(result.completed_at)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Target className="w-4 h-4" />
                          {result.score}/{result.total_questions} correct
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right - Score & Actions */}
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <p className={`text-3xl font-bold ${
                        result.passed ? 'text-emerald-600' : 'text-red-600'
                      }`}>
                        {result.percentage}%
                      </p>
                      <p className="text-xs text-slate-500">Score</p>
                    </div>
                    
                    {result.passed && (
                      <Link to={`/certificate/${result.id}`}>
                        <Button className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-full" data-testid={`view-cert-${result.id}`}>
                          <Award className="w-4 h-4 mr-2" />
                          View Certificate
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Summary Card */}
        <Card className="bg-slate-900 text-white rounded-2xl overflow-hidden">
          <CardContent className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <p className="text-4xl font-bold text-white mb-1">{results.length}</p>
                <p className="text-slate-400">Total Attempts</p>
              </div>
              <div className="text-center">
                <p className="text-4xl font-bold text-emerald-400 mb-1">
                  {results.filter(r => r.passed).length}
                </p>
                <p className="text-slate-400">Passed</p>
              </div>
              <div className="text-center">
                <p className="text-4xl font-bold text-white mb-1">
                  {results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length) : 0}%
                </p>
                <p className="text-slate-400">Average Score</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </UserLayout>
  );
};

export default ResultsPage;
