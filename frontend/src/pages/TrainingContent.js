import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserLayout } from '../components/Layout';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { ScrollArea } from '../components/ui/scroll-area';
import { 
  BookOpen, 
  ChevronRight,
  ChevronLeft,
  Menu,
  X,
  CheckCircle2
} from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TrainingContent = () => {
  const { menuId } = useParams();
  const { getAuthHeader } = useAuth();
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMenu, setSelectedMenu] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [readTopics, setReadTopics] = useState(() => {
    const saved = localStorage.getItem('readTopics');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    fetchContent();
  }, []);

  useEffect(() => {
    if (content.length > 0 && !selectedMenu) {
      const menu = menuId ? content.find(m => m.id === menuId) : content[0];
      if (menu) {
        setSelectedMenu(menu);
        setSelectedTopic(menu.topics[0]);
      }
    }
  }, [content, menuId]);

  const fetchContent = async () => {
    try {
      const response = await axios.get(`${API}/user/content`, { headers: getAuthHeader() });
      setContent(response.data);
    } catch (error) {
      console.error('Error fetching content:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = (topicId) => {
    if (!readTopics.includes(topicId)) {
      const updated = [...readTopics, topicId];
      setReadTopics(updated);
      localStorage.setItem('readTopics', JSON.stringify(updated));
    }
  };

  const handleSelectTopic = (menu, topic) => {
    setSelectedMenu(menu);
    setSelectedTopic(topic);
    markAsRead(topic.id);
    setSidebarOpen(false);
  };

  const getProgress = () => {
    const total = content.reduce((sum, m) => sum + m.topics.length, 0);
    const read = readTopics.length;
    return total > 0 ? Math.round((read / total) * 100) : 0;
  };

  const navigateToNext = () => {
    if (!selectedMenu || !selectedTopic) return;
    
    const currentTopicIndex = selectedMenu.topics.findIndex(t => t.id === selectedTopic.id);
    
    if (currentTopicIndex < selectedMenu.topics.length - 1) {
      // Next topic in same menu
      const nextTopic = selectedMenu.topics[currentTopicIndex + 1];
      handleSelectTopic(selectedMenu, nextTopic);
    } else {
      // Next menu
      const currentMenuIndex = content.findIndex(m => m.id === selectedMenu.id);
      if (currentMenuIndex < content.length - 1) {
        const nextMenu = content[currentMenuIndex + 1];
        handleSelectTopic(nextMenu, nextMenu.topics[0]);
      }
    }
  };

  const navigateToPrev = () => {
    if (!selectedMenu || !selectedTopic) return;
    
    const currentTopicIndex = selectedMenu.topics.findIndex(t => t.id === selectedTopic.id);
    
    if (currentTopicIndex > 0) {
      // Previous topic in same menu
      const prevTopic = selectedMenu.topics[currentTopicIndex - 1];
      handleSelectTopic(selectedMenu, prevTopic);
    } else {
      // Previous menu
      const currentMenuIndex = content.findIndex(m => m.id === selectedMenu.id);
      if (currentMenuIndex > 0) {
        const prevMenu = content[currentMenuIndex - 1];
        handleSelectTopic(prevMenu, prevMenu.topics[prevMenu.topics.length - 1]);
      }
    }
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

  if (content.length === 0) {
    return (
      <UserLayout>
        <div className="text-center py-16" data-testid="no-content">
          <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-10 h-10 text-slate-400" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 font-['Outfit'] mb-2">No Training Content</h2>
          <p className="text-slate-500 mb-6">Training content hasn't been added yet.</p>
          <Link to="/dashboard">
            <Button className="rounded-full" data-testid="back-to-dashboard-btn">Back to Dashboard</Button>
          </Link>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout>
      <div className="flex gap-6" data-testid="training-content">
        {/* Sidebar - Desktop */}
        <aside className="hidden lg:block w-72 flex-shrink-0">
          <Card className="sticky top-24 bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900 font-['Outfit']">Training Modules</h3>
              <div className="mt-2">
                <div className="flex items-center justify-between text-sm text-slate-500 mb-1">
                  <span>Progress</span>
                  <span>{getProgress()}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${getProgress()}%` }}
                  ></div>
                </div>
              </div>
            </div>
            <ScrollArea className="h-[calc(100vh-280px)]">
              <div className="p-4 space-y-2">
                {content.map((menu) => (
                  <div key={menu.id} className="space-y-1">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 py-2">
                      {menu.title}
                    </p>
                    {menu.topics.map((topic) => (
                      <button
                        key={topic.id}
                        onClick={() => handleSelectTopic(menu, topic)}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm transition-all ${
                          selectedTopic?.id === topic.id
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                        data-testid={`topic-${topic.id}`}
                      >
                        {readTopics.includes(topic.id) ? (
                          <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
                            selectedTopic?.id === topic.id ? 'text-emerald-400' : 'text-emerald-500'
                          }`} />
                        ) : (
                          <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                            selectedTopic?.id === topic.id ? 'border-white/50' : 'border-slate-300'
                          }`}></div>
                        )}
                        <span className="truncate">{topic.title}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </Card>
        </aside>

        {/* Mobile Sidebar Toggle */}
        <button
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden fixed bottom-6 right-6 w-14 h-14 bg-slate-900 text-white rounded-full shadow-lg flex items-center justify-center z-40"
          data-testid="mobile-sidebar-toggle"
        >
          <Menu className="w-6 h-6" />
        </button>

        {/* Mobile Sidebar */}
        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50">
            <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)}></div>
            <div className="absolute right-0 top-0 bottom-0 w-80 bg-white p-4 overflow-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-900">Training Modules</h3>
                <button onClick={() => setSidebarOpen(false)} className="p-2">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2">
                {content.map((menu) => (
                  <div key={menu.id} className="space-y-1">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 py-2">
                      {menu.title}
                    </p>
                    {menu.topics.map((topic) => (
                      <button
                        key={topic.id}
                        onClick={() => handleSelectTopic(menu, topic)}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm transition-all ${
                          selectedTopic?.id === topic.id
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {readTopics.includes(topic.id) ? (
                          <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${
                            selectedTopic?.id === topic.id ? 'text-emerald-400' : 'text-emerald-500'
                          }`} />
                        ) : (
                          <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                            selectedTopic?.id === topic.id ? 'border-white/50' : 'border-slate-300'
                          }`}></div>
                        )}
                        <span className="truncate">{topic.title}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {selectedTopic ? (
            <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl">
              <CardContent className="p-8 lg:p-12">
                {/* Breadcrumb */}
                <div className="flex items-center gap-2 text-sm text-slate-500 mb-6">
                  <span>{selectedMenu?.title}</span>
                  <ChevronRight className="w-4 h-4" />
                  <span className="text-slate-900">{selectedTopic?.title}</span>
                </div>

                {/* Content */}
                <div className="content-reader" data-testid="content-display">
                  <h1>{selectedTopic?.title}</h1>
                  <div 
                    className="prose prose-slate max-w-none"
                    dangerouslySetInnerHTML={{ __html: selectedTopic?.content || '' }}
                  />
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-between mt-12 pt-6 border-t border-slate-100">
                  <Button
                    variant="outline"
                    onClick={navigateToPrev}
                    className="rounded-full"
                    disabled={content[0]?.topics[0]?.id === selectedTopic?.id}
                    data-testid="prev-topic-btn"
                  >
                    <ChevronLeft className="w-4 h-4 mr-2" />
                    Previous
                  </Button>
                  <Button
                    onClick={navigateToNext}
                    className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
                    disabled={content[content.length - 1]?.topics[content[content.length - 1]?.topics.length - 1]?.id === selectedTopic?.id}
                    data-testid="next-topic-btn"
                  >
                    Next
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="text-center py-16">
              <p className="text-slate-500">Select a topic to start reading</p>
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  );
};

export default TrainingContent;
