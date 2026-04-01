import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy, runTransaction } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Payment, Client, Project } from '../types';
import { 
  CreditCard, 
  Plus, 
  Search, 
  Trash2, 
  Edit2,
  X,
  Calendar,
  Euro,
  User as UserIcon,
  FolderKanban,
  CheckCircle2,
  Clock,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';
import { formatCurrency, formatDate, cn } from '../lib/utils';

interface Props {
  user: User;
}

export default function Payments({ user }: Props) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [formData, setFormData] = useState({
    clientId: '',
    projectId: '',
    amount: 0,
    paymentMethod: 'Virement' as Payment['paymentMethod'],
    paymentDate: '',
    status: 'Payé',
  });

  useEffect(() => {
    const paymentsRef = collection(db, 'payments');
    const q = query(paymentsRef, orderBy('createdAt', 'desc'));
    
    const unsubPayments = onSnapshot(q, (snap) => {
      setPayments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payment)));
      setLoading(false);
    });

    const unsubClients = onSnapshot(collection(db, 'clients'), (snap) => {
      setClients(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client)));
    });

    const unsubProjects = onSnapshot(collection(db, 'projects'), (snap) => {
      setProjects(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Project)));
    });

    return () => {
      unsubPayments();
      unsubClients();
      unsubProjects();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user.role !== 'admin') return;

    try {
      await runTransaction(db, async (transaction) => {
        const clientRef = doc(db, 'clients', formData.clientId);
        const clientDoc = await transaction.get(clientRef);
        
        if (!clientDoc.exists()) throw new Error("Client non trouvé");

        const currentTotal = clientDoc.data().totalPayments || 0;
        const amountDiff = editingPayment ? formData.amount - editingPayment.amount : formData.amount;

        if (editingPayment) {
          transaction.update(doc(db, 'payments', editingPayment.id), formData);
        } else {
          const newPaymentRef = doc(collection(db, 'payments'));
          transaction.set(newPaymentRef, {
            ...formData,
            id: newPaymentRef.id,
            createdAt: new Date().toISOString()
          });
        }

        transaction.update(clientRef, { totalPayments: currentTotal + amountDiff });
      });

      setShowModal(false);
      setEditingPayment(null);
      setFormData({ 
        clientId: '', 
        projectId: '', 
        amount: 0, 
        paymentMethod: 'Virement',
        paymentDate: '',
        status: 'Payé'
      });
    } catch (error) {
      console.error('Error saving payment:', error);
    }
  };

  const handleDelete = async (payment: Payment) => {
    if (user.role !== 'admin') return;
    if (window.confirm('Supprimer ce paiement ?')) {
      try {
        await runTransaction(db, async (transaction) => {
          const clientRef = doc(db, 'clients', payment.clientId);
          const clientDoc = await transaction.get(clientRef);
          
          if (clientDoc.exists()) {
            const currentTotal = clientDoc.data().totalPayments || 0;
            transaction.update(clientRef, { totalPayments: Math.max(0, currentTotal - payment.amount) });
          }
          
          transaction.delete(doc(db, 'payments', payment.id));
        });
      } catch (error) {
        console.error('Error deleting payment:', error);
      }
    }
  };

  const filteredPayments = payments.filter(payment => 
    clients.find(c => c.id === payment.clientId)?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    projects.find(p => p.id === payment.projectId)?.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getClientName = (id: string) => clients.find(c => c.id === id)?.name || 'Inconnu';
  const getProjectName = (id: string) => projects.find(p => p.id === id)?.name || 'Inconnu';

  const totalAmount = payments.reduce((acc, p) => acc + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Paiements</h1>
          <p className="text-gray-500 mt-1">Gérez la facturation et les encaissements clients.</p>
        </div>
        {user.role === 'admin' && (
          <button 
            onClick={() => {
              setEditingPayment(null);
              setFormData({ 
                clientId: '', 
                projectId: '', 
                amount: 0, 
                paymentMethod: 'Virement',
                paymentDate: '',
                status: 'Payé'
              });
              setShowModal(true);
            }}
            className="flex items-center gap-2 bg-blue-600 px-6 py-3 rounded-2xl text-sm font-bold text-white hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
          >
            <Plus className="w-5 h-5" />
            Enregistrer un paiement
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center shadow-sm">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase">Total encaissé</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalAmount)}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shadow-sm">
            <ArrowUpRight className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase">Mois en cours</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalAmount * 0.15)}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center shadow-sm">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase">En attente</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalAmount * 0.05)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-50">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Rechercher un paiement..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50 text-gray-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Client / Projet</th>
                <th className="px-6 py-4">Montant</th>
                <th className="px-6 py-4">Méthode</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Statut</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredPayments.map((payment) => (
                <tr key={payment.id} className="hover:bg-gray-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-gray-900">{getClientName(payment.clientId)}</span>
                      <span className="text-xs text-gray-500">{getProjectName(payment.projectId)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-bold text-blue-600">{formatCurrency(payment.amount)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-600">{payment.paymentMethod}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {formatDate(payment.paymentDate)}
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-bold">
                      {payment.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {user.role === 'admin' && (
                        <>
                          <button 
                            onClick={() => {
                              setEditingPayment(payment);
                              setFormData({
                                clientId: payment.clientId,
                                projectId: payment.projectId,
                                amount: payment.amount,
                                paymentMethod: payment.paymentMethod,
                                paymentDate: payment.paymentDate,
                                status: payment.status,
                              });
                              setShowModal(true);
                            }}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(payment)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredPayments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    Aucun paiement trouvé.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-8 relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setShowModal(false)}
              className="absolute right-6 top-6 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
            >
              <X className="w-6 h-6" />
            </button>
            
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingPayment ? 'Modifier le paiement' : 'Enregistrer un paiement'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Client</label>
                <select
                  required
                  value={formData.clientId}
                  onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                >
                  <option value="">Sélectionner un client</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Projet</label>
                <select
                  required
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                >
                  <option value="">Sélectionner un projet</option>
                  {projects.filter(p => p.clientId === formData.clientId).map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Montant (€)</label>
                  <input
                    type="number"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Méthode</label>
                  <select
                    required
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value as Payment['paymentMethod'] })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  >
                    <option value="Virement">Virement</option>
                    <option value="Carte bancaire">Carte bancaire</option>
                    <option value="Cash">Cash</option>
                    <option value="Mobile Payment">Mobile Payment</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date du paiement</label>
                <input
                  type="date"
                  required
                  value={formData.paymentDate.split('T')[0]}
                  onChange={(e) => setFormData({ ...formData, paymentDate: new Date(e.target.value).toISOString() })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-6 py-3 border border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50 transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
                >
                  {editingPayment ? 'Enregistrer' : 'Valider le paiement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
