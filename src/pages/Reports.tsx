import React, { useState, useEffect, useMemo } from 'react';
import { 
  Download, 
  Filter, 
  TrendingUp, 
  Users, 
  DollarSign, 
  PieChart as PieChartIcon,
  BarChart as BarChartIcon,
  Calendar,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { 
  format, 
  subMonths, 
  parseISO, 
  startOfMonth, 
  endOfMonth, 
  isWithinInterval,
  subDays,
  startOfDay,
  endOfDay,
  eachDayOfInterval,
  eachMonthOfInterval
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

const COLORS = ['#FACC15', '#10B981', '#3B82F6', '#F59E0B', '#EC4899', '#6366F1'];

const ReportCard = ({ title, value, subValue, icon: Icon, trend }: any) => (
  <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
    <div className="flex items-center gap-4 mb-4">
      <div className="p-2 bg-brand/10 rounded-lg">
        <Icon className="w-5 h-5 text-brand-hover" />
      </div>
      <h3 className="font-bold text-gray-500">{title}</h3>
    </div>
    <div className="space-y-1">
      <p className="text-3xl font-bold text-black">{value}</p>
      <div className="flex items-center gap-1">
        {trend === 'up' ? <ArrowUpRight className="w-3 h-3 text-emerald-500" /> : <ArrowDownRight className="w-3 h-3 text-red-500" />}
        <p className={`text-sm ${trend === 'up' ? 'text-emerald-500' : 'text-red-500'}`}>{subValue}</p>
      </div>
    </div>
  </div>
);

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

export default function Reports() {
  const [leads, setLeads] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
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

    const currentRevenue = filteredData.current.clients.reduce((acc, c) => acc + (c.monthly_value || 0), 0);
    const previousRevenue = filteredData.previous.clients.reduce((acc, c) => acc + (c.monthly_value || 0), 0);

    const currentAvgTicket = filteredData.current.clients.length > 0 ? currentRevenue / filteredData.current.clients.length : 0;
    const previousAvgTicket = filteredData.previous.clients.length > 0 ? previousRevenue / filteredData.previous.clients.length : 0;

    const currentConv = filteredData.current.leads.length > 0 
      ? (filteredData.current.leads.filter(l => l.pipeline_stage === 'won' || l.status === 'won').length / filteredData.current.leads.length) * 100 
      : 0;
    const previousConv = filteredData.previous.leads.length > 0 
      ? (filteredData.previous.leads.filter(l => l.pipeline_stage === 'won' || l.status === 'won').length / filteredData.previous.leads.length) * 100 
      : 0;

    const currentDelivery = filteredData.current.deliveries.length > 0
      ? (filteredData.current.deliveries.filter(d => d.status === 'delivered').length / filteredData.current.deliveries.length) * 100
      : 0;
    const previousDelivery = filteredData.previous.deliveries.length > 0
      ? (filteredData.previous.deliveries.filter(d => d.status === 'delivered').length / filteredData.previous.deliveries.length) * 100
      : 0;

    return {
      revenue: { value: currentRevenue, change: calculateChange(currentRevenue, previousRevenue), trend: currentRevenue >= previousRevenue ? 'up' : 'down' },
      avgTicket: { value: currentAvgTicket, change: calculateChange(currentAvgTicket, previousAvgTicket), trend: currentAvgTicket >= previousAvgTicket ? 'up' : 'down' },
      conversion: { value: currentConv, change: calculateChange(currentConv, previousConv), trend: currentConv >= previousConv ? 'up' : 'down' },
      delivery: { value: currentDelivery, change: calculateChange(currentDelivery, previousDelivery), trend: currentDelivery >= previousDelivery ? 'up' : 'down' }
    };
  }, [filteredData]);

  const monthlyData = useMemo(() => {
    const { start, end } = filteredData;
    const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 31) {
      // Daily view
      const days = eachDayOfInterval({ start, end }).map(date => ({
        name: format(date, 'dd/MM'),
        revenue: 0,
        leads: 0,
        key: format(date, 'yyyy-MM-dd')
      }));

      filteredData.current.clients.forEach(c => {
        const date = c.created_at?.toDate();
        if (date) {
          const dateStr = format(date, 'yyyy-MM-dd');
          const entry = days.find(d => d.key === dateStr);
          if (entry) entry.revenue += (c.monthly_value || 0);
        }
      });

      filteredData.current.leads.forEach(l => {
        const date = l.created_at?.toDate();
        if (date) {
          const dateStr = format(date, 'yyyy-MM-dd');
          const entry = days.find(d => d.key === dateStr);
          if (entry) entry.leads++;
        }
      });

      return days;
    } else {
      // Monthly view
      const months = eachMonthOfInterval({ start, end }).map(date => ({
        name: format(date, 'MMM', { locale: ptBR }),
        revenue: 0,
        leads: 0,
        key: format(date, 'yyyy-MM')
      }));

      filteredData.current.clients.forEach(c => {
        const date = c.created_at?.toDate();
        if (date) {
          const monthStr = format(date, 'yyyy-MM');
          const entry = months.find(m => m.key === monthStr);
          if (entry) entry.revenue += (c.monthly_value || 0);
        }
      });

      filteredData.current.leads.forEach(l => {
        const date = l.created_at?.toDate();
        if (date) {
          const monthStr = format(date, 'yyyy-MM');
          const entry = months.find(m => m.key === monthStr);
          if (entry) entry.leads++;
        }
      });

      return months;
    }
  }, [filteredData]);

  const leadsByStatus = useMemo(() => {
    const statusMap: Record<string, number> = {};
    filteredData.current.leads.forEach(l => {
      const status = l.pipeline_stage || l.status || 'Novo';
      statusMap[status] = (statusMap[status] || 0) + 1;
    });
    return Object.entries(statusMap).map(([name, value]) => ({ name, value }));
  }, [filteredData]);

  const performanceByChannel = useMemo(() => {
    const channels: Record<string, { total: number, won: number }> = {};
    filteredData.current.leads.forEach(l => {
      const source = l.source || 'Outros';
      if (!channels[source]) channels[source] = { total: 0, won: 0 };
      channels[source].total++;
      if (l.pipeline_stage === 'won' || l.status === 'won') channels[source].won++;
    });
    return Object.entries(channels).map(([name, data]) => ({
      name,
      value: Math.round((data.won / data.total) * 100) || 0,
      color: COLORS[Object.keys(channels).indexOf(name) % COLORS.length]
    })).sort((a, b) => b.value - a.value);
  }, [filteredData]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Relatórios</h1>
          <p className="text-gray-500">Análise detalhada de performance e resultados.</p>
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
            className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none font-bold focus:border-brand"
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
          <button className="flex items-center gap-2 px-4 py-2 bg-brand text-black rounded-lg text-sm font-bold hover:bg-brand-hover transition-colors h-[38px]">
            <Download className="w-4 h-4" />
            Exportar PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <ReportCard 
          title="Faturamento Mensal" 
          value={`R$ ${stats.revenue.value.toLocaleString()}`} 
          subValue={`${stats.revenue.change} vs período anterior`} 
          trend={stats.revenue.trend}
          icon={DollarSign} 
        />
        <ReportCard 
          title="Ticket Médio" 
          value={`R$ ${stats.avgTicket.value.toLocaleString()}`} 
          subValue={`${stats.avgTicket.change} vs período anterior`} 
          trend={stats.avgTicket.trend}
          icon={TrendingUp} 
        />
        <ReportCard 
          title="Taxa de Conversão" 
          value={`${stats.conversion.value.toFixed(1)}%`} 
          subValue={`${stats.conversion.change} vs período anterior`} 
          trend={stats.conversion.trend}
          icon={Users} 
        />
        <ReportCard 
          title="Eficiência de Entrega" 
          value={`${stats.delivery.value.toFixed(1)}%`} 
          subValue={`${stats.delivery.change} vs período anterior`} 
          trend={stats.delivery.trend}
          icon={PieChartIcon} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-black">Crescimento de Receita</h3>
            <BarChartIcon className="w-5 h-5 text-gray-400" />
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FACC15" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#FACC15" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                  itemStyle={{ color: '#000000' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#FACC15" fillOpacity={1} fill="url(#colorRev)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-black">Funil de Vendas</h3>
            <PieChartIcon className="w-5 h-5 text-gray-400" />
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={leadsByStatus.length > 0 ? leadsByStatus : [{ name: 'Sem dados', value: 1 }]}
                  innerRadius={80}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {leadsByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '8px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-4">
            {leadsByStatus.map((status, i) => (
              <div key={status.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                  <span className="text-gray-500">{status.name}</span>
                </div>
                <span className="font-medium text-black">{status.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-bold text-black">Eficiência por Canal de Aquisição</h3>
        </div>
        <div className="p-6">
          <div className="space-y-6">
            {performanceByChannel.length > 0 ? performanceByChannel.map((channel) => (
              <div key={channel.name}>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-medium text-black">{channel.name}</span>
                  <span className="text-gray-500">{channel.value}% Conversão</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-1000" 
                    style={{ width: `${channel.value}%`, backgroundColor: channel.color }}
                  ></div>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-gray-500">Sem dados de canais disponíveis.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
