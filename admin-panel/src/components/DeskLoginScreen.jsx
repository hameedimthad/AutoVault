import React, { useState } from 'react';
import { Lock, User, Key, AlertCircle, ArrowRight, ShieldCheck, Headphones, Eye, EyeOff } from 'lucide-react';
import { API_BASE_URL } from '../utils/format';

export default function DeskLoginScreen({ targetDesk, onLoginSuccess, onSwitchToAdmin }) {
  const [username, setUsername] = useState(targetDesk?.username || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/desks/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deskId: targetDesk?.id,
          username: username.trim(),
          password: password.trim()
        })
      });

      const data = await res.json();
      if (data.success && data.desk) {
        // Save session
        try {
          sessionStorage.setItem(`av_desk_auth_${data.desk.id}`, JSON.stringify({
            deskId: data.desk.id,
            username: data.desk.username,
            timestamp: Date.now()
          }));
        } catch {}

        onLoginSuccess(data.desk);
      } else {
        setError(data.message || 'Invalid User ID or Password for this concierge desk.');
      }
    } catch (err) {
      setError('Connection to AutoVault server failed. Please ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/50 flex flex-col justify-center items-center p-4 sm:p-6 text-slate-900 relative overflow-hidden select-none">
      {/* Subtle warm luxury ambient glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-amber-400/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mb-2 shadow-sm">
            <Headphones className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold font-cinzel tracking-wider text-amber-600">
            AUTO<span className="text-slate-900">VAULT</span>
          </h1>
          <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold">
            1-on-1 Concierge Desk Authentication
          </p>
        </div>

        {/* Login Box */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-xl space-y-5">
          {/* Target Desk Banner */}
          {targetDesk && (
            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-black uppercase text-amber-700 tracking-wider">
                  {targetDesk.id.toUpperCase()} ACCESS GATEWAY
                </span>
                <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">{targetDesk.name}</p>
                <p className="text-[10px] text-slate-500 truncate">{targetDesk.role}</p>
              </div>
              <div className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-[10px] font-mono font-bold text-amber-700 shrink-0">
                LOCKED
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2 animate-shake">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Desk User ID / Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. alexander.drake"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 font-mono transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Desk Password
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter desk password"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-amber-500 font-mono transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>{loading ? 'Validating...' : 'Validate & Enter Caller Desk'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
