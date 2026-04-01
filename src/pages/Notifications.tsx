import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Notification } from '../types';
import { 
  Bell, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  X,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { formatDate, cn } from '../lib/utils';

interface Props {
  user: User;
}

export default function Notifications({ user }: Props) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const notificationsRef = collection(db, 'notifications');
    const q = query(
      notificationsRef, 
      where('userId', 'in', [user.id, 'all']),
      orderBy('date', 'desc')
    );
    
    const unsubscribe = onSnapshot(q, (snap) => {
      setNotifications(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification)));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user.id]);

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const getIcon = (title: string) => {
    if (title.includes('Projet')) return <FolderKanban className="w-6 h-6 text-blue-600" />;
    if (title.includes('Tâche')) return <CheckSquare className="w-6 h-6 text-green-600" />;
    if (title.includes('Paiement')) return <CreditCard className="w-6 h-6 text-orange-600" />;
    return <Bell className="w-6 h-6 text-blue-600" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-500 mt-1">Restez informé des dernières activités de l'agence.</p>
        </div>
        <button className="text-sm font-bold text-blue-600 hover:underline">Tout marquer comme lu</button>
      </div>

      <div className="max-w-3xl mx-auto space-y-4">
        {notifications.length > 0 ? notifications.map((notif) => (
          <div key={notif.id} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-start gap-5 hover:shadow-md transition-all group relative">
            <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm group-hover:bg-blue-50 transition-colors">
              {getIcon(notif.title)}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 mb-1">
                <h3 className="text-lg font-bold text-gray-900 truncate">{notif.title}</h3>
                <span className="text-xs text-gray-400 whitespace-nowrap flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDate(notif.date)}
                </span>
              </div>
              <p className="text-gray-500 text-sm leading-relaxed">{notif.message}</p>
              
              <div className="mt-4 flex items-center gap-3">
                <button className="text-xs font-bold text-blue-600 hover:underline">Voir les détails</button>
                <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                <button className="text-xs font-bold text-gray-400 hover:text-gray-600">Ignorer</button>
              </div>
            </div>

            <button 
              onClick={() => handleDelete(notif.id)}
              className="absolute top-4 right-4 p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )) : (
          <div className="py-24 text-center bg-white rounded-3xl border border-dashed border-gray-200">
            <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
              <Bell className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Tout est calme ici</h3>
            <p className="text-gray-500 max-w-xs mx-auto">Vous n'avez pas de nouvelles notifications pour le moment.</p>
          </div>
        )}
      </div>

      {notifications.length > 0 && (
        <div className="flex justify-center mt-8 pt-8 border-t border-gray-100">
          <div className="bg-blue-50 p-6 rounded-3xl flex items-center gap-6 max-w-md w-full shadow-sm">
            <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="font-bold text-gray-900">Astuce Pro</h4>
              <p className="text-sm text-gray-500">Activez les notifications push pour ne rien manquer de vos projets.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper icons for notifications
import { FolderKanban, CheckSquare, CreditCard } from 'lucide-react';
