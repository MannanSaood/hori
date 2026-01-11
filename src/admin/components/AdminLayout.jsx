import { NavLink, Outlet } from 'react-router-dom';
import { Menu, Package, ShoppingCart, Warehouse, LogOut } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: Menu },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/inventory', label: 'Inventory', icon: Warehouse },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
];

const AdminLayout = () => {
  const { user, signOutUser } = useAdminAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="hidden lg:flex lg:w-64 flex-col justify-between bg-gradient-to-b from-[#0F3D3B] via-[#135B54] to-[#197C72] text-white">
        <div className="px-6 py-8 space-y-8">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-white/70">Hori Admin</p>
            <h1 className="mt-1 text-2xl font-semibold">Operations Hub</h1>
          </div>

          <nav className="space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-4 py-3 transition ${
                    isActive ? 'bg-white text-[#0F3D3B]' : 'text-white/80 hover:bg-white/10'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span className="text-sm font-medium">{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="px-6 pb-8">
          <div className="rounded-2xl bg-white/10 px-4 py-3 text-sm">
            <p className="text-white/70">Signed in as</p>
            <p className="truncate font-semibold">{user?.email}</p>
            <button
              type="button"
              onClick={signOutUser}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-2 text-xs font-medium hover:bg-white/30"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#136f6a]">Hori Admin</p>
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

