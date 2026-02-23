import { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';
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
  Plus, 
  Trash2,
  Edit2,
  FileText,
  FolderOpen
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminContent = () => {
  const { getAuthHeader } = useAuth();
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContent, setEditingContent] = useState(null);
  
  const [form, setForm] = useState({
    menu_id: '',
    menu_title: '',
    topic_id: '',
    topic_title: '',
    content: '',
    order: 0
  });

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    try {
      const response = await axios.get(`${API}/admin/content`, { headers: getAuthHeader() });
      setContent(response.data);
    } catch (error) {
      toast.error('Failed to fetch content');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!form.menu_id || !form.menu_title || !form.topic_id || !form.topic_title || !form.content) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      if (editingContent) {
        await axios.put(`${API}/admin/content/${editingContent.id}`, form, {
          headers: getAuthHeader()
        });
        toast.success('Content updated');
      } else {
        await axios.post(`${API}/admin/content`, form, {
          headers: getAuthHeader()
        });
        toast.success('Content created');
      }
      
      setDialogOpen(false);
      setEditingContent(null);
      resetForm();
      fetchContent();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save content');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this content?')) return;

    try {
      await axios.delete(`${API}/admin/content/${id}`, { headers: getAuthHeader() });
      toast.success('Content deleted');
      fetchContent();
    } catch (error) {
      toast.error('Failed to delete content');
    }
  };

  const openEdit = (item) => {
    setEditingContent(item);
    setForm({
      menu_id: item.menu_id,
      menu_title: item.menu_title,
      topic_id: item.topic_id,
      topic_title: item.topic_title,
      content: item.content,
      order: item.order
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setForm({
      menu_id: '',
      menu_title: '',
      topic_id: '',
      topic_title: '',
      content: '',
      order: 0
    });
  };

  const openAdd = () => {
    setEditingContent(null);
    resetForm();
    setDialogOpen(true);
  };

  // Group content by menu
  const groupedContent = content.reduce((acc, item) => {
    if (!acc[item.menu_id]) {
      acc[item.menu_id] = {
        menu_id: item.menu_id,
        menu_title: item.menu_title,
        topics: []
      };
    }
    acc[item.menu_id].topics.push(item);
    return acc;
  }, {});

  // Predefined POSH content structure suggestions
  const menuSuggestions = [
    { id: 'intro', title: 'Introduction to POSH' },
    { id: 'laws', title: 'Laws & Regulations' },
    { id: 'behavior', title: 'Workplace Behavior' },
    { id: 'harassment', title: 'Understanding Harassment' },
    { id: 'reporting', title: 'Reporting Procedures' },
    { id: 'prevention', title: 'Prevention Strategies' },
    { id: 'icc', title: 'Internal Complaints Committee' },
    { id: 'case-studies', title: 'Case Studies' }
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
      <div className="space-y-6" data-testid="admin-content">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 font-['Outfit'] mb-2">Content Management</h1>
            <p className="text-slate-500">Create and manage training content</p>
          </div>
          <Button
            onClick={openAdd}
            className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
            data-testid="add-content-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Content
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="bg-white border-slate-100 rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <FolderOpen className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{Object.keys(groupedContent).length}</p>
                <p className="text-sm text-slate-500">Menu Categories</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-100 rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{content.length}</p>
                <p className="text-sm text-slate-500">Total Topics</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Content Table */}
        <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="font-['Outfit']">Training Content</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {content.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-slate-500 mb-4">No content created yet</p>
                <Button onClick={openAdd} className="rounded-full" data-testid="create-first-content-btn">
                  Create First Content
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Menu</TableHead>
                    <TableHead>Topic</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {content.sort((a, b) => a.order - b.order).map((item) => (
                    <TableRow key={item.id} data-testid={`content-row-${item.id}`}>
                      <TableCell className="font-mono text-sm">{item.order}</TableCell>
                      <TableCell className="font-medium">{item.menu_title}</TableCell>
                      <TableCell>{item.topic_title}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(item)}
                            data-testid={`edit-content-${item.id}`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(item.id)}
                            className="text-red-600 hover:text-red-700"
                            data-testid={`delete-content-${item.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Content Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-['Outfit']">
                {editingContent ? 'Edit Content' : 'Add Content'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Menu ID</Label>
                  <Input
                    placeholder="e.g., intro"
                    value={form.menu_id}
                    onChange={(e) => setForm({ ...form, menu_id: e.target.value })}
                    data-testid="menu-id-input"
                  />
                  <p className="text-xs text-slate-400">Suggestions: {menuSuggestions.map(m => m.id).join(', ')}</p>
                </div>
                <div className="space-y-2">
                  <Label>Menu Title</Label>
                  <Input
                    placeholder="e.g., Introduction to POSH"
                    value={form.menu_title}
                    onChange={(e) => setForm({ ...form, menu_title: e.target.value })}
                    data-testid="menu-title-input"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Topic ID</Label>
                  <Input
                    placeholder="e.g., what-is-posh"
                    value={form.topic_id}
                    onChange={(e) => setForm({ ...form, topic_id: e.target.value })}
                    data-testid="topic-id-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Topic Title</Label>
                  <Input
                    placeholder="e.g., What is POSH?"
                    value={form.topic_title}
                    onChange={(e) => setForm({ ...form, topic_title: e.target.value })}
                    data-testid="topic-title-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Display Order</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: parseInt(e.target.value) || 0 })}
                  data-testid="order-input"
                />
              </div>

              <div className="space-y-2">
                <Label>Content (HTML supported)</Label>
                <Textarea
                  placeholder="Enter content here. You can use HTML tags like <h2>, <p>, <ul>, <li>, <strong>, etc."
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="min-h-[200px] font-mono text-sm"
                  data-testid="content-input"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} className="bg-slate-900 hover:bg-slate-800" data-testid="save-content-btn">
                {editingContent ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminContent;
