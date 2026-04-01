import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Client, Project, Task, Payment } from '../types';
import { 
  Users, 
  FolderKanban, 
  CheckSquare, 
  CreditCard, 
  TrendingUp, 
  Clock,
  ChevronRight,
  Plus
} from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

interface Props {
  user: User;
}

export default function Dashboard({ user }: Props) {
  const [stats, setStats] = useState({
    clients: 0,
    projects: 0,
    tasksDone: 0,
    totalPayments: 0,
    activeProjects: 0
  });
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [paymentData, setPaymentData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const clientsRef = collection(db, 'clients');
    const projectsRef = collection(db, 'projects');
    const tasksRef = collection(db, 'tasks');
    const paymentsRef = collection(db, 'payments');

    const unsubClients = onSnapshot(clientsRef, (snap) => {
      setStats(prev => ({ ...prev, clients: snap.size }));
    });

    const unsubProjects = onSnapshot(projectsRef, (snap) => {
      const projects = snap.docs.map(doc => doc.data() as Project);
      setStats(prev => ({ 
        ...prev, 
        projects: snap.size,
        activeProjects: projects.filter(p => p.status === 'En cours').length
      }));
      setRecentProjects(projects.slice(0, 5));
    });

    const unsubTasks = onSnapshot(query(tasksRef, where('status', '==', 'Done')), (snap) => {
      setStats(prev => ({ ...prev, tasksDone: snap.size }));
    });

    const unsubPayments = onSnapshot(paymentsRef, (snap) => {
      const payments = snap.docs.map(doc => doc.data() as Payment);
      const total = payments.reduce((acc, p) => acc + p.amount, 0);
      setStats(prev => ({ ...prev, totalPayments: total }));

      // Prepare chart data (last 6 months)
      const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
      const currentMonth = new Date().getMonth();
      const last6Months = [];
      for (let i = 5; i >= 0; i--) {
        const m = (currentMonth - i + 12) % 12;
        last6Months.push({ name: months[m], total: 0 });
      }

      payments.forEach(p => {
        const pDate = new Date(p.paymentDate);
        const pMonth = months[pDate.getMonth()];
        const chartItem = last6Months.find(item => item.name === pMonth);
        if (chartItem) chartItem.total += p.amount;
      });
      setPaymentData(last6Months);
      setLoading(false);
    });

    return () => {
      unsubClients();
      unsubProjects();
      unsubTasks();
      unsubPayments();
    };
  }, []);

  const statCards = [
    { title: 'Clients', value: stats.clients, icon: Users, color: 'bg-blue-500', text: 'text-blue-600' },
    { title: 'Projets', value: stats.projects, icon: FolderKanban, color: 'bg-purple-500', text: 'text-purple-600' },
    { title: 'Tâches terminées', value: stats.tasksDone, icon: CheckSquare, color: 'bg-green-500', text: 'text-green-600' },
    { title: 'Total paiements', value: formatCurrency(stats.totalPayments), icon: CreditCard, color: 'bg-orange-500', text: 'text-orange-600' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Bonjour, {user.prenom} ! 👋</h1>
          <p className="text-gray-500 mt-1">Voici ce qui se passe dans votre agence aujourd'hui.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all shadow-sm">
            <Clock className="w-4 h-4" />
            Historique
          </button>
          <button className="flex items-center gap-2 bg-blue-600 px-4 py-2 rounded-xl text-sm font-semibold text-white hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">
            <Plus className="w-4 h-4" />
            Nouveau projet
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-md transition-all group">
            <div className="flex items-center justify-between mb-4">
              <div className={cn("p-3 rounded-2xl text-white shadow-lg", stat.color)}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-1 text-green-500 text-sm font-bold">
                <TrendingUp className="w-4 h-4" />
                +12%
              </div>
            </div>
            <h3 className="text-gray-500 text-sm font-medium">{stat.title}</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart Section */}
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-gray-900">Revenus Mensuels</h3>
              <p className="text-sm text-gray-500">Aperçu des 6 derniers mois</p>
            </div>
            <select className="bg-gray-50 border-none rounded-xl text-sm font-semibold text-gray-600 px-4 py-2 focus:ring-2 focus:ring-blue-500">
              <option>2026</option>
              <option>2025</option>
            </select>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                  dx={-10}
                />
                <Tooltip 
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="total" radius={[8, 8, 8, 8]} barSize={40}>
                  {paymentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === paymentData.length - 1 ? '#2563eb' : '#dbeafe'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Projects */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-900">Projets récents</h3>
            <button className="text-blue-600 text-sm font-bold hover:underline">Voir tout</button>
          </div>
          <div className="space-y-6">
            {recentProjects.length > 0 ? recentProjects.map((project) => (
              <div key={project.id} className="flex items-center justify-between group cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm",
                    project.status === 'En cours' ? 'bg-blue-50 text-blue-600' : 
                    project.status === 'Terminé' ? 'bg-green-50 text-green-600' : 'bg-gray-50 text-gray-600'
                  )}>
                    <FolderKanban className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{project.name}</h4>
                    <p className="text-xs text-gray-500">{project.status}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-gray-600 transition-all" />
              </div>
            )) : (
              <p className="text-center text-gray-500 py-8">Aucun projet récent</p>
            )}
          </div>
          
          <div className="mt-8 pt-8 border-t border-gray-50">
            <div className="bg-blue-600 rounded-2xl p-6 text-white relative overflow-hidden shadow-xl shadow-blue-100">
              <div className="relative z-10">
                <h4 className="font-bold text-lg mb-1">Projets en cours</h4>
                <p className="text-blue-100 text-sm mb-4">Vous avez {stats.activeProjects} projets actifs à gérer.</p>
                <button className="bg-white text-blue-600 px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-50 transition-all">
                  Gérer maintenant
                </button>
              </div>
              <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-blue-500 rounded-full opacity-50 blur-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
