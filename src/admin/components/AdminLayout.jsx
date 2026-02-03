import { NavLink, Outlet } from 'react-router-dom';
import { Menu, Package, ShoppingCart, Warehouse, LogOut, Users, FileText } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: Menu },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/inventory', label: 'Inventory', icon: Warehouse },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/employees', label: 'Employees', icon: Users },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
];

const AdminLayout = () => {
  const { user, signOutUser } = useAdminAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Redesigned Sidebar */}
      <aside className="hidden lg:flex lg:w-72 flex-col bg-[#0f172a] text-white border-r border-slate-800 relative z-50 sticky top-0 h-screen">
        {/* Header */}
        <div className="px-6 py-8 border-b border-slate-800/50">
          <div className="flex items-center gap-3">
            <img src="/hori-logo.png" alt="Hori Logo" className="h-10 w-auto object-contain" />
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group relative ${isActive
                  ? 'bg-[#136f6a]/10 text-[#2dd4bf]'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-[#2dd4bf] rounded-r-full" />
                  )}
                  <Icon className={`h-5 w-5 transition-colors ${isActive ? 'text-[#2dd4bf]' : 'text-slate-500 group-hover:text-slate-300'}`} />
                  <span className={`text-sm font-medium tracking-wide ${isActive ? 'font-semibold' : ''}`}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User Section */}
        <div className="px-4 py-6 mt-auto border-t border-slate-800/50">
          <div className="rounded-2xl bg-slate-800/50 px-4 py-4 border border-slate-700/50">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-8 w-8 rounded-full bg-[#136f6a] flex items-center justify-center text-white ring-2 ring-[#0f172a]">
                <span className="text-xs font-bold">{user?.email?.[0]?.toUpperCase()}</span>
              </div>
              <div className="overflow-hidden">
                <p className="text-xs text-slate-400 font-medium">Signed in as</p>
                <p className="text-sm font-semibold text-slate-200 truncate">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={signOutUser}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-700/50 hover:bg-red-500/10 hover:text-red-400 border border-transparent hover:border-red-500/20 px-3 py-2 text-xs font-semibold text-slate-300 transition-all duration-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#136f6a] font-semibold">Hori Admin</p>
            <h2 className="text-xl font-semibold text-slate-900">Catalogue & Operations</h2>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <div className="hidden sm:flex flex-col items-end">
              <span className="font-medium text-gray-900">{user?.displayName ?? 'Admin User'}</span>
              <span className="text-xs text-gray-500">{user?.email}</span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
