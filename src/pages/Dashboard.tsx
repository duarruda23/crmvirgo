import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  Users, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight,
  Calendar as CalendarIcon
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { 
  format, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  isWithinInterval, 
  parseISO,
  subDays,
  startOfDay,
  endOfDay,
  isAfter,
  isBefore,
  eachDayOfInterval,
  eachMonthOfInterval,
  startOfYesterday,
  endOfYesterday,
  subWeeks
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

const COLORS = ['#FACC15', '#10B981', '#3B82F6', '#F59E0B', '#EC4899', '#6366F1'];

const StatCard = ({ title, value, change, icon: Icon, trend }: any) => (
  <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <div className="p-2 bg-brand/10 rounded-lg">
        <Icon className="w-5 h-5 text-brand-hover" />
      </div>
      {change !== undefined && (
        <div className={cn(
          "flex items-center text-xs font-medium px-2 py-1 rounded-full",
          trend === 'up' ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
        )}>
          {trend === 'up' ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
          {change}
        </div>
      )}
    </div>
    <p className="text-gray-500 text-sm font-medium">{title}</p>
    <h3 className="text-2xl font-bold mt-1 text-black">{value}</h3>
  </div>
);

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

export default function Dashboard() {
  const [leads, setLeads] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30d');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  useEffect(() => {
    const unsubLeads = onSnapshot(collection(db, 'leads'), (snap) => {
      setLeads(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubClients = onSnapshot(collection(db, 'clients'), (snap) => {
      setClients(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubDeliveries = onSnapshot(collection(db, 'deliveries'), (snap) => {
      setDeliveries(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubProjects = onSnapshot(collection(db, 'projects'), (snap) => {
      setProjects(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubLeads();
      unsubClients();
      unsubDeliveries();
      unsubProjects();
    };
  }, []);

  const filteredData = useMemo(() => {
    const now = new Date();
    let start: Date;
    let end = endOfDay(now);
    let prevStart: Date;
    let prevEnd: Date;

    switch (dateRange) {
      case '7d':
        start = startOfDay(subDays(now, 6));
        prevStart = startOfDay(subDays(start, 7));
        prevEnd = endOfDay(subDays(start, 1));
        break;
      case '14d':
        start = startOfDay(subDays(now, 13));
        prevStart = startOfDay(subDays(start, 14));
        prevEnd = endOfDay(subDays(start, 1));
        break;
      case '30d':
        start = startOfDay(subDays(now, 29));
        prevStart = startOfDay(subDays(start, 30));
        prevEnd = endOfDay(subDays(start, 1));
        break;
      case '60d':
        start = startOfDay(subDays(now, 59));
        prevStart = startOfDay(subDays(start, 60));
        prevEnd = endOfDay(subDays(start, 1));
        break;
      case '90d':
        start = startOfDay(subDays(now, 89));
        prevStart = startOfDay(subDays(start, 90));
        prevEnd = endOfDay(subDays(start, 1));
        break;
      case '180d':
        start = startOfDay(subDays(now, 179));
        prevStart = startOfDay(subDays(start, 180));
        prevEnd = endOfDay(subDays(start, 1));
        break;
      case 'thisMonth':
        start = startOfMonth(now);
        end = endOfMonth(now);
        prevStart = startOfMonth(subMonths(now, 1));
        prevEnd = endOfMonth(subMonths(now, 1));
        break;
      case 'lastMonth':
        start = startOfMonth(subMonths(now, 1));
        end = endOfMonth(subMonths(now, 1));
        prevStart = startOfMonth(subMonths(now, 2));
        prevEnd = endOfMonth(subMonths(now, 2));
        break;
      case 'custom':
        start = customStartDate ? startOfDay(parseISO(customStartDate)) : startOfDay(subDays(now, 29));
        end = customEndDate ? endOfDay(parseISO(customEndDate)) : endOfDay(now);
        const diff = end.getTime() - start.getTime();
        prevStart = new Date(start.getTime() - diff - 1);
        prevEnd = new Date(start.getTime() - 1);
        break;
      default:
        start = startOfDay(subDays(now, 29));
        prevStart = startOfDay(subDays(start, 30));
        prevEnd = endOfDay(subDays(start, 1));
    }

    const filterByDate = (item: any, s: Date, e: Date) => {
      const date = item.created_at?.toDate();
      if (!date) return false;
      return isWithinInterval(date, { start: s, end: e });
    };

    return {
      current: {
        leads: leads.filter(item => filterByDate(item, start, end)),
        clients: clients.filter(item => filterByDate(item, start, end)),
        deliveries: deliveries.filter(item => filterByDate(item, start, end)),
        projects: projects.filter(item => filterByDate(item, start, end)),
      },
      previous: {
        leads: leads.filter(item => filterByDate(item, prevStart, prevEnd)),
        clients: clients.filter(item => filterByDate(item, prevStart, prevEnd)),
        deliveries: deliveries.filter(item => filterByDate(item, prevStart, prevEnd)),
        projects: projects.filter(item => filterByDate(item, prevStart, prevEnd)),
      },
      start,
      end
    };
  }, [leads, clients, deliveries, projects, dateRange, customStartDate, customEndDate]);

  const stats = useMemo(() => {
    const calculateChange = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? '+100%' : '0%';
      const change = ((current - previous) / previous) * 100;
      return `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
    };

    const currentLeads = filteredData.current.leads.length;
    const previousLeads = filteredData.previous.leads.length;
    
    const currentClients = filteredData.current.clients.filter(c => c.status === 'active').length;
    const previousClients = filteredData.previous.clients.filter(c => c.status === 'active').length;
    
    const calculateOnTime = (items: any[]) => {
      const delivered = items.filter(d => d.status === 'delivered');
      if (delivered.length === 0) return 100;
      return Math.round((delivered.filter(d => {
        const dueDate = parseISO(d.due_date);
        const createdAt = d.created_at?.toDate() || new Date();
        return dueDate >= createdAt;
      }).length / delivered.length) * 100);
    };

    const currentOnTime = calculateOnTime(filteredData.current.deliveries);
    const previousOnTime = calculateOnTime(filteredData.previous.deliveries);

    const currentTasks = filteredData.current.projects.reduce((acc, p) => {
      const checkpoints = Array.isArray(p.checkpoints) ? p.checkpoints : [];
      return acc + checkpoints.filter((c: any) => !c.completed).length;
    }, 0);
    const previousTasks = filteredData.previous.projects.reduce((acc, p) => {
      const checkpoints = Array.isArray(p.checkpoints) ? p.checkpoints : [];
      return acc + checkpoints.filter((c: any) => !c.completed).length;
    }, 0);

    return {
      leads: { value: currentLeads, change: calculateChange(currentLeads, previousLeads), trend: currentLeads >= previousLeads ? 'up' : 'down' },
      clients: { value: currentClients, change: calculateChange(currentClients, previousClients), trend: currentClients >= previousClients ? 'up' : 'down' },
      onTime: { value: currentOnTime, change: calculateChange(currentOnTime, previousOnTime), trend: currentOnTime >= previousOnTime ? 'up' : 'down' },
      tasks: { value: currentTasks, change: calculateChange(currentTasks, previousTasks), trend: currentTasks <= previousTasks ? 'up' : 'down' } // Fewer tasks is better? Or more tasks is more work? Usually fewer pending is better.
    };
  }, [filteredData]);

  const chartData = useMemo(() => {
    const { start, end } = filteredData;
    const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 31) {
      // Daily view
      const days = eachDayOfInterval({ start, end }).map(date => ({
        name: format(date, 'dd/MM'),
        leads: 0,
        conv: 0,
        revenue: 0,
        key: format(date, 'yyyy-MM-dd')
      }));

      filteredData.current.leads.forEach(l => {
        const date = l.created_at?.toDate();
        if (date) {
          const dateStr = format(date, 'yyyy-MM-dd');
          const entry = days.find(d => d.key === dateStr);
          if (entry) {
            entry.leads++;
            if (l.pipeline_stage === 'won' || l.status === 'won') entry.conv++;
          }
        }
      });

      filteredData.current.clients.forEach(c => {
        const date = c.created_at?.toDate();
        if (date) {
          const dateStr = format(date, 'yyyy-MM-dd');
          const entry = days.find(d => d.key === dateStr);
          if (entry) entry.revenue += (c.monthly_value || 0);
        }
      });

      return days;
    } else {
      // Monthly view
      const months = eachMonthOfInterval({ start, end }).map(date => ({
        name: format(date, 'MMM', { locale: ptBR }),
        leads: 0,
        conv: 0,
        revenue: 0,
        key: format(date, 'yyyy-MM')
      }));

      filteredData.current.leads.forEach(l => {
        const date = l.created_at?.toDate();
        if (date) {
          const monthStr = format(date, 'yyyy-MM');
          const entry = months.find(m => m.key === monthStr);
          if (entry) {
            entry.leads++;
            if (l.pipeline_stage === 'won' || l.status === 'won') entry.conv++;
          }
        }
      });

      filteredData.current.clients.forEach(c => {
        const date = c.created_at?.toDate();
        if (date) {
          const monthStr = format(date, 'yyyy-MM');
          const entry = months.find(m => m.key === monthStr);
          if (entry) entry.revenue += (c.monthly_value || 0);
        }
      });

      return months;
    }
  }, [filteredData]);

  const leadsBySource = useMemo(() => {
    const sources: Record<string, number> = {};
    filteredData.current.leads.forEach(l => {
      const source = l.source || 'Outros';
      sources[source] = (sources[source] || 0) + 1;
    });
    return Object.entries(sources).map(([name, value]) => ({ name, value }));
  }, [filteredData]);

  const upcomingDeliveries = useMemo(() => {
    return deliveries
      .filter(d => d.status !== 'delivered')
      .sort((a, b) => a.due_date.localeCompare(b.due_date))
      .slice(0, 4);
  }, [deliveries]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-gray-500">Bem-vindo de volta ao Virgo Hub.</p>
        </div>
        <div className="flex flex-col md:flex-row items-end gap-3">
          {dateRange === 'custom' && (
            <div className="flex items-center gap-2">
              <input 
                type="date" 
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
              <span className="text-gray-500">até</span>
              <input 
                type="date" 
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
          )}
          <select 
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand font-bold"
          >
            <option value="7d">Últimos 7 dias</option>
            <option value="14d">Últimos 14 dias</option>
            <option value="30d">Últimos 30 dias</option>
            <option value="60d">Últimos 60 dias</option>
            <option value="90d">Últimos 90 dias</option>
            <option value="180d">Últimos 180 dias</option>
            <option value="thisMonth">Este mês</option>
            <option value="lastMonth">Mês anterior</option>
            <option value="custom">Personalizado</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total de Leads" value={stats.leads.value} change={stats.leads.change} trend={stats.leads.trend} icon={TrendingUp} />
        <StatCard title="Clientes Ativos" value={stats.clients.value} change={stats.clients.change} trend={stats.clients.trend} icon={Users} />
        <StatCard title="Entregas no Prazo" value={`${stats.onTime.value}%`} change={stats.onTime.change} trend={stats.onTime.trend} icon={CheckCircle2} />
        <StatCard title="Tarefas Pendentes" value={stats.tasks.value} change={stats.tasks.change} trend={stats.tasks.trend} icon={Clock} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <h3 className="text-lg font-bold mb-6 text-black">Evolução de Leads</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                  itemStyle={{ color: '#000000' }}
                />
                <Line type="monotone" dataKey="leads" name="Leads" stroke="#FACC15" strokeWidth={2} dot={{ r: 4, fill: '#FACC15' }} />
                <Line type="monotone" dataKey="conv" name="Conversões" stroke="#10B981" strokeWidth={2} dot={{ r: 4, fill: '#10B981' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <h3 className="text-lg font-bold mb-6 text-black">Receita Mensal (R$)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                  itemStyle={{ color: '#000000' }}
                  formatter={(value: number) => [`R$ ${value.toLocaleString()}`, 'Receita']}
                />
                <Bar dataKey="revenue" fill="#FACC15" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-lg font-bold text-black">Próximas Entregas</h3>
            <button className="text-sm text-brand-hover hover:underline">Ver todas</button>
          </div>
          <div className="divide-y divide-gray-100">
            {upcomingDeliveries.length > 0 ? upcomingDeliveries.map((d) => (
              <div key={d.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-brand/10 rounded-lg flex items-center justify-center text-brand-hover font-bold">
                    {d.title[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-black">{d.title}</p>
                    <p className="text-xs text-gray-500">{d.client_name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-black">{format(parseISO(d.due_date), 'dd/MM')}</p>
                  <span className={cn(
                    "text-[10px] px-2 py-0.5 rounded-full font-bold uppercase",
                    d.status === 'scheduled' ? "bg-slate-500/10 text-slate-500" : "bg-brand/10 text-brand-hover"
                  )}>
                    {d.status}
                  </span>
                </div>
              </div>
            )) : (
              <div className="p-12 text-center text-gray-500">Nenhuma entrega pendente.</div>
            )}
          </div>
        </div>

        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <h3 className="text-lg font-bold mb-6 text-black">Leads por Fonte</h3>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={leadsBySource.length > 0 ? leadsBySource : [{ name: 'Sem dados', value: 1 }]}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {leadsBySource.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {leadsBySource.map((source, i) => (
              <div key={source.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                  <span className="text-gray-500">{source.name}</span>
                </div>
                <span className="font-medium text-black">{Math.round((source.value / (filteredData.current.leads.length || 1)) * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
