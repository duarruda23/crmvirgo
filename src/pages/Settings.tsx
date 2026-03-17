import React, { useState, useEffect } from 'react';
import { 
  User, 
  Building2, 
  Bell, 
  Shield, 
  Palette, 
  Globe, 
  Database,
  ChevronRight,
  Save,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuthStore } from '../authStore';

interface AgencySettings {
  agency_name: string;
  website: string;
  logo_url: string;
  notifications: {
    new_leads: boolean;
    deadlines: boolean;
    comments: boolean;
    approvals: boolean;
  };
  security: {
    two_factor: boolean;
  };
}

const DEFAULT_SETTINGS: AgencySettings = {
  agency_name: 'Virgo Hub',
  website: 'https://virgo.com.br',
  logo_url: '',
  notifications: {
    new_leads: true,
    deadlines: true,
    comments: true,
    approvals: false,
  },
  security: {
    two_factor: false,
  }
};

const SettingSection = ({ icon: Icon, title, description, children }: any) => (
  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
    <div className="p-6 border-b border-gray-200 flex items-start gap-4 bg-gray-50/50">
      <div className="p-2 bg-brand/10 rounded-lg">
        <Icon className="w-5 h-5 text-brand-hover" />
      </div>
      <div>
        <h3 className="font-bold text-lg text-black">{title}</h3>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
    </div>
    <div className="p-6">
      {children}
    </div>
  </div>
);

export default function Settings() {
  const { profile } = useAuthStore();
  const [settings, setSettings] = useState<AgencySettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'agency'), (docSnap) => {
      if (docSnap.exists()) {
        setSettings(docSnap.data() as AgencySettings);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings/agency');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSave = async () => {
    if (profile?.role !== 'admin') {
      alert('Apenas administradores podem alterar as configurações da agência.');
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'agency'), settings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/agency');
    } finally {
      setSaving(false);
    }
  };

  const updateNotification = (key: keyof AgencySettings['notifications']) => {
    setSettings(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: !prev.notifications[key]
      }
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 text-brand animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black">Configurações</h1>
          <p className="text-gray-500">Ajuste as preferências do sistema e da sua conta.</p>
        </div>
        {saveSuccess && (
          <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-4 py-2 rounded-lg animate-in fade-in slide-in-from-top-2 border border-emerald-100">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-sm font-bold">Configurações salvas!</span>
          </div>
        )}
      </div>

      <div className="space-y-6">
        <SettingSection 
          icon={Building2} 
          title="Perfil da Agência" 
          description="Informações públicas e identidade visual da Virgo."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-500">Nome da Agência</label>
              <input 
                type="text" 
                value={settings.agency_name} 
                onChange={(e) => setSettings(prev => ({ ...prev, agency_name: e.target.value }))}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-brand transition-colors text-black" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-500">Website</label>
              <input 
                type="text" 
                value={settings.website} 
                onChange={(e) => setSettings(prev => ({ ...prev, website: e.target.value }))}
                className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-brand transition-colors text-black" 
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-gray-500">Logo da Empresa (URL)</label>
              <div className="flex items-center gap-4">
                {settings.logo_url ? (
                  <img src={settings.logo_url} className="w-16 h-16 rounded-xl object-cover border border-gray-200" alt="Logo" />
                ) : (
                  <div className="w-16 h-16 bg-black rounded-xl flex items-center justify-center font-bold text-2xl text-brand shadow-lg shadow-black/10">
                    {settings.agency_name[0]}
                  </div>
                )}
                <div className="flex-1">
                  <input 
                    type="text" 
                    placeholder="https://exemplo.com/logo.png"
                    value={settings.logo_url}
                    onChange={(e) => setSettings(prev => ({ ...prev, logo_url: e.target.value }))}
                    className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-brand transition-colors text-black"
                  />
                </div>
                {settings.logo_url && (
                  <button 
                    onClick={() => setSettings(prev => ({ ...prev, logo_url: '' }))}
                    className="text-sm text-red-500 hover:underline"
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>
          </div>
        </SettingSection>

        <SettingSection 
          icon={Bell} 
          title="Notificações" 
          description="Escolha como e quando você quer ser notificado."
        >
          <div className="space-y-4">
            {[
              { key: 'new_leads', label: 'Novos leads atribuídos', desc: 'Receba um alerta quando um novo lead for designado a você.' },
              { key: 'deadlines', label: 'Prazos de entrega', desc: 'Lembretes automáticos 24h antes do deadline.' },
              { key: 'comments', label: 'Comentários em tarefas', desc: 'Notifique quando alguém comentar em uma tarefa sua.' },
              { key: 'approvals', label: 'Aprovações de clientes', desc: 'Alertas quando um cliente aprovar ou solicitar revisão.' },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                <div>
                  <p className="font-medium text-sm text-black">{item.label}</p>
                  <p className="text-xs text-gray-500">{item.desc}</p>
                </div>
                <button 
                  onClick={() => updateNotification(item.key as keyof AgencySettings['notifications'])}
                  className={`relative inline-flex items-center h-6 w-11 rounded-full transition-colors focus:outline-none ${
                    settings.notifications[item.key as keyof AgencySettings['notifications']] ? 'bg-brand' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.notifications[item.key as keyof AgencySettings['notifications']] ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </SettingSection>

        <SettingSection 
          icon={Shield} 
          title="Segurança e Acesso" 
          description="Gerencie permissões globais e autenticação."
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl group transition-all">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-gray-400 group-hover:text-brand-hover" />
                <div className="text-left">
                  <p className="font-bold text-sm text-black">Autenticação em Duas Etapas</p>
                  <p className="text-xs text-gray-500">Adicione uma camada extra de segurança à sua conta.</p>
                </div>
              </div>
              <button 
                onClick={() => setSettings(prev => ({ ...prev, security: { ...prev.security, two_factor: !prev.security.two_factor } }))}
                className={`relative inline-flex items-center h-6 w-11 rounded-full transition-colors focus:outline-none ${
                  settings.security.two_factor ? 'bg-brand' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.security.two_factor ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <button className="w-full flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl hover:border-brand/50 transition-all group">
              <div className="flex items-center gap-3">
                <Database className="w-5 h-5 text-gray-400 group-hover:text-brand-hover" />
                <div className="text-left">
                  <p className="font-bold text-sm text-black">Exportar Dados do Sistema</p>
                  <p className="text-xs text-gray-500">Baixe um backup completo de todos os dados da agência.</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </SettingSection>

        <div className="flex justify-end gap-4">
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-white border border-gray-200 rounded-lg font-bold hover:bg-gray-50 transition-colors text-gray-500"
          >
            Descartar
          </button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed text-black rounded-lg font-bold flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-brand/10"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </div>
    </div>
  );
}
