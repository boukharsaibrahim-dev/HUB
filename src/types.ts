export type UserRole = 'admin' | 'employee';

export interface User {
  id: string;
  nom: string;
  prenom: string;
  telephone?: string;
  email: string;
  entreprise?: string;
  typeEntreprise?: string;
  photo?: string;
  role: UserRole;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  address: string;
  totalPayments: number;
  createdAt: string;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
  duration: string;
  image: string;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  clientId: string;
  serviceId: string;
  description: string;
  budget: number;
  status: 'En attente' | 'En cours' | 'Terminé';
  startDate: string;
  endDate: string;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  name: string;
  assignedTo: string;
  status: 'To Do' | 'In Progress' | 'Done';
  deadline: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  clientId: string;
  projectId: string;
  amount: number;
  paymentMethod: 'Cash' | 'Carte bancaire' | 'Virement' | 'Mobile Payment';
  paymentDate: string;
  status: string;
  createdAt: string;
}

export interface Message {
  id: string;
  userId: string;
  message: string;
  response: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  userId: string;
  date: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  image: string;
  category: string;
  createdAt: string;
}
