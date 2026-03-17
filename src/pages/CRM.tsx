import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  MoreVertical, 
  DollarSign, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Building2, 
  Briefcase, 
  History, 
  X,
  Save,
  Trash2,
  ChevronRight,
  AlertCircle,
  UploadCloud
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
  arrayUnion,
  getDocs,
  writeBatch,
  setDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuthStore } from '../authStore';
import { BulkImportModal } from '../components/BulkImportModal';
import { 
  Settings,
  GripVertical,
  Check,
  Trophy,
  Zap,
  Webhook,
  CheckSquare,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { 
  DndContext, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy,
  useSortable,
  horizontalListSortingStrategy
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useDroppable } from '@dnd-kit/core';

interface Automation {
  type: 'task' | 'webhook';
  config: {
    taskTitle?: string;
    webhookUrl?: string;
  };
}

interface CRMStage {
  id: string;
  title: string;
  color: string;
  order: number;
  is_won_stage?: boolean;
  automations?: Automation[];
  created_at?: any;
}

const DEFAULT_STAGES: CRMStage[] = [
  { id: 'new', title: 'Novo Lead', color: '#3B82F6', order: 0 },
  { id: 'contact', title: 'Primeiro Contato', color: '#8B5CF6', order: 1 },
  { id: 'qualify', title: 'Qualificação', color: '#F59E0B', order: 2 },
  { id: 'proposal', title: 'Proposta Enviada', color: '#F97316', order: 3 },
  { id: 'negotiation', title: 'Negociação', color: '#EC4899', order: 4 },
  { id: 'won', title: 'Fechado — Ganho', color: '#10B981', order: 5, is_won_stage: true },
];

interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  company_name: string;
  trade_name: string;
  cnpj: string;
  business_email: string;
  address: string;
  niche: string;
  product_interest: string;
  price_range: string;
  objections: string;
  source: string;
  temperature: 'hot' | 'warm' | 'cold';
  estimated_value: number;
  pipeline_stage: string;
  assigned_to: string;
  team_id?: string;
  notes: string;
  history: any[];
  created_at: any;
}

const DroppableStage = ({ stage, leads, onLeadClick, onAddClick }: { 
  stage: CRMStage, 
  leads: Lead[], 
  onLeadClick: (lead: Lead) => void,
  onAddClick: () => void
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: stage.id,
  });

  return (
    <div 
      ref={setNodeRef}
      className={`w-80 flex flex-col bg-gray-50 rounded-2xl border transition-colors ${
        isOver ? 'border-brand bg-brand/5' : 'border-gray-200'
      }`}
    >
      <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-100/50 rounded-t-2xl">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: stage.color }}></div>
          <h3 className="font-bold text-sm tracking-tight text-black">{stage.title}</h3>
          <span className="bg-white text-gray-500 text-[10px] px-2 py-0.5 rounded-full border border-gray-200 font-bold">
            {leads.length}
          </span>
        </div>
        <button 
          onClick={onAddClick}
          className="text-gray-400 hover:text-black transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
      
      <div className="flex-1 p-3 space-y-3 overflow-y-auto custom-scrollbar min-h-[200px]">
        <SortableContext 
          items={leads.map(l => l.id)}
          strategy={verticalListSortingStrategy}
        >
          {leads.map(lead => (
            <SortableLeadCard 
              key={lead.id} 
              lead={lead} 
              onClick={() => onLeadClick(lead)}
            />
          ))}
        </SortableContext>
        
        {leads.length === 0 && (
          <div className="h-32 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-gray-400 text-xs gap-2 bg-gray-50">
            <AlertCircle className="w-5 h-5 opacity-20" />
            Arraste um lead para cá
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-200 bg-white rounded-b-2xl">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="font-medium uppercase tracking-wider opacity-50">Total</span>
          <span className="font-bold text-emerald-600 text-sm">
            {leads.reduce((acc, l) => acc + (l.estimated_value || 0), 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </span>
        </div>
      </div>
    </div>
  );
};

const SortableLeadCard = ({ lead, onClick }: { lead: Lead, onClick: () => void }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: lead.id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners}
      onClick={onClick}
      className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm hover:border-brand transition-all cursor-grab active:cursor-grabbing group"
    >
      <div className="flex items-start justify-between mb-3">
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
          lead.temperature === 'hot' ? "bg-red-50 text-red-600" : 
          lead.temperature === 'warm' ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"
        }`}>
          {lead.temperature === 'hot' ? '🔥 Quente' : lead.temperature === 'warm' ? '🟡 Morno' : '🔵 Frio'}
        </span>
      </div>
      <h4 className="font-bold text-sm mb-1 text-black">{lead.name}</h4>
      <p className="text-xs text-gray-500 mb-3">{lead.company_name || lead.trade_name || 'Empresa não informada'}</p>
      
      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
          <DollarSign className="w-3 h-3" />
          {(lead.estimated_value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </div>
        <div className="w-6 h-6 bg-brand/10 rounded-full flex items-center justify-center text-[10px] font-bold text-brand">
          {lead.name[0]}
        </div>
      </div>
    </div>
  );
};

const LeadModal = ({ lead, onClose, onSave, onDelete }: { lead: Partial<Lead>, onClose: () => void, onSave: (data: any) => void, onDelete?: () => void }) => {
  const [formData, setFormData] = useState<Partial<Lead>>(lead);
  const { user, profile } = useAuthStore();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'estimated_value' ? Number(value) : value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white border border-gray-200 w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center text-black">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-black">{lead.id ? 'Detalhes do Lead' : 'Novo Lead'}</h2>
              <p className="text-xs text-gray-500">{lead.id ? `ID: ${lead.id}` : 'Preencha as informações para iniciar o pipeline'}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
          {/* Informações Pessoais */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-brand">
              <User className="w-4 h-4" />
              <h3 className="text-sm font-bold uppercase tracking-wider">Informações Pessoais</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Nome Completo</label>
                <input 
                  required
                  name="name"
                  value={formData.name || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="Nome do contato"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">E-mail</label>
                <input 
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="email@exemplo.com"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Telefone / WhatsApp</label>
                <input 
                  name="phone"
                  value={formData.phone || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="(00) 00000-0000"
                />
              </div>
            </div>
          </section>

          {/* Informações do Produto & Negócio */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-amber-600">
              <Briefcase className="w-4 h-4" />
              <h3 className="text-sm font-bold uppercase tracking-wider">Produto & Negócio</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Produto de Interesse</label>
                <input 
                  name="product_interest"
                  value={formData.product_interest || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="Ex: Gestão de Tráfego"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Faixa de Preço / Budget</label>
                <input 
                  name="price_range"
                  value={formData.price_range || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="Ex: R$ 2k - 5k"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Nicho de Atuação</label>
                <input 
                  name="niche"
                  value={formData.niche || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="Ex: Estética, E-commerce"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Origem (Fonte)</label>
                <select 
                  name="source"
                  value={formData.source || 'outro'}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                >
                  <option value="google">Google</option>
                  <option value="instagram">Instagram</option>
                  <option value="indicacao">Indicação</option>
                  <option value="site">Site</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="outro">Outro</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Temperatura</label>
                <select 
                  name="temperature"
                  value={formData.temperature || 'cold'}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                >
                  <option value="hot">🔥 Quente</option>
                  <option value="warm">🟡 Morno</option>
                  <option value="cold">🔵 Frio</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Valor Estimado (R$)</label>
                <input 
                  type="number"
                  name="estimated_value"
                  value={formData.estimated_value || 0}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                />
              </div>
            </div>
            <div className="mt-6 space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Objeções / Desafios</label>
              <textarea 
                name="objections"
                value={formData.objections || ''}
                onChange={handleChange}
                rows={2}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors resize-none text-black"
                placeholder="Quais as principais barreiras para o fechamento?"
              />
            </div>
          </section>

          {/* Informações da Empresa */}
          <section>
            <div className="flex items-center gap-2 mb-4 text-blue-600">
              <Building2 className="w-4 h-4" />
              <h3 className="text-sm font-bold uppercase tracking-wider">Informações da Empresa</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Razão Social</label>
                <input 
                  name="company_name"
                  value={formData.company_name || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="Nome oficial da empresa"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Nome Fantasia</label>
                <input 
                  name="trade_name"
                  value={formData.trade_name || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="Como a empresa é conhecida"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">CNPJ</label>
                <input 
                  name="cnpj"
                  value={formData.cnpj || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="00.000.000/0000-00"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">E-mail Comercial</label>
                <input 
                  name="business_email"
                  value={formData.business_email || ''}
                  onChange={handleChange}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                  placeholder="contato@empresa.com"
                />
              </div>
            </div>
            <div className="mt-6 space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Endereço Completo</label>
              <input 
                name="address"
                value={formData.address || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-colors text-black"
                placeholder="Rua, Número, Bairro, Cidade - UF"
              />
            </div>
          </section>

          {/* Histórico */}
          {lead.id && (
            <section>
              <div className="flex items-center gap-2 mb-4 text-emerald-600">
                <History className="w-4 h-4" />
                <h3 className="text-sm font-bold uppercase tracking-wider">Histórico de Atividades</h3>
              </div>
              <div className="space-y-4">
                {(formData.history || []).length === 0 ? (
                  <p className="text-xs text-gray-500 italic">Nenhuma atividade registrada ainda.</p>
                ) : (
                  formData.history?.slice().reverse().map((item: any, idx: number) => (
                    <div key={idx} className="flex gap-4 group">
                      <div className="flex flex-col items-center">
                        <div className="w-2 h-2 rounded-full bg-brand mt-1.5"></div>
                        {idx !== (formData.history?.length || 0) - 1 && <div className="w-px flex-1 bg-gray-100 my-1"></div>}
                      </div>
                      <div className="flex-1 pb-4">
                        <p className="text-sm font-medium text-black">{item.action}</p>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500">
                          <span className="font-bold text-brand">{item.user_name}</span>
                          <span>•</span>
                          <span>{new Date(item.date?.seconds * 1000).toLocaleString('pt-BR')}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </form>

        <div className="p-6 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
          {lead.id ? (
            <button 
              type="button"
              onClick={onDelete}
              className="px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Excluir Lead
            </button>
          ) : <div></div>}
          <div className="flex items-center gap-3">
            <button 
              type="button"
              onClick={onClose}
              className="px-6 py-2 text-sm font-bold text-gray-500 hover:text-black transition-colors"
            >
              Cancelar
            </button>
            <button 
              onClick={handleSubmit}
              className="bg-brand hover:bg-brand-hover text-black px-8 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-brand/20 transition-all active:scale-95"
            >
              <Save className="w-4 h-4" />
              Salvar Alterações
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const StageSettingsModal = ({ stages, onClose, onSave }: { 
  stages: CRMStage[], 
  onClose: () => void, 
  onSave: (stages: CRMStage[]) => void 
}) => {
  const [localStages, setLocalStages] = useState<CRMStage[]>(stages);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setLocalStages((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const addStage = () => {
    const newStage: CRMStage = {
      id: `stage-${Date.now()}`,
      title: 'Nova Etapa',
      color: '#6366F1',
      order: localStages.length
    };
    setLocalStages([...localStages, newStage]);
  };

  const updateStage = (id: string, updates: Partial<CRMStage>) => {
    setLocalStages(localStages.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const removeStage = (id: string) => {
    if (localStages.length <= 1) return;
    setLocalStages(localStages.filter(s => s.id !== id));
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md">
      <div className="bg-white border border-gray-200 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-3">
            <Settings className="w-5 h-5 text-brand" />
            <h2 className="text-xl font-bold text-black">Configurar Etapas do CRM</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-4">
          <p className="text-sm text-gray-500 mb-6">
            Arraste para reordenar as etapas. Defina qual etapa representa um "Negócio Ganho" para converter leads em clientes automaticamente.
          </p>

          <DndContext 
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragEnd={handleDragEnd}
          >
            <SortableContext 
              items={localStages.map(s => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {localStages.map((stage) => (
                  <SortableStageItem 
                    key={stage.id} 
                    stage={stage} 
                    onUpdate={updateStage}
                    onRemove={removeStage}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <button 
            onClick={addStage}
            className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-gray-500 hover:border-brand hover:text-brand transition-all flex items-center justify-center gap-2 font-bold text-sm"
          >
            <Plus className="w-4 h-4" />
            Adicionar Nova Etapa
          </button>
        </div>

        <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-2 text-sm font-bold text-gray-500 hover:text-black">Cancelar</button>
          <button 
            onClick={() => onSave(localStages)}
            className="bg-brand hover:bg-brand-hover text-black px-8 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-brand/20"
          >
            <Save className="w-4 h-4" />
            Salvar Configurações
          </button>
        </div>
      </div>
    </div>
  );
};

const SortableStageItem = ({ stage, onUpdate, onRemove }: { 
  stage: CRMStage, 
  onUpdate: (id: string, updates: Partial<CRMStage>) => void,
  onRemove: (id: string) => void
}) => {
  const [showAutomations, setShowAutomations] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: stage.id });
  const style = { transform: CSS.Translate.toString(transform), transition };

  const addAutomation = (type: 'task' | 'webhook') => {
    const newAutomation: Automation = {
      type,
      config: type === 'task' ? { taskTitle: 'Nova tarefa para o lead' } : { webhookUrl: 'https://' }
    };
    onUpdate(stage.id, { automations: [...(stage.automations || []), newAutomation] });
  };

  const removeAutomation = (index: number) => {
    onUpdate(stage.id, { automations: (stage.automations || []).filter((_, i) => i !== index) });
  };

  const updateAutomation = (index: number, config: any) => {
    const newAutomations = [...(stage.automations || [])];
    newAutomations[index] = { ...newAutomations[index], config: { ...newAutomations[index].config, ...config } };
    onUpdate(stage.id, { automations: newAutomations });
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style}
      className="bg-white border border-gray-200 rounded-xl overflow-hidden"
    >
      <div className="flex items-center gap-4 p-4 group">
        <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-gray-300 group-hover:text-gray-500 transition-colors">
          <GripVertical className="w-5 h-5" />
        </button>

        <input 
          type="color" 
          value={stage.color}
          onChange={(e) => onUpdate(stage.id, { color: e.target.value })}
          className="w-8 h-8 rounded-lg bg-transparent border-none cursor-pointer overflow-hidden"
        />

        <input 
          value={stage.title}
          onChange={(e) => onUpdate(stage.id, { title: e.target.value })}
          className="flex-1 bg-transparent border-none outline-none text-sm font-bold focus:text-brand transition-colors text-black"
          placeholder="Nome da etapa"
        />

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowAutomations(!showAutomations)}
            className={`p-2 rounded-lg transition-all flex items-center gap-1.5 text-[10px] font-bold uppercase ${
              (stage.automations?.length || 0) > 0 
                ? 'bg-brand/10 text-brand-hover border border-brand/20' 
                : 'bg-gray-50 text-gray-400 border border-transparent hover:border-gray-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            {(stage.automations?.length || 0) > 0 ? `${stage.automations?.length} Automações` : 'Automações'}
            {showAutomations ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          <button 
            onClick={() => onUpdate(stage.id, { is_won_stage: !stage.is_won_stage })}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all ${
              stage.is_won_stage 
                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                : 'bg-gray-50 text-gray-500 border border-transparent hover:border-gray-200'
            }`}
          >
            <Trophy className="w-3 h-3" />
            {stage.is_won_stage ? 'Ganho' : 'Marcar Ganho'}
          </button>

          <button 
            onClick={() => onRemove(stage.id)}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showAutomations && (
        <div className="px-4 pb-4 border-t border-gray-50 bg-gray-50/30 space-y-3 pt-3">
          <div className="flex items-center justify-between">
            <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Automações Ativas</h4>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => addAutomation('task')}
                className="text-[10px] font-bold text-brand-hover hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Criar Tarefa
              </button>
              <button 
                onClick={() => addAutomation('webhook')}
                className="text-[10px] font-bold text-brand-hover hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Webhook
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {(stage.automations || []).length === 0 ? (
              <p className="text-[10px] text-gray-400 italic text-center py-2">Nenhuma automação configurada para esta etapa.</p>
            ) : (
              (stage.automations || []).map((automation, idx) => (
                <div key={idx} className="bg-white border border-gray-200 rounded-lg p-3 flex items-start gap-3 shadow-sm">
                  <div className={`p-1.5 rounded-md ${automation.type === 'task' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                    {automation.type === 'task' ? <CheckSquare className="w-3.5 h-3.5" /> : <Webhook className="w-3.5 h-3.5" />}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-gray-500 uppercase">
                        {automation.type === 'task' ? 'Criar Tarefa' : 'Enviar Webhook'}
                      </span>
                      <button onClick={() => removeAutomation(idx)} className="text-gray-400 hover:text-red-500">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    {automation.type === 'task' ? (
                      <input 
                        value={automation.config.taskTitle}
                        onChange={(e) => updateAutomation(idx, { taskTitle: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded px-2 py-1 text-xs focus:border-brand outline-none text-black"
                        placeholder="Título da tarefa..."
                      />
                    ) : (
                      <input 
                        value={automation.config.webhookUrl}
                        onChange={(e) => updateAutomation(idx, { webhookUrl: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded px-2 py-1 text-xs focus:border-brand outline-none text-black"
                        placeholder="https://api.exemplo.com/webhook"
                      />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function CRM() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stages, setStages] = useState<CRMStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Partial<Lead> | null>(null);
  const { user, profile } = useAuthStore();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    // Fetch Stages
    const stagesUnsubscribe = onSnapshot(query(collection(db, 'crm_stages'), orderBy('order', 'asc')), (snapshot) => {
      if (snapshot.empty) {
        // Initialize with defaults if empty
        const batch = writeBatch(db);
        DEFAULT_STAGES.forEach((s) => {
          const ref = doc(collection(db, 'crm_stages'), s.id);
          batch.set(ref, { ...s, created_at: serverTimestamp() });
        });
        batch.commit().catch(err => console.error("Error initializing stages:", err));
      } else {
        const stagesData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as CRMStage[];
        setStages(stagesData);
      }
    });

    const q = query(collection(db, 'leads'), orderBy('created_at', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const leadsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Lead[];
      setLeads(leadsData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'leads');
    });

    return () => {
      stagesUnsubscribe();
      unsubscribe();
    };
  }, []);

  const createClientFromLead = async (lead: Lead) => {
    try {
      // Check if client already exists to avoid duplicates
      const clientsRef = collection(db, 'clients');
      const q = query(clientsRef); // In a real app, we'd check by email or CNPJ
      const snapshot = await getDocs(q);
      const exists = snapshot.docs.some(doc => doc.data().email === lead.email && lead.email !== "");
      
      if (exists) return;

      await addDoc(collection(db, 'clients'), {
        name: lead.name,
        company: lead.company_name || lead.trade_name || 'Empresa do Lead',
        email: lead.email || lead.business_email || '',
        monthly_value: lead.estimated_value || 0,
        status: 'active',
        health: 'good',
        products_closed: lead.product_interest ? [lead.product_interest] : [],
        team_id: lead.team_id || '',
        created_at: serverTimestamp()
      });
    } catch (error) {
      console.error("Error creating client from lead:", error);
    }
  };

  const executeAutomations = async (stage: CRMStage, lead: Lead) => {
    if (!stage.automations || stage.automations.length === 0) return;

    for (const automation of stage.automations) {
      if (automation.type === 'task') {
        try {
          await addDoc(collection(db, 'tasks'), {
            title: automation.config.taskTitle || `Tarefa para o lead ${lead.name}`,
            description: `Automação disparada ao mover lead ${lead.name} para a etapa ${stage.title}.`,
            status: 'pending',
            priority: 'medium',
            assigned_to: user?.uid,
            assigned_name: profile?.full_name || user?.displayName,
            related_lead_id: lead.id,
            related_lead_name: lead.name,
            due_date: new Date().toISOString().split('T')[0],
            created_at: serverTimestamp()
          });
        } catch (error) {
          console.error("Error executing task automation:", error);
        }
      } else if (automation.type === 'webhook') {
        try {
          if (automation.config.webhookUrl && automation.config.webhookUrl.startsWith('http')) {
            await fetch(automation.config.webhookUrl, {
              method: 'POST',
              mode: 'no-cors', // Use no-cors to avoid preflight issues for simple webhooks
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                event: 'lead_stage_changed',
                stage: stage.title,
                lead: {
                  id: lead.id,
                  name: lead.name,
                  email: lead.email,
                  phone: lead.phone,
                  company: lead.company_name || lead.trade_name
                },
                timestamp: new Date().toISOString()
              })
            });
          }
        } catch (error) {
          console.error("Error executing webhook automation:", error);
        }
      }
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const lead = leads.find(l => l.id === active.id);
    if (lead) setActiveLead(lead);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveLead(null);

    if (!over) return;

    const leadId = active.id as string;
    const overId = over.id as string;

    // Check if dropped over a stage or another lead
    let newStageId = overId;
    if (!stages.find(s => s.id === overId)) {
      const overLead = leads.find(l => l.id === overId);
      if (overLead) newStageId = overLead.pipeline_stage;
    }

    const lead = leads.find(l => l.id === leadId);
    if (lead && lead.pipeline_stage !== newStageId) {
      try {
        const targetStage = stages.find(s => s.id === newStageId);
        const stageTitle = targetStage?.title;
        
        await updateDoc(doc(db, 'leads', leadId), {
          pipeline_stage: newStageId,
          history: arrayUnion({
            date: new Date(),
            action: `Mudou para o estágio: ${stageTitle}`,
            user_id: user?.uid,
            user_name: profile?.full_name || user?.displayName
          })
        });

        // If moved to a "Won" stage, create a client
        if (targetStage?.is_won_stage) {
          await createClientFromLead(lead);
        }

        // Execute automations
        if (targetStage) {
          await executeAutomations(targetStage, lead);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `leads/${leadId}`);
      }
    }
  };

  const handleSaveLead = async (data: Partial<Lead>) => {
    try {
      if (data.id) {
        const { id, ...updateData } = data;
        const oldLead = leads.find(l => l.id === id);
        
        await updateDoc(doc(db, 'leads', id), {
          ...updateData,
          history: arrayUnion({
            date: new Date(),
            action: 'Informações atualizadas',
            user_id: user?.uid,
            user_name: profile?.full_name || user?.displayName
          })
        });

        // Check if stage changed to a "Won" stage
        const targetStage = stages.find(s => s.id === data.pipeline_stage);
        if (targetStage?.is_won_stage && oldLead?.pipeline_stage !== data.pipeline_stage) {
          await createClientFromLead({ ...oldLead, ...data } as Lead);
        }

        // Execute automations if stage changed
        if (targetStage && oldLead?.pipeline_stage !== data.pipeline_stage) {
          await executeAutomations(targetStage, { ...oldLead, ...data } as Lead);
        }
      } else {
        const newLeadRef = await addDoc(collection(db, 'leads'), {
          ...data,
          pipeline_stage: data.pipeline_stage || (stages[0]?.id || 'new'),
          created_at: serverTimestamp(),
          assigned_to: user?.uid,
          history: [{
            date: new Date(),
            action: 'Lead criado no sistema',
            user_id: user?.uid,
            user_name: profile?.full_name || user?.displayName
          }]
        });

        // If created directly in a "Won" stage
        const targetStage = stages.find(s => s.id === data.pipeline_stage);
        if (targetStage?.is_won_stage) {
          const newLead = { ...data, id: newLeadRef.id } as Lead;
          await createClientFromLead(newLead);
        }

        // Execute automations for initial stage
        if (targetStage) {
          const newLead = { ...data, id: newLeadRef.id } as Lead;
          await executeAutomations(targetStage, newLead);
        }
      }
      setIsModalOpen(false);
      setSelectedLead(null);
    } catch (error) {
      handleFirestoreError(error, data.id ? OperationType.UPDATE : OperationType.CREATE, 'leads');
    }
  };

  const handleSaveStages = async (newStages: CRMStage[]) => {
    try {
      const batch = writeBatch(db);
      
      // Delete old stages that are not in the new list
      const currentStageIds = stages.map(s => s.id);
      const newStageIds = newStages.map(s => s.id);
      const toDelete = currentStageIds.filter(id => !newStageIds.includes(id));
      
      toDelete.forEach(id => {
        batch.delete(doc(db, 'crm_stages', id));
      });

      // Update or Create stages
      newStages.forEach((s, index) => {
        const ref = doc(db, 'crm_stages', s.id);
        batch.set(ref, {
          ...s,
          order: index,
          created_at: s.id.startsWith('stage-') ? serverTimestamp() : (stages.find(os => os.id === s.id)?.created_at || serverTimestamp())
        });
      });

      await batch.commit();
      setIsSettingsOpen(false);
    } catch (error) {
      console.error("Error saving stages:", error);
      alert("Erro ao salvar configurações de etapas.");
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este lead?')) return;
    try {
      await deleteDoc(doc(db, 'leads', id));
      setIsModalOpen(false);
      setSelectedLead(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `leads/${id}`);
    }
  };

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black">Pipeline de Vendas</h1>
          <p className="text-gray-500">Gerencie seus leads e oportunidades em tempo real.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 text-gray-500 hover:text-black hover:bg-gray-100 rounded-lg transition-all"
            title="Configurar Etapas"
          >
            <Settings className="w-5 h-5" />
          </button>
          <button 
            onClick={() => {
              setSelectedLead({ pipeline_stage: stages[0]?.id || 'new', temperature: 'cold', estimated_value: 0 });
              setIsModalOpen(true);
            }}
            className="bg-brand hover:bg-brand-hover text-black px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand/20 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Novo Lead
          </button>
        </div>
      </div>

      <DndContext 
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 overflow-x-auto pb-4 custom-scrollbar">
          <div className="flex gap-6 h-full min-w-max">
            {stages.map((stage) => (
              <DroppableStage 
                key={stage.id}
                stage={stage}
                leads={leads.filter(l => l.pipeline_stage === stage.id)}
                onLeadClick={(lead) => {
                  setSelectedLead(lead);
                  setIsModalOpen(true);
                }}
                onAddClick={() => {
                  setSelectedLead({ pipeline_stage: stage.id, temperature: 'cold', estimated_value: 0 });
                  setIsModalOpen(true);
                }}
              />
            ))}
          </div>
        </div>

        <DragOverlay dropAnimation={{
          sideEffects: defaultDropAnimationSideEffects({
            styles: {
              active: {
                opacity: '0.5',
              },
            },
          }),
        }}>
          {activeLead ? (
            <div className="bg-white border border-brand p-4 rounded-xl shadow-2xl w-72 rotate-3 scale-105 pointer-events-none">
              <h4 className="font-bold text-sm mb-1 text-black">{activeLead.name}</h4>
              <p className="text-xs text-gray-500">{activeLead.company_name || 'Empresa'}</p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {isModalOpen && selectedLead && (
        <LeadModal 
          lead={selectedLead} 
          onClose={() => {
            setIsModalOpen(false);
            setSelectedLead(null);
          }}
          onSave={handleSaveLead}
          onDelete={() => selectedLead.id && handleDeleteLead(selectedLead.id)}
        />
      )}

      {isSettingsOpen && (
        <StageSettingsModal 
          stages={stages}
          onClose={() => setIsSettingsOpen(false)}
          onSave={handleSaveStages}
        />
      )}
    </div>
  );
}

