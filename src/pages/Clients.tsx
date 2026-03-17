import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreHorizontal, 
  ExternalLink, 
  FileText, 
  CheckCircle2, 
  X,
  Save,
  Trash2,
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
  writeBatch
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuthStore } from '../authStore';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { BulkImportModal } from '../components/BulkImportModal';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Client {
  id: string;
  name: string;
  company: string;
  email: string;
  monthly_value: number;
  status: 'active' | 'paused' | 'churn';
  health: 'good' | 'attention' | 'critical';
  contract_url: string;
  products_closed: string[];
  team_id: string;
  created_at: any;
}

const StatusBadge = ({ status }: { status: string }) => {
  const styles: any = {
    active: 'bg-emerald-500/10 text-emerald-500',
    paused: 'bg-amber-500/10 text-amber-500',
    churn: 'bg-red-500/10 text-red-500',
  };
  const labels: any = {
    active: 'Ativo',
    paused: 'Pausado',
    churn: 'Cancelado',
  };
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${styles[status]}`}>
      {labels[status]}
    </span>
  );
};

const HealthIndicator = ({ health }: { health: string }) => {
  const colors: any = {
    good: 'bg-emerald-500',
    attention: 'bg-amber-500',
    critical: 'bg-red-500',
  };
  return (
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full ${colors[health]}`}></div>
      <span className="text-xs capitalize">{health === 'good' ? 'Bom' : health === 'attention' ? 'Atenção' : 'Crítico'}</span>
    </div>
  );
};

const ClientModal = ({ client, onClose, onSave, onDelete }: { 
  client: Partial<Client>, 
  onClose: () => void, 
  onSave: (data: any) => void,
  onDelete?: () => void
}) => {
  const [formData, setFormData] = useState<Partial<Client>>(client);
  const [availableProducts, setAvailableProducts] = useState<{id: string, name: string}[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const products = snapshot.docs.map(doc => ({
        id: doc.id,
        name: doc.data().name
      }));
      setAvailableProducts(products);
    });
    return () => unsubscribe();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'monthly_value' ? Number(value) : value }));
  };

  const toggleProduct = (productName: string) => {
    const currentProducts = formData.products_closed || [];
    if (currentProducts.includes(productName)) {
      setFormData(prev => ({
        ...prev,
        products_closed: currentProducts.filter(p => p !== productName)
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        products_closed: [...currentProducts, productName]
      }));
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white border border-gray-200 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <h2 className="text-xl font-bold text-black">{client.id ? 'Editar Cliente' : 'Novo Cliente'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Nome</label>
              <input 
                name="name"
                value={formData.name || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Empresa</label>
              <input 
                name="company"
                value={formData.company || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">E-mail</label>
              <input 
                name="email"
                value={formData.email || ''}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Valor Mensal (R$)</label>
              <input 
                type="number"
                name="monthly_value"
                value={formData.monthly_value || 0}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Status</label>
              <select 
                name="status"
                value={formData.status || 'active'}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
              >
                <option value="active">Ativo</option>
                <option value="paused">Pausado</option>
                <option value="churn">Cancelado</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-500 uppercase">Saúde</label>
              <select 
                name="health"
                value={formData.health || 'good'}
                onChange={handleChange}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
              >
                <option value="good">Bom</option>
                <option value="attention">Atenção</option>
                <option value="critical">Crítico</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase">URL do Contrato</label>
            <input 
              name="contract_url"
              value={formData.contract_url || ''}
              onChange={handleChange}
              placeholder="https://link-do-contrato.com"
              className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:border-brand outline-none text-black"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-gray-500 uppercase">Produtos Fechados</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {availableProducts.map((product) => {
                const isSelected = (formData.products_closed || []).includes(product.name);
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => toggleProduct(product.name)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all",
                      isSelected 
                        ? "bg-brand/10 border-brand text-black" 
                        : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
                    )}
                  >
                    <div className={cn(
                      "w-4 h-4 rounded border flex items-center justify-center transition-colors",
                      isSelected ? "bg-brand border-brand" : "border-gray-300"
                    )}>
                      {isSelected && <CheckCircle2 className="w-3 h-3 text-black" />}
                    </div>
                    <span className="truncate">{product.name}</span>
                  </button>
                );
              })}
              {availableProducts.length === 0 && (
                <div className="col-span-full py-4 text-center border border-dashed border-gray-200 rounded-xl">
                  <p className="text-xs text-gray-400">Nenhum produto cadastrado no catálogo.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
          {client.id ? (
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
              onClick={() => onSave(formData)}
              className="bg-brand hover:bg-brand-hover text-black px-6 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg shadow-brand/20"
            >
              <Save className="w-4 h-4" />
              Salvar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Partial<Client> | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { user, profile } = useAuthStore();

  useEffect(() => {
    const q = query(collection(db, 'clients'), orderBy('created_at', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const clientsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Client[];
      setClients(clientsData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'clients');
    });

    return () => unsubscribe();
  }, []);

  const handleSave = async (data: Partial<Client>) => {
    try {
      if (data.id) {
        const { id, ...updateData } = data;
        await updateDoc(doc(db, 'clients', id), updateData);
      } else {
        await addDoc(collection(db, 'clients'), {
          ...data,
          created_at: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setSelectedClient(null);
    } catch (error) {
      handleFirestoreError(error, data.id ? OperationType.UPDATE : OperationType.CREATE, 'clients');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Excluir este cliente?')) return;
    try {
      await deleteDoc(doc(db, 'clients', id));
      setIsModalOpen(false);
      setSelectedClient(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `clients/${id}`);
    }
  };

  const handleImportClients = async (data: any[]) => {
    const batch = writeBatch(db);
    data.forEach(item => {
      const newClientRef = doc(collection(db, 'clients'));
      batch.set(newClientRef, {
        name: item.name || 'Cliente Importado',
        company: item.company || '',
        email: item.email || '',
        monthly_value: Number(item.monthly_value) || 0,
        status: (['active', 'paused', 'churn'].includes(item.status) ? item.status : 'active'),
        health: (['good', 'attention', 'critical'].includes(item.health) ? item.health : 'good'),
        contract_url: item.contract_url || '',
        products_closed: item.products_closed ? item.products_closed.split(',').map((p: string) => p.trim()) : [],
        team_id: profile?.team_id || '',
        created_at: serverTimestamp()
      });
    });
    await batch.commit();
  };

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.company.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black">Clientes (TATA)</h1>
          <p className="text-gray-500">Table of Tasks & Active Contracts.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
            Importar Clientes
          </button>
          <button 
            onClick={() => {
              setSelectedClient({ status: 'active', health: 'good', monthly_value: 0, products_closed: [] });
              setIsModalOpen(true);
            }}
            className="bg-brand hover:bg-brand-hover text-black px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-lg shadow-brand/20"
          >
            <Plus className="w-4 h-4" />
            Novo Cliente
          </button>
        </div>
      </div>

      {isImportModalOpen && (
        <BulkImportModal 
          title="Importar Clientes"
          onClose={() => setIsImportModalOpen(false)}
          onImport={handleImportClients}
          templateFilename="modelo_clientes_virgo.csv"
          templateData={[{
            name: 'João Silva',
            company: 'Empresa Exemplo LTDA',
            email: 'joao@exemplo.com',
            monthly_value: 5000,
            status: 'active',
            health: 'good',
            contract_url: 'https://link-do-contrato.com',
            products_closed: 'Gestão de Tráfego, SEO'
          }]}
          fields={[
            { key: 'name', label: 'Nome', required: true },
            { key: 'company', label: 'Empresa', required: true },
            { key: 'email', label: 'E-mail' }
          ]}
        />
      )}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between gap-4 bg-gray-50/50">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar clientes..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-brand transition-colors text-black"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-[10px] uppercase tracking-widest">
                <th className="px-6 py-4 font-bold">Cliente / Empresa</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold">Contrato</th>
                <th className="px-6 py-4 font-bold">Produtos Fechados</th>
                <th className="px-6 py-4 font-bold">Saúde</th>
                <th className="px-6 py-4 font-bold text-right">Valor Mensal</th>
                <th className="px-6 py-4 font-bold text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredClients.map((client) => (
                <tr key={client.id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-brand/10 rounded-lg flex items-center justify-center text-black font-bold text-sm">
                        {client.name[0]}
                      </div>
                      <div>
                        <p className="font-bold text-sm text-black">{client.name}</p>
                        <p className="text-xs text-gray-500">{client.company}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={client.status} />
                  </td>
                  <td className="px-6 py-4">
                    {client.contract_url ? (
                      <a 
                        href={client.contract_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs text-brand hover:text-brand-hover font-medium"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Ver Contrato
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400 italic">Sem contrato</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {(client.products_closed || []).map((p, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 bg-gray-100 border border-gray-200 rounded text-gray-600 font-medium">
                          {p}
                        </span>
                      ))}
                      {(client.products_closed || []).length === 0 && (
                        <span className="text-xs text-gray-400 opacity-50">-</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <HealthIndicator health={client.health} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <p className="text-sm font-bold text-emerald-600">
                      {client.monthly_value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={() => {
                          setSelectedClient(client);
                          setIsModalOpen(true);
                        }}
                        className="p-2 hover:bg-brand/10 hover:text-black rounded-lg transition-colors text-gray-400"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center gap-2">
                      <AlertCircle className="w-8 h-8 opacity-20" />
                      <p>Nenhum cliente encontrado.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && selectedClient && (
        <ClientModal 
          client={selectedClient}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedClient(null);
          }}
          onSave={handleSave}
          onDelete={() => selectedClient.id && handleDelete(selectedClient.id)}
        />
      )}
    </div>
  );
}

