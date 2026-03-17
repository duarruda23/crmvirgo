import React, { useEffect } from 'react';
import { 
  LayoutDashboard, 
  Target, 
  Users, 
  FolderKanban, 
  PackageCheck, 
  ShoppingBag,
  CheckSquare,
  UsersRound, 
  BarChart3, 
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  ChevronRight
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuthStore } from '../authStore';
import { useUIStore } from '../uiStore';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Layout() {
  const { profile, user } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', roles: ['admin', 'leader', 'collaborator'] },
    { icon: Target, label: 'CRM', path: '/crm', roles: ['admin', 'leader', 'collaborator'] },
    { icon: Users, label: 'Clientes', path: '/clients', roles: ['admin', 'leader', 'collaborator'] },
    { icon: FolderKanban, label: 'Projetos', path: '/projects', roles: ['admin', 'leader', 'collaborator'] },
    { icon: PackageCheck, label: 'Entregas', path: '/deliveries', roles: ['admin', 'leader', 'collaborator'] },
    { icon: ShoppingBag, label: 'Produtos', path: '/products', roles: ['admin', 'leader', 'collaborator'] },
    { icon: CheckSquare, label: 'Tarefas', path: '/tasks', roles: ['admin', 'leader', 'collaborator'] },
    { icon: UsersRound, label: 'Equipe', path: '/team', roles: ['admin', 'leader'] },
    { icon: BarChart3, label: 'Relatórios', path: '/reports', roles: ['admin'] },
    { icon: Settings, label: 'Configurações', path: '/settings', roles: ['admin'] },
  ];

  const filteredMenu = menuItems.filter(item => profile && item.roles.includes(profile.role));

  return (
    <div className="min-h-screen bg-white text-black flex">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-black border-r border-gray-800 transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0",
        !sidebarOpen && "-translate-x-full lg:hidden"
      )}>
        <div className="flex flex-col h-full">
          <div className="p-6 flex items-center gap-3">
            <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center font-bold text-black">V</div>
            <span className="text-xl font-bold tracking-tight text-white">Virgo Hub</span>
          </div>

          <nav className="flex-1 px-4 space-y-1">
            {filteredMenu.map((item) => (
              <NavLink
                key={item.label}
                to={item.path}
                className={({ isActive }) => cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors group",
                  isActive 
                    ? "bg-brand text-black" 
                    : "text-gray-400 hover:text-white hover:bg-gray-900"
                )}
              >
                <item.icon className={cn(
                  "w-5 h-5 transition-colors",
                  "group-hover:text-brand"
                )} />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="p-4 border-t border-gray-800">
            <button 
              onClick={() => signOut(auth)}
              className="flex items-center gap-3 px-3 py-2 w-full rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Sair</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button onClick={toggleSidebar} className="p-2 hover:bg-gray-100 rounded-lg lg:hidden text-black">
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative hidden md:block">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input 
                type="text" 
                placeholder="Buscar (Cmd+K)" 
                className="bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-1.5 text-sm w-64 focus:outline-none focus:border-brand transition-colors text-black"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-gray-100 rounded-lg relative text-black">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-black">{profile?.full_name || user?.displayName}</p>
                <p className="text-xs text-gray-500 capitalize">{profile?.role}</p>
              </div>
              <div className="w-9 h-9 bg-brand/20 rounded-full border border-brand/30 flex items-center justify-center text-brand-hover font-bold">
                {profile?.full_name?.[0] || user?.email?.[0]?.toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
