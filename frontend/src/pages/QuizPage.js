import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserLayout } from '../components/Layout';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { 
  ClipboardCheck, 
  ChevronRight,
  ChevronLeft,
  Clock,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const QuizPage = () => {
  const { getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [quizStarted, setQuizStarted] = useState(false);

  useEffect(() => {
    fetchQuiz();
  }, []);

  const fetchQuiz = async () => {
    try {
      const response = await axios.get(`${API}/user/quiz`, { headers: getAuthHeader() });
      setQuiz(response.data);
    } catch (error) {
      console.error('Error fetching quiz:', error);
      toast.error('Failed to load quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = (questionId, answerIndex) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));
  };

  const handleSubmit = async () => {
    const unanswered = quiz.questions.filter(q => answers[q.id] === undefined);
    if (unanswered.length > 0) {
      toast.error(`Please answer all questions. ${unanswered.length} unanswered.`);
      return;
    }

    setSubmitting(true);
    try {
      const submissionData = {
        quiz_type: quiz.quiz_type,
        answers: Object.entries(answers).map(([questionId, selectedAnswer]) => ({
          question_id: questionId,
          selected_answer: selectedAnswer
        }))
      };

      const response = await axios.post(`${API}/user/quiz/submit`, submissionData, {
        headers: getAuthHeader()
      });

      toast.success(response.data.passed ? 'Congratulations! You passed!' : 'Quiz submitted');
      navigate('/results');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const progress = quiz?.questions ? 
    Math.round((Object.keys(answers).length / quiz.questions.length) * 100) : 0;

  if (loading) {
    return (
      <UserLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
        </div>
      </UserLayout>
    );
  }

  if (!quiz) {
    return (
      <UserLayout>
        <div className="text-center py-16" data-testid="no-quiz">
          <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <ClipboardCheck className="w-10 h-10 text-slate-400" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Outfit'] mb-2">No Quiz Available</h2>
          <p className="text-slate-500 mb-6">No quiz has been assigned to your role yet.</p>
          <Link to="/dashboard">
            <Button className="rounded-full" data-testid="back-to-dashboard-btn">Back to Dashboard</Button>
          </Link>
        </div>
      </UserLayout>
    );
  }

  if (!quizStarted) {
    return (
      <UserLayout>
        <div className="max-w-2xl mx-auto" data-testid="quiz-intro">
          <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl overflow-hidden">
            <div className="bg-slate-900 p-8 text-center">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <ClipboardCheck className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-white font-['Outfit'] mb-2">{quiz.title}</h1>
              <p className="text-slate-300">{quiz.description}</p>
            </div>
            <CardContent className="p-8">
              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <ClipboardCheck className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">{quiz.questions?.length || 0} Questions</p>
                    <p className="text-sm text-slate-500">Multiple choice format</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">80% to Pass</p>
                    <p className="text-sm text-slate-500">You need at least {Math.ceil((quiz.questions?.length || 0) * 0.8)} correct answers</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-xl">
                  <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                    <AlertCircle className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">No Time Limit</p>
                    <p className="text-sm text-slate-500">Take your time to answer carefully</p>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => setQuizStarted(true)}
                className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white rounded-full font-medium"
                data-testid="start-quiz-btn"
              >
                Start Quiz
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </UserLayout>
    );
  }

  const question = quiz.questions[currentQuestion];
  const isLastQuestion = currentQuestion === quiz.questions.length - 1;

  return (
    <UserLayout>
      <div className="max-w-3xl mx-auto quiz-container" data-testid="quiz-page">
        {/* Progress Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-600">
              Question {currentQuestion + 1} of {quiz.questions.length}
            </span>
            <span className="text-sm font-medium text-emerald-600">
              {Object.keys(answers).length} answered
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Question Card */}
        <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl mb-6">
          <CardContent className="p-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-6" data-testid="question-text">
              {question.question}
            </h2>

            <div className="space-y-3">
              {question.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectAnswer(question.id, idx)}
                  className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                    answers[question.id] === idx
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 hover:border-emerald-300 hover:bg-slate-50'
                  }`}
                  data-testid={`option-${idx}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      answers[question.id] === idx
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {String.fromCharCode(65 + idx)}
                    </div>
                    <span className="text-slate-700">{option}</span>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentQuestion(prev => prev - 1)}
            disabled={currentQuestion === 0}
            className="rounded-full"
            data-testid="prev-question-btn"
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>

          {isLastQuestion ? (
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-full px-8"
              data-testid="submit-quiz-btn"
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </Button>
          ) : (
            <Button
              onClick={() => setCurrentQuestion(prev => prev + 1)}
              className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
              data-testid="next-question-btn"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>

        {/* Question Navigator */}
        <Card className="mt-6 bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl">
          <CardContent className="p-6">
            <p className="text-sm font-medium text-slate-600 mb-3">Question Navigator</p>
            <div className="flex flex-wrap gap-2">
              {quiz.questions.map((q, idx) => (
                <button
                  key={q.id}
                  onClick={() => setCurrentQuestion(idx)}
                  className={`w-10 h-10 rounded-lg text-sm font-medium transition-all ${
                    idx === currentQuestion
                      ? 'bg-slate-900 text-white'
                      : answers[q.id] !== undefined
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                  data-testid={`nav-question-${idx}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </UserLayout>
  );
};

export default QuizPage;
