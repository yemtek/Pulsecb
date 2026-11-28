import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from '../BrandLogo';

export const AdminLoginView: React.FC = () => {
  const { db, adminLogin, navigateTo, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = adminLogin(email, password);
    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
      showToast({ type: 'error', title: 'Access Denied', description: res.error });
    }
  };

  const fillDefaults = () => {
    setEmail('admin@app.com');
    setPassword('admin123');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#090D0C] text-[#F1F5F3] flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md space-y-6">
        <button
          type="button"
          onClick={() => navigateTo('user')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#8B9D95] hover:text-[#00D084] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {db.settings.appName} User App</span>
        </button>

        <div className="rounded-3xl bg-[#111715] border border-[#1F2925] p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex items-center gap-3.5">
            <BrandLogo size="lg" />
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#F1F5F3]">
                {db.settings.appName} Admin
              </h1>
              <p className="text-xs text-[#7E9088]">Control Panel Authentication</p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#A9B9B2]">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@app.com"
                  className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#A9B9B2]">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full min-h-[48px] pl-10 pr-12 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#7E9088] hover:text-white"
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[50px] rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.985] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00D084]/20"
            >
              <span>Sign In to Control Panel</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Clearly noted default test credentials */}
          <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <div className="flex items-center gap-1.5 text-[#00D084] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Default Test Credentials</span>
              </div>
              <p className="font-mono text-[#A9B9B2]">admin@app.com / admin123</p>
            </div>
            <button
              type="button"
              onClick={fillDefaults}
              className="px-3 py-2 rounded-xl bg-[#161F1C] border border-[#24322C] hover:border-[#00D084]/50 text-xs font-semibold text-[#F1F5F3] transition-colors shrink-0"
            >
              Auto-Fill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
