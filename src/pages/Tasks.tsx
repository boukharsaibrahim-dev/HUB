import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy, where } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Task, Project } from '../types';
import { 
  CheckSquare, 
  Plus, 
  Search, 
  Trash2, 
  Edit2,
  X,
  Calendar,
  User as UserIcon,
  FolderKanban,
  Clock,
  CheckCircle2,
  Circle,
  MoreVertical
} from 'lucide-react';
import { formatDate, cn } from '../lib/utils';

interface Props {
  user: User;
}

export default function Tasks({ user }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [employees, setEmployees] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formData, setFormData] = useState({
    projectId: '',
    name: '',
    assignedTo: '',
    status: 'To Do' as Task['status'],
    deadline: '',
  });

  useEffect(() => {
    const tasksRef = collection(db, 'tasks');
    const q = query(tasksRef, orderBy('createdAt', 'desc'));
    
    const unsubTasks = onSnapshot(q, (snap) => {
      setTasks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
      setLoading(false);
    });

    const unsubProjects = onSnapshot(collection(db, 'projects'), (snap) => {
      setProjects(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
    });

    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setEmployees(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as User)));
    });

    return () => {
      unsubTasks();
      unsubProjects();
      unsubUsers();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTask) {
        await updateDoc(doc(db, 'tasks', editingTask.id), formData);
      } else {
        await addDoc(collection(db, 'tasks'), {
          ...formData,
          id: '',
          createdAt: new Date().toISOString()
        });
      }
      setShowModal(false);
      setEditingTask(null);
      setFormData({ 
        projectId: '', 
        name: '', 
        assignedTo: '', 
        status: 'To Do',
        deadline: ''
      });
    } catch (error) {
      console.error('Error saving task:', error);
    }
  };

  const handleToggleStatus = async (task: Task) => {
    const nextStatus: Task['status'] = 
      task.status === 'To Do' ? 'In Progress' : 
      task.status === 'In Progress' ? 'Done' : 'To Do';
    
    try {
      await updateDoc(doc(db, 'tasks', task.id), { status: nextStatus });
    } catch (error) {
      console.error('Error updating task status:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (user.role !== 'admin') return;
    if (window.confirm('Supprimer cette tâche ?')) {
      try {
        await deleteDoc(doc(db, 'tasks', id));
      } catch (error) {
        console.error('Error deleting task:', error);
      }
    }
  };

  const filteredTasks = tasks.filter(task => 
    task.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getProjectName = (id: string) => projects.find(p => p.id === id)?.name || 'Inconnu';
  const getEmployeeName = (id: string) => {
    const emp = employees.find(e => e.id === id);
    return emp ? `${emp.prenom} ${emp.nom}` : 'Non assigné';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tâches</h1>
          <p className="text-gray-500 mt-1">Gérez vos tâches quotidiennes et assignations.</p>
        </div>
        <button 
          onClick={() => {
            setEditingTask(null);
            setFormData({ 
              projectId: '', 
              name: '', 
              assignedTo: '', 
              status: 'To Do',
              deadline: ''
            });
            setShowModal(true);
          }}
          className="flex items-center gap-2 bg-blue-600 px-6 py-3 rounded-2xl text-sm font-bold text-white hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
        >
          <Plus className="w-5 h-5" />
          Nouvelle tâche
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {['To Do', 'In Progress', 'Done'].map((status) => {
          const statusTasks = filteredTasks.filter(t => t.status === status);
          return (
            <div key={status} className="flex flex-col h-full min-h-[500px]">
              <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-gray-900">{status}</h3>
                  <span className="bg-gray-100 text-gray-500 text-xs px-2 py-0.5 rounded-full font-bold">
                    {statusTasks.length}
                  </span>
                </div>
                <button className="p-1 text-gray-400 hover:text-gray-600">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 space-y-4 bg-gray-100/50 p-4 rounded-3xl border border-gray-100">
                {statusTasks.map((task) => (
                  <div 
                    key={task.id} 
                    className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all group cursor-pointer"
                    onClick={() => handleToggleStatus(task)}
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div className={cn(
                        "mt-1 transition-colors",
                        task.status === 'Done' ? 'text-green-500' : 'text-gray-300 group-hover:text-blue-400'
                      )}>
                        {task.status === 'Done' ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                      </div>
                      <div className="flex-1">
                        <h4 className={cn(
                          "font-bold text-gray-900 transition-all",
                          task.status === 'Done' && "line-through text-gray-400"
                        )}>
                          {task.name}
                        </h4>
                        <div className="flex items-center gap-1 text-[10px] text-blue-600 font-bold uppercase mt-1">
                          <FolderKanban className="w-3 h-3" />
                          {getProjectName(task.projectId)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden">
                          <UserIcon className="w-3 h-3 text-gray-400" />
                        </div>
                        <span className="text-xs text-gray-500">{getEmployeeName(task.assignedTo)}</span>
                      </div>
                      <div className={cn(
                        "flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg",
                        new Date(task.deadline) < new Date() && task.status !== 'Done' 
                          ? "bg-red-50 text-red-600" 
                          : "bg-gray-50 text-gray-500"
                      )}>
                        <Clock className="w-3 h-3" />
                        {formatDate(task.deadline)}
                      </div>
                    </div>

                    {user.role === 'admin' && (
                      <div className="flex justify-end gap-2 mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTask(task);
                            setFormData({
                              projectId: task.projectId,
                              name: task.name,
                              assignedTo: task.assignedTo,
                              status: task.status,
                              deadline: task.deadline,
                            });
                            setShowModal(true);
                          }}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(task.id);
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {statusTasks.length === 0 && (
                  <div className="py-10 text-center text-gray-400 text-sm">
                    Aucune tâche
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-8 relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setShowModal(false)}
              className="absolute right-6 top-6 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
            >
              <X className="w-6 h-6" />
            </button>
            
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingTask ? 'Modifier la tâche' : 'Nouvelle tâche'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom de la tâche</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="ex: Rédiger le rapport SEO"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Projet</label>
                <select
                  required
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                >
                  <option value="">Sélectionner un projet</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assigné à</label>
                <select
                  required
                  value={formData.assignedTo}
                  onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                >
                  <option value="">Sélectionner un employé</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                  <select
                    required
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as Task['status'] })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Done">Done</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date limite</label>
                  <input
                    type="date"
                    required
                    value={formData.deadline.split('T')[0]}
                    onChange={(e) => setFormData({ ...formData, deadline: new Date(e.target.value).toISOString() })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-6 py-3 border border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50 transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
                >
                  {editingTask ? 'Enregistrer' : 'Créer la tâche'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
