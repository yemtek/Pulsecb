import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Hash, User as UserIcon, Gift } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/format';
import { BrandLogo } from '../BrandLogo';

interface AuthViewProps {
  initialMode: 'register' | 'login';
  onBack: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ initialMode, onBack }) => {
  const { db, registerUser, loginUser, showToast } = useApp();
  const [mode, setMode] = useState<'register' | 'login'>(initialMode);

  // Registration state
  const [fullName, setFullName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAccountNumberChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 10);
    setAccountNumber(digitsOnly);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'register') {
      const res = registerUser({
        fullName,
        accountNumber,
        referralCode,
        email,
        password,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not create account.');
        showToast({ type: 'error', title: 'Registration Error', description: res.error });
      }
    } else {
      const res = loginUser(email, password);
      if (!res.ok) {
        setErrorMsg(res.error || 'Invalid credentials.');
        showToast({ type: 'error', title: 'Sign In Failed', description: res.error });
      }
    }
  };

  const quickFillDemo = (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('password123');
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090D0C] text-[#F1F5F3]">
      {/* Top Bar */}
      <header className="px-4 sm:px-6 py-4 border-b border-[#1F2925]/70">
        <div className="w-full max-w-md mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#111715] border border-[#1F2925] text-[#C8D4CE] hover:text-white transition-colors"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="text-sm font-extrabold tracking-tight text-[#00D084] uppercase">
              {db.settings.appName}
            </span>
          </div>
          <div className="w-10" aria-hidden="true" />
        </div>
      </header>

      <main className="flex-1 w-full max-w-md mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-center gap-6">
        {/* Mode Switcher */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#111715] border border-[#1F2925]">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
            }}
            className={`min-h-[42px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              mode === 'register'
                ? 'bg-[#00D084] text-[#05140E] shadow-sm'
                : 'text-[#899B93] hover:text-[#F1F5F3]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`min-h-[42px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              mode === 'login'
                ? 'bg-[#00D084] text-[#05140E] shadow-sm'
                : 'text-[#899B93] hover:text-[#F1F5F3]'
            }`}
          >
            Sign In
          </button>
        </div>

        {/* Heading */}
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#F1F5F3]">
            {mode === 'register' ? 'Create your cashback wallet' : 'Welcome back'}
          </h2>
          <p className="text-xs text-[#899B93] mt-1.5 leading-relaxed">
            {mode === 'register'
              ? `Sign up now to unlock your ${formatCurrency(db.settings.signUpBonus)} welcome bonus.`
              : `Sign in to manage your ${db.settings.appName} balance and daily rewards.`}
          </p>
        </div>

        {/* Error banner */}
        {errorMsg && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="auth-fullname" className="block text-xs font-medium text-[#A9B9B2]">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Emeka Nwosu"
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#111715] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3] placeholder:text-[#55665F] transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="auth-acct" className="block text-xs font-medium text-[#A9B9B2]">
                    10-Digit Account Number
                  </label>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      accountNumber.length === 10 ? 'text-[#00D084]' : 'text-[#7E9088]'
                    }`}
                  >
                    {accountNumber.length}/10
                  </span>
                </div>
                <div className="relative">
                  <Hash className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-acct"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    required
                    value={accountNumber}
                    onChange={(e) => handleAccountNumberChange(e.target.value)}
                    placeholder="0123456789"
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#111715] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm tracking-wider text-[#F1F5F3] placeholder:text-[#55665F] transition-colors tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-referral" className="block text-xs font-medium text-[#A9B9B2]">
                  Referral Code <span className="text-[#6B7E76]">(Optional)</span>
                </label>
                <div className="relative">
                  <Gift className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-referral"
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="e.g. AMIN9034"
                    className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#111715] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm uppercase text-[#F1F5F3] placeholder:text-[#55665F] transition-colors"
                  />
                </div>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#A9B9B2]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#111715] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3] placeholder:text-[#55665F] transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#A9B9B2]">
              Password <span className="text-[#6B7E76]">(min. 6 characters)</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full min-h-[48px] pl-10 pr-12 rounded-xl bg-[#111715] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3] placeholder:text-[#55665F] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#7E9088] hover:text-[#F1F5F3] transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[52px] mt-2 rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.985] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00D084]/20"
          >
            <span>{mode === 'register' ? 'Create Account & Claim Bonus' : 'Sign In to Wallet'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick demo login helper */}
        {mode === 'login' && (
          <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-4 space-y-2.5">
            <p className="text-xs font-medium text-[#92A39B]">Quick Test Accounts (password: password123)</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => quickFillDemo('amina.bello@mail.com')}
                className="text-left p-2.5 rounded-xl bg-[#0D1311] border border-[#1F2925] hover:border-[#00D084]/40 transition-colors"
              >
                <p className="text-xs font-semibold text-[#F1F5F3] truncate">Amina Bello</p>
                <p className="text-[11px] text-[#00D084] truncate">Has CashBack Code</p>
              </button>
              <button
                type="button"
                onClick={() => quickFillDemo('chinedu.okafor@mail.com')}
                className="text-left p-2.5 rounded-xl bg-[#0D1311] border border-[#1F2925] hover:border-[#F59E0B]/40 transition-colors"
              >
                <p className="text-xs font-semibold text-[#F1F5F3] truncate">Chinedu Okafor</p>
                <p className="text-[11px] text-[#F59E0B] truncate">Pending Receipt</p>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
