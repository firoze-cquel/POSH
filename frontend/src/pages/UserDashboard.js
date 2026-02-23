import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserLayout } from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { 
  BookOpen, 
  ClipboardCheck, 
  Award, 
  ChevronRight, 
  CheckCircle2,
  Clock,
  Target,
  TrendingUp
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const UserDashboard = () => {
  const { user, getAuthHeader } = useAuth();
  const [quiz, setQuiz] = useState(null);
  const [results, setResults] = useState([]);
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [quizRes, resultsRes, contentRes] = await Promise.all([
        axios.get(`${API}/user/quiz`, { headers: getAuthHeader() }),
        axios.get(`${API}/user/results`, { headers: getAuthHeader() }),
        axios.get(`${API}/user/content`, { headers: getAuthHeader() })
      ]);
      
      setQuiz(quizRes.data);
      setResults(resultsRes.data);
      setContent(contentRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRoleLabel = (role) => {
    const match = role?.match(/quiz_type_(\d+)/);
    if (match) return `Quiz Type ${match[1]}`;
    return role;
  };

  const bestResult = results.length > 0 
    ? results.reduce((best, r) => (r.percentage > (best?.percentage || 0) ? r : best), null)
    : null;

  const hasPassed = results.some(r => r.passed);
  const totalTopics = content.reduce((sum, menu) => sum + menu.topics.length, 0);

  if (loading) {
    return (
      <UserLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout>
      <div className="space-y-8" data-testid="user-dashboard">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 p-8 lg:p-10 animate-fadeIn">
          <div className="relative z-10">
            <p className="text-emerald-400 text-sm font-medium mb-2">Welcome back,</p>
            <h1 className="text-3xl lg:text-4xl font-bold text-white font-['Outfit'] mb-4">
              {user?.name}
            </h1>
            <p className="text-slate-300 max-w-xl mb-6">
              Continue your POSH compliance training journey. Complete the training materials and pass your quiz to earn your certificate.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/content">
                <Button className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-full px-6" data-testid="start-learning-btn">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Start Learning
                </Button>
              </Link>
              {quiz && (
                <Link to="/quiz">
                  <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20 rounded-full px-6" data-testid="take-quiz-btn">
                    <ClipboardCheck className="w-4 h-4 mr-2" />
                    Take Quiz
                  </Button>
                </Link>
              )}
            </div>
          </div>
          <div className="absolute top-0 right-0 w-1/2 h-full opacity-20">
            <img
              src="https://images.unsplash.com/photo-1541560052-5e137f229371?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzV8MHwxfHNlYXJjaHwxfHxidXNpbmVzcyUyMHByb2Zlc3Npb25hbCUyMHdvcmtpbmclMjBvbiUyMGxhcHRvcHxlbnwwfHx8fDE3NzE4MjgzOTd8MA&ixlib=rb-4.1.0&q=85"
              alt=""
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Stats Grid - Bento Style */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fadeIn stagger-1">
          {/* Role Card */}
          <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Target className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Your Role</p>
                  <p className="text-lg font-semibold text-slate-900">{getRoleLabel(user?.role)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Training Modules Card */}
          <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Training Topics</p>
                  <p className="text-lg font-semibold text-slate-900">{totalTopics} Topics</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quiz Status Card */}
          <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 ${hasPassed ? 'bg-emerald-100' : 'bg-orange-100'} rounded-xl flex items-center justify-center`}>
                  {hasPassed ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  ) : (
                    <Clock className="w-6 h-6 text-orange-600" />
                  )}
                </div>
                <div>
                  <p className="text-sm text-slate-500">Quiz Status</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {hasPassed ? 'Passed' : 'Pending'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Best Score Card */}
          <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Best Score</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {bestResult ? `${bestResult.percentage}%` : 'N/A'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn stagger-2">
          {/* Quiz Card - Takes 2 columns */}
          <Card className="lg:col-span-2 bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl overflow-hidden">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="flex items-center gap-2 font-['Outfit']">
                <ClipboardCheck className="w-5 h-5 text-emerald-600" />
                Your Assigned Quiz
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {quiz ? (
                <div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">{quiz.title}</h3>
                  <p className="text-slate-500 mb-4">{quiz.description}</p>
                  
                  <div className="flex flex-wrap gap-4 mb-6">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                      {quiz.questions?.length || 0} Questions
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      80% to Pass
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      Multiple Choice
                    </div>
                  </div>

                  {bestResult && (
                    <div className="mb-6 p-4 bg-slate-50 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-slate-600">Your Best Score</span>
                        <span className={`text-sm font-semibold ${bestResult.passed ? 'text-emerald-600' : 'text-orange-600'}`}>
                          {bestResult.percentage}%
                        </span>
                      </div>
                      <Progress value={bestResult.percentage} className="h-2" />
                    </div>
                  )}

                  <Link to="/quiz">
                    <Button className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white rounded-full px-8" data-testid="start-quiz-btn">
                      {results.length > 0 ? 'Retake Quiz' : 'Start Quiz'}
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ClipboardCheck className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="text-slate-500">No quiz assigned to your role yet.</p>
                  <p className="text-sm text-slate-400 mt-1">Contact your administrator.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Certificate Card */}
          <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="flex items-center gap-2 font-['Outfit']">
                <Award className="w-5 h-5 text-amber-500" />
                Certificate
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {hasPassed ? (
                <div className="text-center">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Award className="w-10 h-10 text-emerald-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">Congratulations!</h3>
                  <p className="text-slate-500 text-sm mb-4">You have passed the quiz and earned your certificate.</p>
                  <Link to="/results">
                    <Button className="w-full bg-emerald-500 hover:bg-emerald-600 text-white rounded-full" data-testid="view-certificate-btn">
                      View Certificate
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Award className="w-10 h-10 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">Not Available Yet</h3>
                  <p className="text-slate-500 text-sm mb-4">Pass the quiz with 80% or higher to earn your certificate.</p>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-xs text-slate-400">Required Score</p>
                    <p className="text-2xl font-bold text-slate-900">80%</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Training Content Preview */}
        {content.length > 0 && (
          <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl animate-fadeIn stagger-3">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="flex items-center justify-between font-['Outfit']">
                <span className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-purple-600" />
                  Training Modules
                </span>
                <Link to="/content">
                  <Button variant="ghost" size="sm" className="text-slate-600" data-testid="view-all-content-btn">
                    View All
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {content.slice(0, 3).map((menu, idx) => (
                  <Link key={menu.id} to={`/content/${menu.id}`}>
                    <div className="p-4 border border-slate-100 rounded-xl hover:border-emerald-200 hover:bg-emerald-50/50 transition-all group cursor-pointer">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-600 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-all">
                          {idx + 1}
                        </div>
                        <div>
                          <h4 className="font-medium text-slate-900 mb-1">{menu.title}</h4>
                          <p className="text-sm text-slate-500">{menu.topics.length} topics</p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </UserLayout>
  );
};

export default UserDashboard;
