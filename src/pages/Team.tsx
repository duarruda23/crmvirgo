import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  Mail, 
  Shield, 
  MoreVertical, 
  UserPlus,
  Settings2,
  CheckCircle2,
  XCircle,
  X,
  Send,
  Loader2
} from 'lucide-react';
import { collection, onSnapshot, doc, updateDoc, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuthStore } from '../authStore';

interface Member {
  id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'leader' | 'collaborator';
  team_id?: string;
  is_active: boolean;
  avatar_url?: string;
}

const InviteModal = ({ onClose }: { onClose: () => void }) => {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('collaborator');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await addDoc(collection(db, 'invitations'), {
        email,
        role,
        invited_at: serverTimestamp(),
        status: 'pending'
      });
      setSuccess(true);
      setTimeout(onClose, 2000);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'invitations');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white border border-gray-200 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <h2 className="text-xl font-bold text-black">Convidar Membro</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg transition-colors text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleInvite} className="p-6 space-y-6">
          {success ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-black">Convite Enviado!</h3>
                <p className="text-gray-500 text-sm">O convite para {email} foi registrado.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">E-mail do Convidado</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input 
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="exemplo@email.com"
                    className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:border-brand outline-none transition-all text-black"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase">Papel no Sistema</label>
                <select 
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:border-brand outline-none transition-all text-black"
                >
                  <option value="collaborator">Colaborador</option>
                  <option value="leader">Líder de Equipe</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2.5 text-sm font-bold text-gray-500 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={sending}
                  className="flex-1 bg-brand hover:bg-brand-hover disabled:opacity-50 text-black px-4 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand/10 transition-all active:scale-95"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {sending ? 'Enviando...' : 'Enviar Convite'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

const RoleBadge = ({ role }: { role: string }) => {
  const styles: any = {
    admin: 'bg-brand/10 text-black',
    leader: 'bg-blue-50 text-blue-600',
    collaborator: 'bg-emerald-50 text-emerald-600',
  };
  const labels: any = {
    admin: 'Administrador',
    leader: 'Líder de Equipe',
    collaborator: 'Colaborador',
  };
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${styles[role]}`}>
      {labels[role]}
    </span>
  );
};

export default function Team() {
  const { profile } = useAuthStore();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'profiles'), orderBy('full_name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const membersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Member[];
      setMembers(membersData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'profiles');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const toggleStatus = async (member: Member) => {
    if (profile?.role !== 'admin') {
      alert('Apenas administradores podem alterar o status de membros.');
      return;
    }

    try {
      await updateDoc(doc(db, 'profiles', member.id), {
        is_active: !member.is_active
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `profiles/${member.id}`);
    }
  };

  const changeRole = async (member: Member, newRole: string) => {
    if (profile?.role !== 'admin') {
      alert('Apenas administradores podem alterar papéis de membros.');
      return;
    }

    try {
      await updateDoc(doc(db, 'profiles', member.id), {
        role: newRole
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `profiles/${member.id}`);
    }
  };

  const filteredMembers = members.filter(m => 
    m.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black">Equipe</h1>
          <p className="text-gray-500">Gerencie membros e permissões da agência.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsInviteModalOpen(true)}
            className="bg-brand hover:bg-brand-hover text-black px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Convidar Membro
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <p className="text-gray-500 text-sm font-medium">Total de Membros</p>
          <h3 className="text-2xl font-bold mt-1 text-black">{members.length}</h3>
        </div>
        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <p className="text-gray-500 text-sm font-medium">Ativos</p>
          <h3 className="text-2xl font-bold mt-1 text-emerald-600">{members.filter(m => m.is_active).length}</h3>
        </div>
        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <p className="text-gray-500 text-sm font-medium">Pendentes</p>
          <h3 className="text-2xl font-bold mt-1 text-amber-600">{members.filter(m => !m.is_active).length}</h3>
        </div>
        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <p className="text-gray-500 text-sm font-medium">Administradores</p>
          <h3 className="text-2xl font-bold mt-1 text-brand-hover">{members.filter(m => m.role === 'admin').length}</h3>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-gray-200">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar membros..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-brand transition-colors text-black"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-bold">Membro</th>
                <th className="px-6 py-4 font-bold">Papel</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-500">Carregando equipe...</td>
                </tr>
              ) : filteredMembers.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {member.avatar_url ? (
                        <img src={member.avatar_url} className="w-10 h-10 rounded-full border border-gray-200" alt="" />
                      ) : (
                        <div className="w-10 h-10 bg-brand/10 rounded-full flex items-center justify-center text-black font-bold">
                          {member.full_name[0]}
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-sm text-black">{member.full_name}</p>
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <Mail className="w-3 h-3" />
                          {member.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <select 
                      value={member.role}
                      onChange={(e) => changeRole(member, e.target.value)}
                      className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer hover:text-brand-hover text-black"
                    >
                      <option value="admin">Administrador</option>
                      <option value="leader">Líder</option>
                      <option value="collaborator">Colaborador</option>
                    </select>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${member.is_active ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                      <span className="text-xs text-gray-600">{member.is_active ? 'Ativo' : 'Pendente'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={() => toggleStatus(member)}
                        className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-colors flex items-center gap-1.5 ${
                          member.is_active 
                            ? 'bg-red-50 text-red-600 hover:bg-red-100' 
                            : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        }`}
                      >
                        {member.is_active ? <XCircle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        {member.is_active ? 'Desativar' : 'Aprovar'}
                      </button>
                      <button className="p-2 hover:bg-gray-100 rounded-lg text-gray-400">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isInviteModalOpen && (
        <InviteModal onClose={() => setIsInviteModalOpen(false)} />
      )}
    </div>
  );
}

