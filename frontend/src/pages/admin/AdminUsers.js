import { useState, useEffect } from 'react';
import { AdminLayout } from '../../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { useAuth } from '../../context/AuthContext';
import { 
  UserPlus, 
  Trash2,
  Upload,
  CheckCircle2,
  Clock,
  Search
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminUsers = () => {
  const { getAuthHeader } = useAuth();
  const [importedUsers, setImportedUsers] = useState([]);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form state
  const [newUser, setNewUser] = useState({ email: '', name: '', role: '' });
  const [bulkUsers, setBulkUsers] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const [importedRes, registeredRes] = await Promise.all([
        axios.get(`${API}/admin/imported-users`, { headers: getAuthHeader() }),
        axios.get(`${API}/admin/registered-users`, { headers: getAuthHeader() })
      ]);
      setImportedUsers(importedRes.data);
      setRegisteredUsers(registeredRes.data);
    } catch (error) {
      toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async () => {
    if (!newUser.email || !newUser.name || !newUser.role) {
      toast.error('Please fill all fields');
      return;
    }

    try {
      await axios.post(`${API}/admin/import-users`, {
        users: [newUser]
      }, { headers: getAuthHeader() });
      
      toast.success('User imported successfully');
      setAddDialogOpen(false);
      setNewUser({ email: '', name: '', role: '' });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to import user');
    }
  };

  const handleBulkImport = async () => {
    try {
      const lines = bulkUsers.trim().split('\n');
      const users = lines.map(line => {
        const [email, name, role] = line.split(',').map(s => s.trim());
        return { email, name, role };
      }).filter(u => u.email && u.name && u.role);

      if (users.length === 0) {
        toast.error('No valid users found. Format: email,name,role');
        return;
      }

      const response = await axios.post(`${API}/admin/import-users`, { users }, {
        headers: getAuthHeader()
      });

      toast.success(`Imported ${response.data.imported_count} users`);
      if (response.data.errors.length > 0) {
        response.data.errors.forEach(err => toast.error(err));
      }
      
      setBulkDialogOpen(false);
      setBulkUsers('');
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to import users');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    try {
      await axios.delete(`${API}/admin/imported-users/${userId}`, {
        headers: getAuthHeader()
      });
      toast.success('User deleted');
      fetchUsers();
    } catch (error) {
      toast.error('Failed to delete user');
    }
  };

  const filteredUsers = importedUsers.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleLabel = (role) => {
    const match = role?.match(/quiz_type_(\d+)/);
    if (match) return `Type ${match[1]}`;
    return role;
  };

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
      <div className="space-y-6" data-testid="admin-users">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 font-['Outfit'] mb-2">User Management</h1>
            <p className="text-slate-500">Import and manage users for POSH training</p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setBulkDialogOpen(true)}
              variant="outline"
              className="rounded-full"
              data-testid="bulk-import-btn"
            >
              <Upload className="w-4 h-4 mr-2" />
              Bulk Import
            </Button>
            <Button
              onClick={() => setAddDialogOpen(true)}
              className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
              data-testid="add-user-btn"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Add User
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-12 rounded-xl"
            data-testid="search-users-input"
          />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-white border-slate-100 rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <UserPlus className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{importedUsers.length}</p>
                <p className="text-sm text-slate-500">Imported Users</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-100 rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{registeredUsers.length}</p>
                <p className="text-sm text-slate-500">Registered</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-slate-100 rounded-2xl">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {importedUsers.filter(u => !u.registered).length}
                </p>
                <p className="text-sm text-slate-500">Pending Registration</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Users Table */}
        <Card className="bg-white border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-2xl overflow-hidden">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="font-['Outfit']">Imported Users</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                      No users found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{getRoleLabel(user.role)}</Badge>
                      </TableCell>
                      <TableCell>
                        {user.registered ? (
                          <Badge className="bg-emerald-100 text-emerald-700">Registered</Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700">Pending</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteUser(user.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          data-testid={`delete-user-${user.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Add User Dialog */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-['Outfit']">Add New User</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input
                  placeholder="John Doe"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  data-testid="new-user-name-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  placeholder="john@company.com"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  data-testid="new-user-email-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Quiz Type (Role)</Label>
                <Select
                  value={newUser.role}
                  onValueChange={(value) => setNewUser({ ...newUser, role: value })}
                >
                  <SelectTrigger data-testid="new-user-role-select">
                    <SelectValue placeholder="Select quiz type" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                      <SelectItem key={num} value={`quiz_type_${num}`}>
                        Quiz Type {num}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAddUser} className="bg-slate-900 hover:bg-slate-800" data-testid="confirm-add-user-btn">
                Add User
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bulk Import Dialog */}
        <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-['Outfit']">Bulk Import Users</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-sm text-slate-500">
                Enter user data in CSV format (one user per line):<br/>
                <code className="bg-slate-100 px-2 py-1 rounded text-xs">email,name,role</code>
              </p>
              <textarea
                className="w-full h-48 p-3 border border-slate-200 rounded-xl text-sm font-mono"
                placeholder="john@company.com,John Doe,quiz_type_1
jane@company.com,Jane Smith,quiz_type_2"
                value={bulkUsers}
                onChange={(e) => setBulkUsers(e.target.value)}
                data-testid="bulk-import-textarea"
              />
              <p className="text-xs text-slate-400">
                Valid roles: quiz_type_1 to quiz_type_8
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBulkDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleBulkImport} className="bg-slate-900 hover:bg-slate-800" data-testid="confirm-bulk-import-btn">
                Import Users
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminUsers;
