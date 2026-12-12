import React, { useState } from 'react';
import { 
  Lock, 
  ShieldCheck, 
  User, 
  KeyRound, 
  CarFront, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

export default function AdminLoginScreen({ onLoginSuccess, settings }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    // Validate Super Admin Credentials
    // Default username: admin
    // Default password: Amore@123#
    setTimeout(() => {
      if (cleanUser === 'admin' && cleanPass === 'Amore@123#') {
        const superAdminUser = {
          id: 'super-admin-001',
          username: 'admin',
          name: 'Super Administrator',
          role: 'Managing Director & Super Admin',
          email: 'admin@autovault.luxury',
          phone: '+91 98201 00001',
          tier: 'Super Admin Level 1',
          authenticatedAt: new Date().toISOString()
        };
        try {
          localStorage.setItem('av_admin_user', JSON.stringify(superAdminUser));
        } catch {}
        onLoginSuccess(superAdminUser);
      } else {
        setErrorMsg('Invalid Super Admin credentials. Please verify your User ID and Password.');
      }
      setLoading(false);
    }, 400);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-950 to-black flex items-center justify-center p-4 selection:bg-amber-500 selection:text-white">
      {/* Background ambient luxury lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md bg-slate-900/90 backdrop-blur-2xl border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-500/25 border border-amber-400/30">
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="w-12 h-12 object-contain" />
            ) : (
              <CarFront className="w-8 h-8 text-white" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-black text-white font-cinzel tracking-wider">
              {settings?.brandName ? (
                settings.brandName.toLowerCase().includes('recarz') ? (
                  <>REC<span className="text-amber-500">ARZ</span></>
                ) : (
                  settings.brandName
                )
              ) : (
                <>REC<span className="text-amber-500">ARZ</span></>
              )}
            </h1>
            <p className="text-[11px] font-bold text-amber-400/90 uppercase tracking-widest mt-1">
              Super Admin Executive Portal
            </p>
          </div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-[10px] font-semibold text-slate-300">
            <Lock className="w-3 h-3 text-emerald-400" />
            <span>Authorized Personnel Only • 256-Bit SSL</span>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-semibold flex items-center space-x-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Super Admin Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Super Admin User ID
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter User ID (e.g. admin)"
                className="w-full bg-slate-800/90 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-xs text-white font-medium focus:outline-none focus:border-amber-500 focus:bg-slate-800 transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[10px] text-slate-400 hover:text-amber-400 flex items-center space-x-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{showPassword ? 'Hide' : 'Show'}</span>
              </button>
            </div>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Super Admin Password"
                className="w-full bg-slate-800/90 border border-slate-700 rounded-xl pl-10 pr-10 py-3 text-xs text-white font-mono tracking-wider focus:outline-none focus:border-amber-500 focus:bg-slate-800 transition-colors"
              />
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/60 text-[11px] text-slate-400 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Default User ID:</span>
              <strong className="text-amber-400 font-mono">admin</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Default Password:</span>
              <strong className="text-amber-400 font-mono">Amore@123#</strong>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !username.trim() || !password.trim()}
            className="w-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 disabled:opacity-50 text-white py-3.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-amber-600/30 flex items-center justify-center space-x-2 cursor-pointer active:scale-98"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Sign In to Super Admin Console'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
