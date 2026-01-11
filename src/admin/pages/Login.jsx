import { useLocation, Navigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';

const Login = () => {
  const { user, loading, signInWithGoogle, error } = useAdminAuth();
  const location = useLocation();

  if (!loading && user) {
    const redirectTo = location.state?.from?.pathname ?? '/admin/dashboard';
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0F3D3B] via-[#135B54] to-[#197C72] px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
        <div className="space-y-4 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-[#136f6a]">Hori Admin</p>
          <h1 className="text-2xl font-semibold text-slate-900">Sign in to manage catalogue</h1>
          <p className="text-sm text-gray-500">
            Use your authorised Google account to access product, inventory, and order tools.
          </p>
        </div>

        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={loading}
          className="mt-8 flex w-full items-center justify-center gap-3 rounded-full bg-[#45C5BE] px-6 py-3 text-sm font-medium text-white shadow hover:bg-[#36aaa5] disabled:cursor-not-allowed disabled:bg-[#7fd8d3]"
        >
          {loading ? 'Preparing…' : 'Continue with Google'}
        </button>

        {error && (
          <p className="mt-4 text-sm text-red-500 text-center">{error.message ?? 'Sign-in failed. Try again.'}</p>
        )}
      </div>
    </div>
  );
};

export default Login;

