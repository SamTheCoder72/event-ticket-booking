import { useAuth } from '../context/AuthContext';

export default function Navbar({ activePage, onNavigate }) {
  const { user, logout } = useAuth();

  const navButtonClass = (page) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
      activePage === page
        ? 'bg-indigo-600 text-white'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold text-lg shadow-xs">
            T
          </span>
          <div>
            <span className="block font-bold text-slate-900 leading-tight">TicketPulse</span>
            <span className="block text-xs text-slate-500">Event Booking System</span>
          </div>
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={navButtonClass('dashboard')}
          >
            Events
          </button>

          {user && (
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className={navButtonClass('bookings')}
            >
              My Bookings
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={navButtonClass('admin')}
            >
              Admin Panel
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-2 pl-2 ml-1 border-l border-slate-200">
              <span className="hidden sm:inline text-sm text-slate-600">
                {user.name}
                {user.role === 'admin' && (
                  <span className="ml-1.5 px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Admin
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => {
                  logout();
                  onNavigate('dashboard');
                }}
                className="px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className={navButtonClass('auth')}
            >
              Sign In
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
