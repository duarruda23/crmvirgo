import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Calendar, 
  CheckCircle2, 
  Circle, 
  Clock, 
  MoreVertical, 
  Trash2,
  AlertCircle,
  Filter,
  User,
  Tag
} from 'lucide-react';
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  addDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  serverTimestamp,
  where
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuthStore } from '../authStore';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'completed';
  priority: 'low' | 'medium' | 'high';
  due_date: any;
  assigned_to: string;
  assigned_name: string;
  related_lead_id?: string;
  related_lead_name?: string;
  created_at: any;
}

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Partial<Task> | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'completed'>('pending');
  const { user, profile } = useAuthStore();

  useEffect(() => {
    const q = query(collection(db, 'tasks'), orderBy('created_at', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tasksData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Task[];
      setTasks(tasksData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    });

    return () => unsubscribe();
  }, []);

  const handleToggleStatus = async (task: Task) => {
    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        status: task.status === 'completed' ? 'pending' : 'completed'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta tarefa?')) return;
    try {
      await deleteDoc(doc(db, 'tasks', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${id}`);
    }
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask?.title) return;

    try {
      if (selectedTask.id) {
        await updateDoc(doc(db, 'tasks', selectedTask.id), {
          ...selectedTask,
          updated_at: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'tasks'), {
          ...selectedTask,
          status: 'pending',
          assigned_to: user?.uid,
          assigned_name: profile?.full_name || user?.displayName,
          created_at: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setSelectedTask(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'tasks');
    }
  };

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         task.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Minhas Tarefas</h1>
          <p className="text-gray-500 text-sm">Gerencie suas atividades e prazos.</p>
        </div>
        <button 
          onClick={() => {
            setSelectedTask({ title: '', description: '', priority: 'medium', due_date: format(new Date(), 'yyyy-MM-dd') });
            setIsModalOpen(true);
          }}
          className="bg-brand hover:bg-brand-hover text-black px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Nova Tarefa
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar tarefas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm focus:border-brand outline-none transition-colors text-black"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:border-brand outline-none text-gray-500"
            >
              <option value="all">Todos os Status</option>
              <option value="pending">Pendentes</option>
              <option value="completed">Concluídas</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-500 text-sm">Carregando tarefas...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-6 h-6 text-gray-300" />
              </div>
              <p className="text-gray-500 text-sm">Nenhuma tarefa encontrada.</p>
            </div>
          ) : (
            filteredTasks.map((task) => (
              <div key={task.id} className="p-4 hover:bg-gray-50 transition-colors flex items-start gap-4 group">
                <button 
                  onClick={() => handleToggleStatus(task)}
                  className={`mt-1 transition-colors ${task.status === 'completed' ? 'text-emerald-500' : 'text-gray-300 hover:text-brand'}`}
                >
                  {task.status === 'completed' ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                </button>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={`font-bold text-sm truncate ${task.status === 'completed' ? 'text-gray-400 line-through' : 'text-black'}`}>
                      {task.title}
                    </h3>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      task.priority === 'high' ? 'bg-red-50 text-red-600' :
                      task.priority === 'medium' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                    }`}>
                      {task.priority === 'high' ? 'Alta' : task.priority === 'medium' ? 'Média' : 'Baixa'}
                    </span>
                  </div>
                  <p className={`text-xs mb-2 line-clamp-1 ${task.status === 'completed' ? 'text-gray-300' : 'text-gray-500'}`}>
                    {task.description || 'Sem descrição'}
                  </p>
                  
                  <div className="flex flex-wrap items-center gap-4 text-[10px] text-gray-400">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {task.due_date ? format(new Date(task.due_date), 'dd/MM/yyyy') : 'Sem prazo'}
                    </div>
                    {task.related_lead_name && (
                      <div className="flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        Lead: <span className="text-brand-hover font-medium">{task.related_lead_name}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {task.assigned_name}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => {
                      setSelectedTask(task);
                      setIsModalOpen(true);
                    }}
                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-black transition-colors"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleDeleteTask(task.id)}
                    className="p-2 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white border border-gray-200 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <h2 className="text-lg font-bold text-black">{selectedTask?.id ? 'Editar Tarefa' : 'Nova Tarefa'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Título</label>
                <input 
                  required
                  value={selectedTask?.title || ''}
                  onChange={(e) => setSelectedTask(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
                  placeholder="O que precisa ser feito?"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Descrição</label>
                <textarea 
                  value={selectedTask?.description || ''}
                  onChange={(e) => setSelectedTask(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black resize-none"
                  placeholder="Detalhes adicionais..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Prioridade</label>
                  <select 
                    value={selectedTask?.priority || 'medium'}
                    onChange={(e) => setSelectedTask(prev => ({ ...prev, priority: e.target.value as any }))}
                    className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
                  >
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Alta</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase">Prazo</label>
                  <input 
                    type="date"
                    value={selectedTask?.due_date || ''}
                    onChange={(e) => setSelectedTask(prev => ({ ...prev, due_date: e.target.value }))}
                    className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-bold text-gray-500 hover:text-black"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="bg-brand hover:bg-brand-hover text-black px-6 py-2 rounded-lg text-sm font-bold shadow-lg shadow-brand/10"
                >
                  Salvar Tarefa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const X = ({ className, ...props }: any) => (
  <svg 
    {...props}
    className={className}
    xmlns="http://www.w3.org/2000/svg" 
    width="24" 
    height="24" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
  </svg>
);
