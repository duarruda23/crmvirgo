import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './authStore';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import CRM from './pages/CRM';
import Clients from './pages/Clients';
import Projects from './pages/Projects';
import Deliveries from './pages/Deliveries';
import Products from './pages/Products';
import Tasks from './pages/Tasks';
import Team from './pages/Team';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Clock } from 'lucide-react';

const Login = () => {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Check if profile exists, if not create it
      const profileRef = doc(db, 'profiles', user.uid);
      const profileSnap = await getDoc(profileRef);
      
      if (!profileSnap.exists()) {
        const isDefaultAdmin = user.email === "arrudaeduardo53@gmail.com";
        await setDoc(profileRef, {
          full_name: user.displayName || 'Usuário',
          email: user.email,
          role: isDefaultAdmin ? 'admin' : 'collaborator',
          created_at: serverTimestamp(),
          is_active: isDefaultAdmin, // Only default admin is active by default
          avatar_url: user.photoURL || ''
        });
      }
    } catch (error) {
      console.error('Login error:', error);
      // If it's a permission error during profile check/creation
      if (error instanceof Error && error.message.includes('permission-denied')) {
        // handleFirestoreError will throw, which ErrorBoundary will catch
        handleFirestoreError(error, OperationType.WRITE, `profiles/NEW`);
      }
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-gray-200 p-8 rounded-2xl shadow-xl text-center">
        <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center font-bold text-3xl text-brand mx-auto mb-6 shadow-lg shadow-black/10">V</div>
        <h1 className="text-3xl font-bold mb-2 tracking-tight text-black">Virgo Hub</h1>
        <p className="text-gray-500 mb-8">Gestão inteligente para sua agência.</p>
        
        <button 
          onClick={handleLogin}
          className="w-full bg-black text-white hover:bg-gray-900 py-3 rounded-xl font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98]"
        >
          <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
          Entrar com Google
        </button>
        
        <p className="mt-8 text-xs text-gray-400">
          Ao entrar, você concorda com nossos Termos de Serviço e Política de Privacidade.
        </p>
      </div>
    </div>
  );
};

export default function App() {
  const { user, profile, loading, initialized, init } = useAuthStore();

  useEffect(() => {
    init();
  }, [init]);

  if (!initialized || (user && loading)) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-brand border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // If user is logged in but profile is not active
  if (user && profile && !profile.is_active) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-gray-200 p-8 rounded-2xl text-center shadow-xl">
          <div className="w-16 h-16 bg-brand/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <Clock className="w-8 h-8 text-brand-hover" />
          </div>
          <h1 className="text-2xl font-bold mb-2 text-black">Acesso Pendente</h1>
          <p className="text-gray-500 mb-8">
            Seu perfil foi criado com sucesso, mas ainda aguarda a aprovação de um administrador.
          </p>
          <button 
            onClick={() => auth.signOut()}
            className="text-sm text-brand-hover hover:underline font-medium"
          >
            Sair e entrar com outra conta
          </button>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          {!user ? (
            <Route path="*" element={<Login />} />
          ) : (
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="crm" element={<CRM />} />
              <Route path="clients" element={<Clients />} />
              <Route path="projects" element={<Projects />} />
              <Route path="deliveries" element={<Deliveries />} />
              <Route path="products" element={<Products />} />
              <Route path="tasks" element={<Tasks />} />
              <Route path="team" element={<Team />} />
              <Route path="reports" element={<Reports />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          )}
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
