import { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../components/ui/accordion';
import { useAuth } from '../../context/AuthContext';
import { 
  Plus, 
  Trash2,
  Edit2,
  ClipboardCheck,
  HelpCircle,
  CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminQuizzes = () => {
  const { getAuthHeader } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  
  // Dialogs
  const [quizDialogOpen, setQuizDialogOpen] = useState(false);
  const [questionDialogOpen, setQuestionDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [editingQuestion, setEditingQuestion] = useState(null);
  
  // Form states
  const [quizForm, setQuizForm] = useState({ quiz_type: '', title: '', description: '' });
  const [questionForm, setQuestionForm] = useState({
    question: '',
    options: ['', '', '', ''],
    correct_answer: 0
  });

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const response = await axios.get(`${API}/admin/quizzes`, { headers: getAuthHeader() });
      setQuizzes(response.data);
    } catch (error) {
      toast.error('Failed to fetch quizzes');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveQuiz = async () => {
    if (!quizForm.quiz_type || !quizForm.title) {
      toast.error('Please fill required fields');
      return;
    }

    try {
      if (editingQuiz) {
        await axios.put(`${API}/admin/quizzes/${editingQuiz.quiz_type}`, quizForm, {
          headers: getAuthHeader()
        });
        toast.success('Quiz updated');
      } else {
        await axios.post(`${API}/admin/quizzes`, quizForm, {
          headers: getAuthHeader()
        });
        toast.success('Quiz created');
      }
      
      setQuizDialogOpen(false);
      setEditingQuiz(null);
      setQuizForm({ quiz_type: '', title: '', description: '' });
      fetchQuizzes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save quiz');
    }
  };

  const handleDeleteQuiz = async (quizType) => {
    if (!window.confirm('Are you sure you want to delete this quiz and all its questions?')) return;

    try {
      await axios.delete(`${API}/admin/quizzes/${quizType}`, { headers: getAuthHeader() });
      toast.success('Quiz deleted');
      setSelectedQuiz(null);
      fetchQuizzes();
    } catch (error) {
      toast.error('Failed to delete quiz');
    }
  };

  const handleSaveQuestion = async () => {
    if (!questionForm.question || questionForm.options.some(o => !o)) {
      toast.error('Please fill all fields');
      return;
    }

    try {
      if (editingQuestion) {
        await axios.put(
          `${API}/admin/quizzes/${selectedQuiz.quiz_type}/questions/${editingQuestion.id}`,
          questionForm,
          { headers: getAuthHeader() }
        );
        toast.success('Question updated');
      } else {
        await axios.post(
          `${API}/admin/quizzes/${selectedQuiz.quiz_type}/questions`,
          questionForm,
          { headers: getAuthHeader() }
        );
        toast.success('Question added');
      }
      
      setQuestionDialogOpen(false);
      setEditingQuestion(null);
      setQuestionForm({ question: '', options: ['', '', '', ''], correct_answer: 0 });
      fetchQuizzes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save question');
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    if (!window.confirm('Delete this question?')) return;

    try {
      await axios.delete(
        `${API}/admin/quizzes/${selectedQuiz.quiz_type}/questions/${questionId}`,
        { headers: getAuthHeader() }
      );
      toast.success('Question deleted');
      fetchQuizzes();
    } catch (error) {
      toast.error('Failed to delete question');
    }
  };

  const openEditQuiz = (quiz) => {
    setEditingQuiz(quiz);
    setQuizForm({
      quiz_type: quiz.quiz_type,
      title: quiz.title,
      description: quiz.description
    });
    setQuizDialogOpen(true);
  };

  const openAddQuestion = () => {
    setEditingQuestion(null);
    setQuestionForm({ question: '', options: ['', '', '', ''], correct_answer: 0 });
    setQuestionDialogOpen(true);
  };

  const openEditQuestion = (question) => {
    setEditingQuestion(question);
    setQuestionForm({
      question: question.question,
      options: question.options,
      correct_answer: question.correct_answer
    });
    setQuestionDialogOpen(true);
  };

  // Update selected quiz when quizzes change
  useEffect(() => {
    if (selectedQuiz) {
      const updated = quizzes.find(q => q.quiz_type === selectedQuiz.quiz_type);
      setSelectedQuiz(updated || null);
    }
  }, [quizzes]);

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
      <div className="space-y-6" data-testid="admin-quizzes">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 font-['Outfit'] mb-2">Quiz Management</h1>
            <p className="text-slate-500">Create and manage quizzes for each role</p>
          </div>
          <Button
            onClick={() => {
              setEditingQuiz(null);
              setQuizForm({ quiz_type: '', title: '', description: '' });
              setQuizDialogOpen(true);
            }}
            className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
            data-testid="create-quiz-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Quiz
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quiz List */}
          <div className="lg:col-span-1 space-y-4">
            <h3 className="font-semibold text-slate-900">Quiz Types ({quizzes.length}/8)</h3>
            {quizzes.length === 0 ? (
              <Card className="bg-white border-slate-100 rounded-2xl">
                <CardContent className="p-6 text-center text-slate-500">
                  No quizzes created yet
                </CardContent>
              </Card>
            ) : (
              quizzes.map((quiz) => (
                <Card
                  key={quiz.quiz_type}
                  className={`bg-white border-slate-100 rounded-2xl cursor-pointer transition-all hover:shadow-md ${
                    selectedQuiz?.quiz_type === quiz.quiz_type ? 'ring-2 ring-slate-900' : ''
                  }`}
                  onClick={() => setSelectedQuiz(quiz)}
                  data-testid={`quiz-card-${quiz.quiz_type}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge className="mb-2">{quiz.quiz_type.replace('_', ' ').toUpperCase()}</Badge>
                        <h4 className="font-medium text-slate-900">{quiz.title}</h4>
                        <p className="text-sm text-slate-500 mt-1">
                          {quiz.questions?.length || 0} questions
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => { e.stopPropagation(); openEditQuiz(quiz); }}
                          data-testid={`edit-quiz-${quiz.quiz_type}`}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => { e.stopPropagation(); handleDeleteQuiz(quiz.quiz_type); }}
                          className="text-red-600 hover:text-red-700"
                          data-testid={`delete-quiz-${quiz.quiz_type}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Questions Panel */}
          <div className="lg:col-span-2">
            {selectedQuiz ? (
              <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl">
                <CardHeader className="border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="font-['Outfit']">{selectedQuiz.title}</CardTitle>
                      <p className="text-sm text-slate-500 mt-1">{selectedQuiz.description}</p>
                    </div>
                    <Button
                      onClick={openAddQuestion}
                      className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-full"
                      data-testid="add-question-btn"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Question
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  {selectedQuiz.questions?.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">
                      <HelpCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                      <p>No questions added yet</p>
                    </div>
                  ) : (
                    <Accordion type="single" collapsible className="space-y-2">
                      {selectedQuiz.questions?.map((question, idx) => (
                        <AccordionItem
                          key={question.id}
                          value={question.id}
                          className="border border-slate-100 rounded-xl overflow-hidden"
                        >
                          <AccordionTrigger className="px-4 py-3 hover:bg-slate-50">
                            <span className="flex items-center gap-2 text-left">
                              <span className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-sm font-medium text-slate-600">
                                {idx + 1}
                              </span>
                              <span className="text-slate-700">{question.question}</span>
                            </span>
                          </AccordionTrigger>
                          <AccordionContent className="px-4 pb-4">
                            <div className="space-y-2 mb-4">
                              {question.options.map((option, optIdx) => (
                                <div
                                  key={optIdx}
                                  className={`p-3 rounded-lg flex items-center gap-2 ${
                                    optIdx === question.correct_answer
                                      ? 'bg-emerald-50 border border-emerald-200'
                                      : 'bg-slate-50'
                                  }`}
                                >
                                  {optIdx === question.correct_answer && (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  )}
                                  <span className="font-medium text-slate-600 mr-2">
                                    {String.fromCharCode(65 + optIdx)}.
                                  </span>
                                  {option}
                                </div>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditQuestion(question)}
                                data-testid={`edit-question-${question.id}`}
                              >
                                <Edit2 className="w-3 h-3 mr-1" />
                                Edit
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteQuestion(question.id)}
                                className="text-red-600 hover:text-red-700"
                                data-testid={`delete-question-${question.id}`}
                              >
                                <Trash2 className="w-3 h-3 mr-1" />
                                Delete
                              </Button>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-white border-slate-100 rounded-2xl">
                <CardContent className="p-12 text-center">
                  <ClipboardCheck className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                  <p className="text-slate-500">Select a quiz to manage questions</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Quiz Dialog */}
        <Dialog open={quizDialogOpen} onOpenChange={setQuizDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-['Outfit']">
                {editingQuiz ? 'Edit Quiz' : 'Create Quiz'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Quiz Type</Label>
                <Select
                  value={quizForm.quiz_type}
                  onValueChange={(value) => setQuizForm({ ...quizForm, quiz_type: value })}
                  disabled={!!editingQuiz}
                >
                  <SelectTrigger data-testid="quiz-type-select">
                    <SelectValue placeholder="Select quiz type" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => {
                      const type = `quiz_type_${num}`;
                      const exists = quizzes.some(q => q.quiz_type === type);
                      return (
                        <SelectItem 
                          key={num} 
                          value={type}
                          disabled={exists && editingQuiz?.quiz_type !== type}
                        >
                          Quiz Type {num} {exists ? '(exists)' : ''}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  placeholder="e.g., POSH Training for Managers"
                  value={quizForm.title}
                  onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
                  data-testid="quiz-title-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  placeholder="Brief description of the quiz"
                  value={quizForm.description}
                  onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })}
                  data-testid="quiz-description-input"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setQuizDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveQuiz} className="bg-slate-900 hover:bg-slate-800" data-testid="save-quiz-btn">
                {editingQuiz ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Question Dialog */}
        <Dialog open={questionDialogOpen} onOpenChange={setQuestionDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-['Outfit']">
                {editingQuestion ? 'Edit Question' : 'Add Question'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Question</Label>
                <Textarea
                  placeholder="Enter your question"
                  value={questionForm.question}
                  onChange={(e) => setQuestionForm({ ...questionForm, question: e.target.value })}
                  data-testid="question-text-input"
                />
              </div>
              
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="space-y-2">
                  <Label className="flex items-center gap-2">
                    Option {String.fromCharCode(65 + idx)}
                    {questionForm.correct_answer === idx && (
                      <Badge className="bg-emerald-100 text-emerald-700 text-xs">Correct</Badge>
                    )}
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                      value={questionForm.options[idx]}
                      onChange={(e) => {
                        const newOptions = [...questionForm.options];
                        newOptions[idx] = e.target.value;
                        setQuestionForm({ ...questionForm, options: newOptions });
                      }}
                      data-testid={`option-${idx}-input`}
                    />
                    <Button
                      type="button"
                      variant={questionForm.correct_answer === idx ? "default" : "outline"}
                      size="icon"
                      onClick={() => setQuestionForm({ ...questionForm, correct_answer: idx })}
                      className={questionForm.correct_answer === idx ? "bg-emerald-500 hover:bg-emerald-600" : ""}
                      data-testid={`correct-answer-${idx}`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setQuestionDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveQuestion} className="bg-slate-900 hover:bg-slate-800" data-testid="save-question-btn">
                {editingQuestion ? 'Update' : 'Add'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminQuizzes;
