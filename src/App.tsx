import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { User } from './types';

// Components (to be created)
import SplashScreen from './components/SplashScreen';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ForgotPassword from './components/auth/ForgotPassword';
import DashboardLayout from './components/layout/DashboardLayout';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import Services from './pages/Services';
import Projects from './pages/Projects';
import Tasks from './pages/Tasks';
import Payments from './pages/Payments';
import Portfolio from './pages/Portfolio';
import Chatbot from './pages/Chatbot';
import Notifications from './pages/Notifications';
import UserManagement from './pages/admin/UserManagement';
import ErrorBoundary from './components/ErrorBoundary';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 5000);

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const unsubscribeUser = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            setUser(docSnap.data() as User);
          } else {
            // User exists in Auth but not in Firestore yet (maybe just registered)
            setUser(null);
          }
          setLoading(false);
        }, (error) => {
          console.error("Error fetching user data:", error);
          setLoading(false);
        });
        return () => unsubscribeUser();
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      clearTimeout(timer);
      unsubscribeAuth();
    };
  }, []);

  if (showSplash) {
    return <SplashScreen />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
          <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
          <Route path="/forgot-password" element={!user ? <ForgotPassword /> : <Navigate to="/" />} />

          {/* Protected Routes */}
          <Route
            path="/"
            element={user ? <DashboardLayout user={user} /> : <Navigate to="/login" />}
          >
            <Route index element={<Dashboard user={user} />} />
            <Route path="clients" element={<Clients user={user} />} />
            <Route path="services" element={<Services user={user} />} />
            <Route path="projects" element={<Projects user={user} />} />
            <Route path="tasks" element={<Tasks user={user} />} />
            <Route path="payments" element={<Payments user={user} />} />
            <Route path="portfolio" element={<Portfolio user={user} />} />
            <Route path="chatbot" element={<Chatbot user={user} />} />
            <Route path="notifications" element={<Notifications user={user} />} />
            
            {/* Admin Only Routes */}
            {user?.role === 'admin' && (
              <Route path="admin/users" element={<UserManagement user={user} />} />
            )}
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}
