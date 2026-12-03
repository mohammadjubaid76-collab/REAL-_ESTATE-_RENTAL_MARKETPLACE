import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { UserRole, UserSession } from '../types/rentease';
import { loginUser, registerUser } from '../services/api';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (session: UserSession) => void;
}

export function AuthModal({ isOpen, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<UserRole>('tenant');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'login') {
        const res = await loginUser({ email: email.trim(), password, role });
        onAuthenticated({ ...res.user, token: res.token });
        onClose();
      } else {
        const res = await registerUser({
          role: role === 'landlord' ? 'landlord' : 'tenant',
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          address: address.trim(),
        });
        onAuthenticated(res.user);
        onClose();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Authentication request failed. Ensure Flask and MySQL are running.'
      );
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (presetRole: UserRole, presetEmail: string, presetPass: string) => {
    setMode('login');
    setRole(presetRole);
    setEmail(presetEmail);
    setPassword(presetPass);
    setError(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account Authentication"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="relative w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-xl space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div>
          <h2 className="font-display text-2xl font-bold text-zinc-950">
            {mode === 'login' ? 'Sign In to RentEase' : 'Create RentEase Account'}
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Authenticates against MySQL LANDLORD / TENANT records via Flask API.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'login' ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              if (role === 'admin') setRole('tenant');
              setError(null);
            }}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'register' ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-center gap-2 text-xs">
            {(['tenant', 'landlord', ...(mode === 'login' ? (['admin'] as const) : [])] as UserRole[]).map(
              (r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`flex-1 rounded-lg border py-2 font-medium capitalize cursor-pointer ${
                    role === r
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                  }`}
                >
                  {r}
                </button>
              )
            )}
          </div>

          {mode === 'register' && (
            <>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street Address, City"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </>
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
          />

          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-teal-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-900 disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="border-t border-zinc-200 pt-3 space-y-2">
            <p className="text-xs text-zinc-500">Seeded Accounts (sample_data.sql):</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => applyPreset('tenant', 'alex.turner@gmail.com', 'password123')}
                className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Alex (Tenant)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('landlord', 'john.smith@rentease.com', 'password123')}
                className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                John (Landlord)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('admin', 'admin@rentease.com', 'admin123')}
                className="rounded-md border border-zinc-200 px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
