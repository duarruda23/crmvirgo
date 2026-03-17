import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  FileText,
  Video,
  Image as ImageIcon,
  Layout,
  MoreHorizontal,
  X,
  Save,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Paperclip,
  ExternalLink,
  Table as TableIcon,
  Megaphone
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
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  parseISO,
  isAfter,
  isBefore,
  addHours
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Delivery {
  id: string;
  title: string;
  client_id: string;
  client_name: string;
  team_id: string;
  type: 'post' | 'relatorio' | 'campanha' | 'site' | 'video' | 'design' | 'outro';
  status: 'scheduled' | 'in_production' | 'internal_review' | 'client_approval' | 'approved' | 'delivered';
  due_date: string;
  assigned_to: string;
  assigned_name: string;
  attachments: string[];
  created_at: any;
}

const STAGES = [
  { id: 'scheduled', label: 'Agendada', color: 'bg-slate-100 text-slate-600' },
  { id: 'in_production', label: 'Em Produção', color: 'bg-blue-50 text-blue-600' },
  { id: 'internal_review', label: 'Revisão Interna', color: 'bg-brand/10 text-black' },
  { id: 'client_approval', label: 'Aprovação Cliente', color: 'bg-amber-50 text-amber-600' },
  { id: 'approved', label: 'Aprovada', color: 'bg-emerald-50 text-emerald-600' },
  { id: 'delivered', label: 'Entregue', color: 'bg-emerald-600 text-white' },
];

const TYPES = [
  { id: 'post', label: 'Post', icon: ImageIcon },
  { id: 'relatorio', label: 'Relatório', icon: FileText },
  { id: 'campanha', label: 'Campanha', icon: Megaphone },
  { id: 'site', label: 'Site', icon: Layout },
  { id: 'video', label: 'Vídeo', icon: Video },
  { id: 'design', label: 'Design', icon: ImageIcon },
  { id: 'outro', label: 'Outro', icon: FileText },
];

const StatusBadge = ({ status }: { status: string }) => {
  const stage = STAGES.find(s => s.id === status);
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${stage?.color || 'bg-slate-100 text-slate-600'}`}>
      {stage?.label || status}
    </span>
  );
};

const AttachmentIcon = ({ url }: { url: string }) => {
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.includes('.mp4') || lowerUrl.includes('.mov') || lowerUrl.includes('youtube.com') || lowerUrl.includes('vimeo.com')) {
    return <Video className="w-3.5 h-3.5 text-blue-500" />;
  }
  if (lowerUrl.includes('.pdf')) {
    return <FileText className="w-3.5 h-3.5 text-red-500" />;
  }
  if (lowerUrl.includes('.png') || lowerUrl.includes('.jpg') || lowerUrl.includes('.jpeg') || lowerUrl.includes('.gif') || lowerUrl.includes('.webp')) {
    return <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />;
  }
  return <Paperclip className="w-3.5 h-3.5 text-brand" />;
};

const TypeIcon = ({ type }: { type: string }) => {
  const t = TYPES.find(item => item.id === type);
  const Icon = t?.icon || FileText;
  return <Icon className="w-4 h-4 text-gray-400" />;
};

const AttachmentItem = ({ url, onRemove }: { url: string, onRemove?: () => void }) => {
  return (
    <div className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded-lg group">
      <div className="flex items-center gap-2 min-w-0">
        <AttachmentIcon url={url} />
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-black hover:text-brand hover:underline truncate">
          {url}
        </a>
      </div>
      {onRemove && (
        <button 
          type="button"
          onClick={onRemove}
          className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-500"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

const DeadlineIndicator = ({ date }: { date: string }) => {
  if (!date) return null;
  const dueDate = parseISO(date);
  const today = new Date();
  const tomorrow = addDays(today, 1);
  const nextWeek = addDays(today, 7);

  let color = 'text-emerald-500';
  if (isBefore(dueDate, today)) {
    color = 'text-red-500';
  } else if (isBefore(dueDate, nextWeek)) {
    color = 'text-amber-500';
  }

  return (
    <div className={`flex items-center gap-1.5 text-xs font-medium ${color}`}>
      <Clock className="w-3.5 h-3.5" />
      {format(dueDate, 'dd/MM/yyyy')}
    </div>
  );
};

const DeliveryModal = ({ delivery, clients, users, onClose, onSave, onDelete }: { 
  delivery: Partial<Delivery>, 
  clients: any[],
  users: any[],
  onClose: () => void, 
  onSave: (data: any) => void,
  onDelete?: () => void
}) => {
  const { profile } = useAuthStore();
  const [formData, setFormData] = useState<Partial<Delivery>>({
    ...delivery,
    attachments: delivery.attachments || []
  });
  const [newAttachment, setNewAttachment] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'assigned_to') {
      const user = users.find(u => u.id === value);
      setFormData(prev => ({ 
        ...prev, 
        assigned_to: value,
        assigned_name: user ? user.full_name : ''
      }));
    } else if (name === 'client_id') {
      const client = clients.find(c => c.id === value);
      setFormData(prev => ({ 
        ...prev, 
        client_id: value,
        client_name: client ? client.name : '',
        team_id: client ? client.team_id : ''
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const addAttachment = () => {
    if (!newAttachment.trim()) return;
    setFormData(prev => ({
      ...prev,
      attachments: [...(prev.attachments || []), newAttachment.trim()]
    }));
    setNewAttachment('');
  };

  const removeAttachment = (index: number) => {
    setFormData(prev => ({
      ...prev,
      attachments: prev.attachments?.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white border border-gray-200 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <h2 className="text-xl font-bold text-black">{delivery.id ? 'Editar Entrega' : 'Nova Entrega'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase">Título da Entrega</label>
            <input 
              required
              name="title"
              value={formData.title || ''}
              onChange={handleChange}
              placeholder="Ex: Post Instagram - Lançamento"
              className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Tipo</label>
              <select 
                required
                name="type"
                value={formData.type || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
              >
                <option value="">Selecionar Tipo</option>
                {TYPES.map(t => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Responsável</label>
              <select 
                required
                name="assigned_to"
                value={formData.assigned_to || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
              >
                <option value="">Atribuir a...</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.full_name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Prazo</label>
              <input 
                required
                type="date"
                name="due_date"
                value={formData.due_date || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase">Status</label>
            <select 
              name="status"
              value={formData.status || 'scheduled'}
              onChange={handleChange}
              className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none text-black"
            >
              {STAGES.map(s => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-gray-500 uppercase">Anexos (Links)</label>
            <div className="flex gap-2">
              <input 
                type="url"
                placeholder="https://link-do-arquivo.com"
                value={newAttachment}
                onChange={(e) => setNewAttachment(e.target.value)}
                className="flex-1 bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
              />
              <button 
                type="button"
                onClick={addAttachment}
                className="bg-gray-100 hover:bg-gray-200 text-black px-4 py-2 rounded-lg text-sm font-bold transition-colors"
              >
                Adicionar
              </button>
            </div>
            <div className="space-y-2">
              {formData.attachments?.map((link, index) => (
                <AttachmentItem 
                  key={index} 
                  url={link} 
                  onRemove={() => removeAttachment(index)} 
                />
              ))}
            </div>
          </div>
        </form>

        <div className="p-6 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
          {delivery.id && profile?.role === 'admin' ? (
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
              className="bg-brand hover:bg-brand-hover text-black px-8 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-brand/20"
            >
              <Save className="w-4 h-4" />
              Salvar Entrega
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function Deliveries() {
  const { profile, user: authUser } = useAuthStore();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'table' | 'calendar'>('table');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<Partial<Delivery> | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [clientFilter, setClientFilter] = useState('all');
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    const q = query(collection(db, 'deliveries'), orderBy('due_date', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setDeliveries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Delivery[]);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'deliveries');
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

  const handleSave = async (data: Partial<Delivery>) => {
    try {
      if (data.id) {
        const { id, ...updateData } = data;
        await updateDoc(doc(db, 'deliveries', id), updateData);
      } else {
        await addDoc(collection(db, 'deliveries'), {
          ...data,
          created_at: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setSelectedDelivery(null);
    } catch (error) {
      handleFirestoreError(error, data.id ? OperationType.UPDATE : OperationType.CREATE, 'deliveries');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Excluir esta entrega?')) return;
    try {
      await deleteDoc(doc(db, 'deliveries', id));
      setIsModalOpen(false);
      setSelectedDelivery(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `deliveries/${id}`);
    }
  };

  const canAdvance = (delivery: Delivery) => {
    const role = profile?.role;
    const isAssigned = delivery.assigned_to === authUser?.uid;
    const currentStatus = delivery.status;

    if (role === 'admin') return true;

    // Collaborator: Mover de 'Agendada' para 'Em Produção', enviar para revisão
    if (role === 'collaborator') {
      if (currentStatus === 'scheduled' && isAssigned) return true;
      if (currentStatus === 'in_production' && isAssigned) return true;
      return false;
    }

    // Líder: Revisar entregas da equipe, aprovar antes de enviar ao cliente
    if (role === 'leader') {
      if (currentStatus === 'scheduled') return true;
      if (currentStatus === 'in_production') return true;
      if (currentStatus === 'internal_review') return true; // Moves to client_approval
      return false;
    }

    return false;
  };

  const advanceStatus = async (delivery: Delivery) => {
    const currentIndex = STAGES.findIndex(s => s.id === delivery.status);
    if (currentIndex < STAGES.length - 1) {
      const nextStatus = STAGES[currentIndex + 1].id;
      try {
        await updateDoc(doc(db, 'deliveries', delivery.id), { status: nextStatus });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `deliveries/${delivery.id}`);
      }
    }
  };

  const filteredDeliveries = useMemo(() => {
    return deliveries.filter(d => {
      const matchesSearch = d.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.client_name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
      const matchesClient = clientFilter === 'all' || d.client_id === clientFilter;
      
      // Team filtering
      const isTeamMember = profile?.role === 'admin' || d.team_id === profile?.team_id;
      
      return matchesSearch && matchesStatus && matchesClient && isTeamMember;
    });
  }, [deliveries, searchTerm, statusFilter, clientFilter, profile]);

  // Calendar Logic
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const getDeliveriesForDay = (day: Date) => {
    return filteredDeliveries.filter(d => isSameDay(parseISO(d.due_date), day));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black">Entregas</h1>
          <p className="text-gray-500">Controle de workflow e aprovações em 6 etapas.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white border border-gray-200 rounded-lg p-1 flex items-center">
            <button 
              onClick={() => setView('table')}
              className={`p-2 rounded-md transition-all ${view === 'table' ? 'bg-brand text-black' : 'text-gray-400 hover:text-black'}`}
            >
              <TableIcon className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setView('calendar')}
              className={`p-2 rounded-md transition-all ${view === 'calendar' ? 'bg-brand text-black' : 'text-gray-400 hover:text-black'}`}
            >
              <CalendarIcon className="w-4 h-4" />
            </button>
          </div>
          {(profile?.role === 'admin' || profile?.role === 'leader') && (
            <button 
              onClick={() => {
                setSelectedDelivery({ status: 'scheduled', attachments: [] });
                setIsModalOpen(true);
              }}
              className="bg-brand hover:bg-brand-hover text-black px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-lg shadow-brand/20"
            >
              <Plus className="w-4 h-4" />
              Nova Entrega
            </button>
          )}
        </div>
      </div>

      {view === 'table' ? (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1 w-full">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Buscar entregas..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-brand transition-colors text-black"
                />
              </div>
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-500 focus:outline-none focus:border-brand"
              >
                <option value="all">Todos os Status</option>
                {STAGES.map(s => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              <select 
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-500 focus:outline-none focus:border-brand"
              >
                <option value="all">Todos os Clientes</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                  <th className="px-6 py-4 font-bold">Entrega</th>
                  <th className="px-6 py-4 font-bold">Cliente</th>
                  <th className="px-6 py-4 font-bold text-center">Status</th>
                  <th className="px-6 py-4 font-bold">Responsável</th>
                  <th className="px-6 py-4 font-bold">Prazo</th>
                  <th className="px-6 py-4 font-bold text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredDeliveries.map((delivery) => (
                  <tr key={delivery.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">
                          <TypeIcon type={delivery.type} />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-medium text-sm text-black">{delivery.title}</span>
                          {delivery.attachments?.length > 0 && (
                            <div className="flex items-center gap-1.5 mt-1">
                              {delivery.attachments.map((link, idx) => (
                                <a 
                                  key={idx} 
                                  href={link} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="p-1 bg-white border border-gray-200 rounded hover:border-brand transition-colors"
                                  title={link}
                                >
                                  <AttachmentIcon url={link} />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs text-gray-500">{delivery.client_name}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <StatusBadge status={delivery.status} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-brand/20 rounded-full flex items-center justify-center text-[10px] font-bold text-black">
                          {delivery.assigned_name?.[0] || '?'}
                        </div>
                        <span className="text-xs text-black">{delivery.assigned_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <DeadlineIndicator date={delivery.due_date} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        {canAdvance(delivery) && delivery.status !== 'delivered' && (
                          <button 
                            onClick={() => advanceStatus(delivery)}
                            className="bg-brand hover:bg-brand-hover text-black px-3 py-1 rounded-md text-[10px] font-bold uppercase transition-colors"
                          >
                            {delivery.status === 'scheduled' && 'Iniciar'}
                            {delivery.status === 'in_production' && 'Revisar'}
                            {delivery.status === 'internal_review' && 'Enviar Cliente'}
                            {delivery.status === 'client_approval' && 'Aprovar'}
                            {delivery.status === 'approved' && 'Entregar'}
                          </button>
                        )}
                        <button 
                          onClick={() => {
                            setSelectedDelivery(delivery);
                            setIsModalOpen(true);
                          }}
                          className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredDeliveries.length === 0 && !loading && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                      Nenhuma entrega encontrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col h-[700px]">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
            <h3 className="font-bold text-lg capitalize text-black">
              {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
            </h3>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button 
                onClick={() => setCurrentDate(new Date())}
                className="px-3 py-1 text-xs font-bold bg-gray-100 rounded-md hover:bg-gray-200 transition-colors text-black"
              >
                Hoje
              </button>
              <button 
                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50/50">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
              <div key={day} className="py-2 text-center text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                {day}
              </div>
            ))}
          </div>

          <div className="flex-1 grid grid-cols-7 auto-rows-fr overflow-y-auto custom-scrollbar">
            {calendarDays.map((day, i) => {
              const dayDeliveries = getDeliveriesForDay(day);
              const isCurrentMonth = isSameMonth(day, monthStart);
              const isToday = isSameDay(day, new Date());

              return (
                <div 
                  key={i} 
                  className={`min-h-[100px] p-2 border-r border-b border-gray-100 transition-colors ${
                    isCurrentMonth ? 'bg-white' : 'bg-gray-50 opacity-40'
                  } ${isToday ? 'ring-1 ring-inset ring-brand/50' : ''}`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-xs font-bold ${isToday ? 'text-brand' : 'text-gray-400'}`}>
                      {format(day, 'd')}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayDeliveries.map(d => (
                      <div 
                        key={d.id}
                        onClick={() => {
                          setSelectedDelivery(d);
                          setIsModalOpen(true);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold truncate cursor-pointer transition-transform hover:scale-105 ${
                          STAGES.find(s => s.id === d.status)?.color || 'bg-slate-100 text-slate-600'
                        }`}
                        title={`${d.client_name}: ${d.title}`}
                      >
                        {d.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isModalOpen && selectedDelivery && (
        <DeliveryModal 
          delivery={selectedDelivery}
          clients={clients}
          users={users}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedDelivery(null);
          }}
          onSave={handleSave}
          onDelete={() => selectedDelivery.id && handleDelete(selectedDelivery.id)}
        />
      )}
    </div>
  );
}

