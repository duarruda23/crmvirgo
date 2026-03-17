import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Users,
  Video,
  Megaphone,
  UploadCloud,
  TrendingUp,
  X,
  Save,
  Trash2,
  ChevronRight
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
  writeBatch
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuthStore } from '../authStore';
import { BulkImportModal } from '../components/BulkImportModal';

interface Checkpoint {
  id: string;
  label: string;
  completed: boolean;
}

interface Project {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  team_id: string;
  status: 'not_started' | 'in_progress' | 'paused' | 'completed';
  priority: 'urgent' | 'high' | 'medium' | 'low';
  progress: number;
  due_date: string;
  responsible_ids: string[];
  checkpoints: Checkpoint[];
  created_at: any;
}

const DEFAULT_CHECKPOINTS = [
  { id: '1', label: 'Criação de roteiro', completed: false },
  { id: '2', label: 'Aprovação de roteiro', completed: false },
  { id: '3', label: 'Agendar gravação', completed: false },
  { id: '4', label: 'Subir no drive', completed: false },
  { id: '5', label: 'Edição de vídeo', completed: false },
  { id: '6', label: 'Aprovação da edição', completed: false },
  { id: '7', label: 'Programar post', completed: false },
  { id: '8', label: 'Subir em anúncio', completed: false },
];

const getNormalizedCheckpoints = (checkpoints: any): Checkpoint[] => {
  if (Array.isArray(checkpoints)) return checkpoints;
  if (checkpoints && typeof checkpoints === 'object') {
    // Convert old object format to new array format
    const mapping: Record<string, string> = {
      campaigns_done: 'Campanhas Criadas',
      video_recorded: 'Vídeos Gravados',
      video_edited: 'Vídeos Editados',
      video_posted: 'Vídeos Postados',
      traffic_uploaded: 'Subido no Tráfego',
      sales_done: 'Parte de Vendas'
    };
    return Object.entries(checkpoints).map(([key, value]) => ({
      id: key,
      label: mapping[key] || key,
      completed: !!value
    }));
  }
  return [];
};

const StatusBadge = ({ status }: { status: string }) => {
  const styles: any = {
    not_started: 'bg-slate-100 text-slate-600',
    in_progress: 'bg-blue-50 text-blue-600',
    paused: 'bg-amber-50 text-amber-600',
    completed: 'bg-emerald-50 text-emerald-600',
  };
  const labels: any = {
    not_started: 'Não Iniciado',
    in_progress: 'Em Andamento',
    paused: 'Pausado',
    completed: 'Concluído',
  };
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${styles[status]}`}>
      {labels[status]}
    </span>
  );
};

const PriorityBadge = ({ priority }: { priority: string }) => {
  const styles: any = {
    urgent: 'text-red-500',
    high: 'text-orange-500',
    medium: 'text-amber-500',
    low: 'text-blue-500',
  };
  const labels: any = {
    urgent: 'Urgente',
    high: 'Alta',
    medium: 'Média',
    low: 'Baixa',
  };
  return (
    <div className={`flex items-center gap-1 text-[10px] font-bold uppercase ${styles[priority]}`}>
      <AlertCircle className="w-3 h-3" />
      {labels[priority]}
    </div>
  );
};

const ProjectModal = ({ project, clients, users, onClose, onSave, onDelete }: { 
  project: Partial<Project>, 
  clients: any[],
  users: any[],
  onClose: () => void, 
  onSave: (data: any) => void,
  onDelete?: () => void
}) => {
  const [formData, setFormData] = useState<Partial<Project>>({
    ...project,
    responsible_ids: project.responsible_ids || [],
    checkpoints: getNormalizedCheckpoints(project.checkpoints).length > 0 
      ? getNormalizedCheckpoints(project.checkpoints) 
      : DEFAULT_CHECKPOINTS
  });
  const [newCheckpointLabel, setNewCheckpointLabel] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const toggleResponsible = (userId: string) => {
    setFormData(prev => {
      const current = prev.responsible_ids || [];
      const next = current.includes(userId)
        ? current.filter(id => id !== userId)
        : [...current, userId];
      return { ...prev, responsible_ids: next };
    });
  };

  const handleCheckpointToggle = (id: string) => {
    setFormData(prev => ({
      ...prev,
      checkpoints: prev.checkpoints!.map(cp => 
        cp.id === id ? { ...cp, completed: !cp.completed } : cp
      )
    }));
  };

  const addCheckpoint = () => {
    if (!newCheckpointLabel.trim()) return;
    const newCp: Checkpoint = {
      id: Math.random().toString(36).substr(2, 9),
      label: newCheckpointLabel.trim(),
      completed: false
    };
    setFormData(prev => ({
      ...prev,
      checkpoints: [...(prev.checkpoints || []), newCp]
    }));
    setNewCheckpointLabel('');
  };

  const removeCheckpoint = (id: string) => {
    setFormData(prev => ({
      ...prev,
      checkpoints: prev.checkpoints!.filter(cp => cp.id !== id)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white border border-gray-200 w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <h2 className="text-xl font-bold text-black">{project.id ? 'Editar Projeto' : 'Novo Projeto'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg transition-colors text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Nome do Projeto</label>
              <input 
                required
                name="name"
                value={formData.name || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Cliente</label>
              <select 
                required
                name="client_id"
                value={formData.client_id || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
              >
                <option value="">Selecionar Cliente</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.company})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Responsáveis</label>
              <div className="bg-white border border-gray-200 rounded-lg p-3 max-h-40 overflow-y-auto custom-scrollbar space-y-2">
                {users.map(u => (
                  <label key={u.id} className="flex items-center gap-3 cursor-pointer group">
                    <div 
                      onClick={() => toggleResponsible(u.id)}
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                        formData.responsible_ids?.includes(u.id)
                          ? 'bg-brand border-brand'
                          : 'border-gray-200 group-hover:border-brand'
                      }`}
                    >
                      {formData.responsible_ids?.includes(u.id) && <CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                    </div>
                    <span className={`text-sm ${formData.responsible_ids?.includes(u.id) ? 'text-black font-bold' : 'text-gray-500'}`}>
                      {u.full_name}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Data de Entrega</label>
              <input 
                type="date"
                name="due_date"
                value={formData.due_date || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Status</label>
              <select 
                name="status"
                value={formData.status || 'not_started'}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
              >
                <option value="not_started">Não Iniciado</option>
                <option value="in_progress">Em Andamento</option>
                <option value="paused">Pausado</option>
                <option value="completed">Concluído</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Prioridade</label>
              <select 
                name="priority"
                value={formData.priority || 'medium'}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
              >
                <option value="low">Baixa</option>
                <option value="medium">Média</option>
                <option value="high">Alta</option>
                <option value="urgent">Urgente</option>
              </select>
            </div>
          </div>

          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-brand-hover">
                <CheckCircle2 className="w-4 h-4" />
                <h3 className="text-sm font-bold uppercase tracking-wider">Checkpoints Operacionais</h3>
              </div>
            </div>

            <div className="flex gap-2 mb-4">
              <input 
                type="text"
                placeholder="Novo checkpoint..."
                value={newCheckpointLabel}
                onChange={(e) => setNewCheckpointLabel(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCheckpoint())}
                className="flex-1 bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
              />
              <button 
                type="button"
                onClick={addCheckpoint}
                className="bg-brand hover:bg-brand-hover text-black px-4 py-2 rounded-lg text-sm font-bold transition-colors"
              >
                Adicionar
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(formData.checkpoints || []).map((cp) => (
                <div
                  key={cp.id}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                    cp.completed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                      : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  <div 
                    className="flex items-center gap-3 flex-1 cursor-pointer"
                    onClick={() => handleCheckpointToggle(cp.id)}
                  >
                    {cp.completed ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-gray-200"></div>
                    )}
                    <span className="text-sm font-bold">{cp.label}</span>
                  </div>
                  <button 
                    type="button"
                    onClick={() => removeCheckpoint(cp.id)}
                    className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </form>

        <div className="p-6 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
          {project.id ? (
            <button 
              onClick={onDelete}
              className="px-4 py-2 text-sm font-bold text-red-500 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Excluir
            </button>
          ) : <div></div>}
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="px-4 py-2 text-sm font-bold text-gray-500 hover:text-black">Cancelar</button>
            <button 
              onClick={handleSubmit}
              className="bg-brand hover:bg-brand-hover text-black px-8 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-brand/10"
            >
              <Save className="w-4 h-4" />
              Salvar Projeto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function Projects() {
  const { profile, user: authUser } = useAuthStore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Partial<Project> | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [monthFilter, setMonthFilter] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

  useEffect(() => {
    const q = query(collection(db, 'projects'), orderBy('created_at', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const projectsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Project[];
      setProjects(projectsData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'projects');
    });

    const unsubscribeClients = onSnapshot(collection(db, 'clients'), (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubscribeUsers = onSnapshot(collection(db, 'profiles'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribe();
      unsubscribeClients();
      unsubscribeUsers();
    };
  }, []);

  const handleSave = async (data: Partial<Project>) => {
    try {
      // Calculate progress based on dynamic checkpoints
      const checkpoints = data.checkpoints || [];
      const total = checkpoints.length;
      const done = checkpoints.filter(cp => cp.completed).length;
      const progress = total > 0 ? Math.round((done / total) * 100) : 0;

      if (data.id) {
        const { id, ...updateData } = data;
        await updateDoc(doc(db, 'projects', id), { ...updateData, progress });
      } else {
        await addDoc(collection(db, 'projects'), {
          ...data,
          progress,
          created_at: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setSelectedProject(null);
    } catch (error) {
      handleFirestoreError(error, data.id ? OperationType.UPDATE : OperationType.CREATE, 'projects');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Excluir este projeto?')) return;
    try {
      await deleteDoc(doc(db, 'projects', id));
      setIsModalOpen(false);
      setSelectedProject(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `projects/${id}`);
    }
  };

  const handleImportProjects = async (data: any[]) => {
    const batch = writeBatch(db);
    data.forEach(item => {
      const newProjectRef = doc(collection(db, 'projects'));
      
      // Find client by name or company if ID not provided
      let clientId = item.client_id || '';
      if (!clientId && item.client_name) {
        const client = clients.find(c => 
          c.name.toLowerCase() === item.client_name.toLowerCase() || 
          c.company.toLowerCase() === item.client_name.toLowerCase()
        );
        if (client) clientId = client.id;
      }

      batch.set(newProjectRef, {
        name: item.name || 'Projeto Importado',
        client_id: clientId,
        status: (['not_started', 'in_progress', 'paused', 'completed'].includes(item.status) ? item.status : 'not_started'),
        priority: (['urgent', 'high', 'medium', 'low'].includes(item.priority) ? item.priority : 'medium'),
        progress: Number(item.progress) || 0,
        due_date: item.due_date || '',
        responsible_ids: item.responsible_emails ? 
          item.responsible_emails.split(',').map((email: string) => {
            const u = users.find(user => user.email === email.trim());
            return u?.id;
          }).filter(Boolean) : [],
        checkpoints: DEFAULT_CHECKPOINTS,
        team_id: profile?.team_id || '',
        created_at: serverTimestamp()
      });
    });
    await batch.commit();
  };

  const getClientName = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    return client ? `${client.name} (${client.company})` : 'Cliente não encontrado';
  };

  const getResponsibleNames = (responsibleIds: string[]) => {
    if (!responsibleIds || responsibleIds.length === 0) return 'Sem responsável';
    return responsibleIds
      .map(id => users.find(u => u.id === id)?.full_name)
      .filter(Boolean)
      .join(', ');
  };

  const filteredProjects = projects.filter(p => {
    // Visibility check: only responsibles or admins can see the project
    const isResponsible = p.responsible_ids?.includes(authUser?.uid || '');
    const isAdmin = profile?.role === 'admin';
    
    if (!isAdmin && !isResponsible) return false;

    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getClientName(p.client_id).toLowerCase().includes(searchTerm.toLowerCase());
    
    const getProjectDate = (createdAt: any) => {
      if (createdAt?.toDate) return createdAt.toDate();
      if (createdAt instanceof Date) return createdAt;
      if (typeof createdAt === 'string' || typeof createdAt === 'number') return new Date(createdAt);
      return new Date();
    };

    const projectDate = getProjectDate(p.created_at);
    const projectMonth = projectDate.toISOString().slice(0, 7);
    const matchesMonth = !monthFilter || projectMonth === monthFilter;

    return matchesSearch && matchesMonth;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black">Projetos</h1>
          <p className="text-gray-500">Acompanhe o progresso operacional de cada cliente.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold hover:bg-gray-50 transition-colors text-gray-500"
          >
            <UploadCloud className="w-4 h-4" />
            Importar Projetos
          </button>
          <button 
            onClick={() => {
              if (clients.length === 0) {
                alert('Você precisa cadastrar pelo menos um cliente na aba "Clientes" antes de criar um projeto.');
                return;
              }
              setSelectedProject({ 
                status: 'not_started', 
                priority: 'medium', 
                progress: 0,
                checkpoints: DEFAULT_CHECKPOINTS
              });
              setIsModalOpen(true);
            }}
            className="bg-brand hover:bg-brand-hover text-black px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-lg shadow-brand/10"
          >
            <Plus className="w-4 h-4" />
            Novo Projeto
          </button>
        </div>
      </div>

      {isImportModalOpen && (
        <BulkImportModal 
          title="Importar Projetos"
          onClose={() => setIsImportModalOpen(false)}
          onImport={handleImportProjects}
          templateFilename="modelo_projetos_virgo.csv"
          templateData={[{
            name: 'Lançamento Infoproduto X',
            client_name: 'Empresa Exemplo LTDA',
            status: 'in_progress',
            priority: 'high',
            progress: 25,
            due_date: '2024-12-31',
            responsible_emails: 'admin@exemplo.com'
          }]}
          fields={[
            { key: 'name', label: 'Nome do Projeto', required: true },
            { key: 'client_name', label: 'Nome do Cliente', required: true },
            { key: 'due_date', label: 'Data de Entrega' }
          ]}
        />
      )}

      <div className="flex flex-col md:flex-row items-center gap-4 bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="Buscar projetos ou clientes..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-brand transition-colors text-black"
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Calendar className="w-4 h-4 text-gray-400" />
          <input 
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-black focus:outline-none focus:border-brand transition-colors"
          />
          {monthFilter && (
            <button 
              onClick={() => setMonthFilter('')}
              className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.map(project => (
          <div 
            key={project.id} 
            onClick={() => {
              setSelectedProject({
                ...project,
                checkpoints: getNormalizedCheckpoints(project.checkpoints)
              });
              setIsModalOpen(true);
            }}
            className="bg-white border border-gray-200 p-5 rounded-xl hover:border-brand/50 transition-all group cursor-pointer shadow-sm"
          >
            <div className="flex items-start justify-between mb-4">
              <StatusBadge status={project.status} />
              <PriorityBadge priority={project.priority} />
            </div>
            
            <h3 className="font-bold text-lg mb-1 group-hover:text-brand-hover transition-colors text-black">{project.name}</h3>
            <div className="space-y-1 mb-6">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Users className="w-4 h-4 text-brand-hover" />
                {getClientName(project.client_id)}
              </div>
              {project.responsible_ids && project.responsible_ids.length > 0 && (
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Clock className="w-3.5 h-3.5" />
                  Resp: {getResponsibleNames(project.responsible_ids)}
                </div>
              )}
            </div>
            
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-gray-500">Progresso Operacional</span>
                  <span className="font-bold text-black">{project.progress}%</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-brand rounded-full transition-all duration-500" 
                    style={{ width: `${project.progress}%` }}
                  ></div>
                </div>
              </div>
              
              <div className="flex -space-x-2 overflow-hidden">
                {getNormalizedCheckpoints(project.checkpoints).slice(0, 5).map((cp, i) => (
                  <div 
                    key={cp.id}
                    className={`w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-[8px] font-bold ${
                      cp.completed ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-400'
                    }`}
                    title={cp.label}
                  >
                    {i + 1}
                  </div>
                ))}
                {getNormalizedCheckpoints(project.checkpoints).length > 5 && (
                  <div className="w-6 h-6 rounded-full border-2 border-white bg-gray-100 flex items-center justify-center text-[8px] font-bold text-gray-400">
                    +{(getNormalizedCheckpoints(project.checkpoints)).length - 5}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 uppercase">
                  <Calendar className="w-3 h-3" />
                  {project.due_date ? new Date(project.due_date).toLocaleDateString('pt-BR') : 'Sem data'}
                </div>
                <div className="flex items-center gap-1 text-brand-hover text-[10px] font-bold uppercase">
                  Ver Detalhes
                  <ChevronRight className="w-3 h-3" />
                </div>
              </div>
            </div>
          </div>
        ))}
        
        <button 
          onClick={() => {
            if (clients.length === 0) {
              alert('Você precisa cadastrar pelo menos um cliente na aba "Clientes" antes de criar um projeto.');
              return;
            }
            setSelectedProject({ 
              status: 'not_started', 
              priority: 'medium', 
              progress: 0,
              checkpoints: DEFAULT_CHECKPOINTS
            });
            setIsModalOpen(true);
          }}
          className="border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center p-8 text-gray-400 hover:border-brand/50 hover:text-brand-hover transition-all group bg-white shadow-sm"
        >
          <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-brand/10">
            <Plus className="w-6 h-6" />
          </div>
          <span className="font-bold">Criar Novo Projeto</span>
        </button>
      </div>

      {isModalOpen && selectedProject && (
        <ProjectModal 
          project={selectedProject}
          clients={clients}
          users={users}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedProject(null);
          }}
          onSave={handleSave}
          onDelete={() => selectedProject.id && handleDelete(selectedProject.id)}
        />
      )}
    </div>
  );
}

