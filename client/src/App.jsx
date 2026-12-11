import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import DashboardPage from './pages/DashboardPage';
import AuthPage from './pages/AuthPage';
import MyBookingsPage from './pages/MyBookingsPage';
import AdminPanelPage from './pages/AdminPanelPage';

function AppShell() {
  const { user } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');
  const [authNotice, setAuthNotice] = useState('');

  function handleNavigate(page) {
    setAuthNotice('');
    if ((page === 'bookings' || page === 'admin') && !user) {
      setAuthNotice('Please sign in to access this page.');
      setActivePage('auth');
      return;
    }
    if (page === 'admin' && user?.role !== 'admin') {
      setActivePage('dashboard');
      return;
    }
    setActivePage(page);
  }

  function handleRequireAuth(message) {
    setAuthNotice(message || '');
    setActivePage('auth');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar activePage={activePage} onNavigate={handleNavigate} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activePage === 'auth' && (
          <AuthPage
            notice={authNotice}
            onSuccess={() => {
              setAuthNotice('');
              setActivePage('dashboard');
            }}
          />
        )}

        {activePage === 'dashboard' && (
          <DashboardPage onRequireAuth={handleRequireAuth} />
        )}

        {activePage === 'bookings' && user && <MyBookingsPage />}

        {activePage === 'admin' && user?.role === 'admin' && <AdminPanelPage />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
