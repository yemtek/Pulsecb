import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Ban,
  BellRing,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  FileCheck2,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppSettings, ReceiptSubmission, User } from '../../types/app';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { BrandLogo } from '../BrandLogo';

type AdminTab =
  | 'overview'
  | 'settings'
  | 'popups'
  | 'payment'
  | 'receipts'
  | 'users'
  | 'withdrawals';

export const AdminDashboard: React.FC = () => {
  const {
    db,
    navigateTo,
    adminLogout,
    updateSettings,
    approveReceipt,
    rejectReceipt,
    adjustUserBalance,
    assignCashbackCode,
    revokeCashbackCode,
    toggleUserStatus,
    approveWithdrawal,
    declineWithdrawal,
    resetDemoData,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const logoFileInputRef = useRef<HTMLInputElement | null>(null);

  // Form copy of settings for live editing
  const [settingsForm, setSettingsForm] = useState<AppSettings>(db.settings);
  useEffect(() => {
    setSettingsForm(db.settings);
  }, [db.settings]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast({
        type: 'error',
        title: 'Invalid Logo File',
        description: 'Please upload a PNG, JPG, WEBP, or SVG image.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;

      // Keep SVG directly; downscale large raster images to 256x256 for crisp localStorage persistence
      if (file.type === 'image/svg+xml') {
        setSettingsForm((prev) => ({ ...prev, logoUrl: dataUrl }));
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const optimized = canvas.toDataURL('image/png', 0.92);
          setSettingsForm((prev) => ({ ...prev, logoUrl: optimized }));
        } else {
          setSettingsForm((prev) => ({ ...prev, logoUrl: dataUrl }));
        }
      };
      img.onerror = () => {
        setSettingsForm((prev) => ({ ...prev, logoUrl: dataUrl }));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Filters & modals
  const [receiptFilter, setReceiptFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [withdrawalFilter, setWithdrawalFilter] = useState<'pending' | 'approved' | 'declined' | 'all'>('pending');
  const [userSearch, setUserSearch] = useState('');
  const [viewingReceipt, setViewingReceipt] = useState<ReceiptSubmission | null>(null);

  // User balance adjustment modal state
  const [balanceTarget, setBalanceTarget] = useState<User | null>(null);
  const [balanceAction, setBalanceAction] = useState<'credit' | 'debit'>('credit');
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceReason, setBalanceReason] = useState('');

  // KPI metrics
  const kpis = useMemo(() => {
    const totalUsers = db.users.length;
    const pendingReceipts = db.receipts.filter((r) => r.status === 'pending').length;
    const pendingWithdrawals = db.withdrawals.filter((w) => w.status === 'pending').length;
    const totalBalanceDistributed = db.users.reduce((acc, u) => acc + u.balance, 0);
    return {
      totalUsers,
      pendingReceipts,
      pendingWithdrawals,
      totalBalanceDistributed,
    };
  }, [db]);

  const filteredReceipts = useMemo(() => {
    if (receiptFilter === 'all') return db.receipts;
    return db.receipts.filter((r) => r.status === receiptFilter);
  }, [db.receipts, receiptFilter]);

  const filteredWithdrawals = useMemo(() => {
    if (withdrawalFilter === 'all') return db.withdrawals;
    return db.withdrawals.filter((w) => w.status === withdrawalFilter);
  }, [db.withdrawals, withdrawalFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return db.users;
    return db.users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.accountNumber.includes(q) ||
        (u.cashbackCode && u.cashbackCode.toLowerCase().includes(q))
    );
  }, [db.users, userSearch]);

  const navItems: {
    id: AdminTab;
    label: string;
    Icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'settings', label: 'App & Rewards', Icon: SlidersHorizontal },
    { id: 'popups', label: 'Pop-Ups & Schedule', Icon: BellRing },
    { id: 'payment', label: 'Payment Account', Icon: Building2 },
    { id: 'receipts', label: 'Receipt Queue', Icon: FileCheck2, badge: kpis.pendingReceipts },
    { id: 'users', label: 'Users', Icon: Users },
    { id: 'withdrawals', label: 'Withdrawals', Icon: CreditCard, badge: kpis.pendingWithdrawals },
  ];

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(settingsForm);
  };

  const handleSavePaymentAccount = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      bankName: settingsForm.bankName.trim(),
      accountName: settingsForm.accountName.trim(),
      accountNumber: settingsForm.accountNumber.replace(/\D/g, '').slice(0, 10),
    });
  };

  const handleBalanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!balanceTarget) return;
    const amt = Number(balanceAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const delta = balanceAction === 'credit' ? amt : -amt;
    adjustUserBalance(balanceTarget.id, delta, balanceReason);
    setBalanceTarget(null);
    setBalanceAmount('');
    setBalanceReason('');
  };

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-[#090D0C] text-[#F1F5F3] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[#1F2925] bg-[#0D1311]">
        <div className="px-5 py-5 border-b border-[#1F2925] flex items-center gap-3">
          <BrandLogo size="md" />
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-[#F1F5F3] truncate">{db.settings.appName}</h1>
            <p className="text-[11px] text-[#7E9088]">Admin Control Panel</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.Icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#00D084]/12 text-[#00D084] border border-[#00D084]/25'
                    : 'text-[#92A39B] hover:text-[#F1F5F3] hover:bg-[#141D1A] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="font-mono text-[11px] font-bold text-[#F59E0B] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#1F2925] space-y-2">
          <button
            type="button"
            onClick={() => navigateTo('user')}
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111715] border border-[#1F2925] hover:border-[#00D084]/40 text-xs font-semibold text-[#C8D4CE] flex items-center justify-center gap-2 transition-colors"
          >
            <Smartphone className="w-4 h-4 text-[#00D084]" />
            <span>Open User App</span>
          </button>
          <button
            type="button"
            onClick={adminLogout}
            className="w-full min-h-[40px] px-3.5 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 px-4 sm:px-6 lg:px-8 py-4 bg-[#090D0C]/90 backdrop-blur-md border-b border-[#1F2925] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <div className="text-sm font-semibold text-[#F1F5F3] truncate">
              <span className="text-[#7E9088] font-normal hidden sm:inline">Admin / </span>
              <span>{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={resetDemoData}
              className="min-h-[38px] px-3 rounded-xl bg-[#111715] border border-[#1F2925] hover:border-[#2E3D37] text-xs font-medium text-[#92A39B] hover:text-[#F1F5F3] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Restore initial sample users & receipts"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Demo Data</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('user')}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#00D084] hover:bg-[#00E08F] text-[#05140E] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>View User App</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <div className="lg:hidden border-b border-[#1F2925] bg-[#0D1311] overflow-x-auto">
          <div className="flex items-center gap-1.5 px-4 py-2.5 min-w-max">
            {navItems.map((item) => {
              const Icon = item.Icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[38px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#00D084] text-[#05140E]'
                      : 'bg-[#111715] border border-[#1F2925] text-[#92A39B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="font-mono text-[11px] font-bold">({item.badge})</span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={adminLogout}
              className="min-h-[38px] px-3 rounded-xl border border-red-500/35 text-red-400 text-xs font-semibold whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* ================= 1. OVERVIEW & ANALYTICS ================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#8B9D95]">
                    <span>Total Registered Users</span>
                    <Users className="w-4 h-4 text-[#00D084]" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-[#F1F5F3] tabular-nums">
                    {kpis.totalUsers}
                  </p>
                  <p className="text-[11px] text-[#73857D]">
                    {db.users.filter((u) => u.cashbackCode).length} with active CashBack Code
                  </p>
                </div>

                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#8B9D95]">
                    <span>Pending Receipts</span>
                    <FileCheck2 className="w-4 h-4 text-[#F59E0B]" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-[#F59E0B] tabular-nums">
                    {kpis.pendingReceipts}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('receipts')}
                    className="text-[11px] font-semibold text-[#00D084] hover:underline"
                  >
                    Open verification queue →
                  </button>
                </div>

                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#8B9D95]">
                    <span>Pending Withdrawals</span>
                    <CreditCard className="w-4 h-4 text-[#F59E0B]" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-[#F59E0B] tabular-nums">
                    {kpis.pendingWithdrawals}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('withdrawals')}
                    className="text-[11px] font-semibold text-[#00D084] hover:underline"
                  >
                    Review payout requests →
                  </button>
                </div>

                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#8B9D95]">
                    <span>Total Balance Distributed</span>
                    <Wallet className="w-4 h-4 text-[#00D084]" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-[#00D084] tabular-nums">
                    {formatCurrency(kpis.totalBalanceDistributed)}
                  </p>
                  <p className="text-[11px] text-[#73857D]">Across all active wallets</p>
                </div>
              </div>

              {/* Actionable Summary Split */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#1F2925] flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#F1F5F3]">Pending Receipt Verifications</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('receipts')}
                      className="text-xs font-semibold text-[#00D084] hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  <div className="divide-y divide-[#1F2925]">
                    {db.receipts.filter((r) => r.status === 'pending').length === 0 ? (
                      <div className="p-6 text-center text-xs text-[#7E9088]">
                        All receipts have been processed.
                      </div>
                    ) : (
                      db.receipts
                        .filter((r) => r.status === 'pending')
                        .slice(0, 4)
                        .map((r) => (
                          <div
                            key={r.id}
                            className="px-5 py-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#F1F5F3] truncate">
                                {r.userName} ·{' '}
                                <span className="font-mono text-[#F59E0B]">
                                  {formatCurrency(r.amount)}
                                </span>
                              </p>
                              <p className="text-[11px] text-[#7E9088] truncate">
                                {r.type === 'cashback_code' ? 'CashBack Code' : 'Wallet Deposit'} ·{' '}
                                {formatDateTime(r.createdAt)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setViewingReceipt(r)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#17211E] border border-[#24322C] text-xs font-medium text-[#C8D4CE] hover:text-white"
                              >
                                Receipt
                              </button>
                              <button
                                type="button"
                                onClick={() => approveReceipt(r.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#00D084] text-[#05140E] text-xs font-bold hover:bg-[#00E08F]"
                              >
                                Approve
                              </button>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#1F2925] flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#F1F5F3]">Live Reward &amp; Bank Config</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="text-xs font-semibold text-[#00D084] hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="divide-y divide-[#1F2925] text-xs">
                    <div className="px-5 py-3 flex justify-between">
                      <span className="text-[#8B9D95]">Sign-Up Bonus</span>
                      <span className="font-mono font-bold text-[#F59E0B] tabular-nums">
                        {formatCurrency(db.settings.signUpBonus)}
                      </span>
                    </div>
                    <div className="px-5 py-3 flex justify-between">
                      <span className="text-[#8B9D95]">Daily Claim Reward</span>
                      <span className="font-mono font-bold text-[#00D084] tabular-nums">
                        {formatCurrency(db.settings.dailyClaimAmount)}
                      </span>
                    </div>
                    <div className="px-5 py-3 flex justify-between">
                      <span className="text-[#8B9D95]">CashBack Code Price</span>
                      <span className="font-mono font-bold text-[#F1F5F3] tabular-nums">
                        {formatCurrency(db.settings.cashbackCodePrice)}
                      </span>
                    </div>
                    <div className="px-5 py-3 flex justify-between gap-4">
                      <span className="text-[#8B9D95] shrink-0">Active Payment Bank</span>
                      <span className="font-mono text-[#00D084] truncate text-right">
                        {db.settings.bankName} · {db.settings.accountNumber}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= 2. APP & REWARD SETTINGS ================= */}
          {activeTab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#F1F5F3]">App &amp; Reward Settings</h2>
                  <p className="text-xs text-[#8B9D95]">
                    Changes save to live storage and immediately reflect across the user-facing app.
                  </p>
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#00D084] hover:bg-[#00E08F] text-[#05140E] font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Save className="w-4 h-4" />
                  <span>Save All Changes</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Branding & Channels */}
                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#F1F5F3]">Branding, Logo &amp; Channels</h3>
                    <span className="text-[11px] text-[#7E9088]">30s logo hold → Admin</span>
                  </div>

                  {/* Logo Editor */}
                  <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] p-4 space-y-3">
                    <div className="flex items-center gap-3.5">
                      <BrandLogo size="lg" enableAdminHold={false} previewUrl={settingsForm.logoUrl} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-xs font-semibold text-[#F1F5F3]">Web App Logo</p>
                        <p className="text-[11px] text-[#7E9088]">
                          Upload an icon/logo or paste an image URL below.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            ref={logoFileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => logoFileInputRef.current?.click()}
                            className="px-3 py-1.5 rounded-lg bg-[#00D084]/15 border border-[#00D084]/35 text-[#00D084] hover:bg-[#00D084]/25 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                          >
                            <ImagePlus className="w-3.5 h-3.5" />
                            <span>Upload Logo</span>
                          </button>
                          {settingsForm.logoUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setSettingsForm({ ...settingsForm, logoUrl: '' });
                                if (logoFileInputRef.current) logoFileInputRef.current.value = '';
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-red-500/35 text-red-400 hover:bg-red-500/15 text-xs font-medium flex items-center gap-1 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Reset Default</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#8B9D95]">
                        Or Logo Image URL
                      </label>
                      <input
                        type="text"
                        value={
                          settingsForm.logoUrl.startsWith('data:')
                            ? ''
                            : settingsForm.logoUrl
                        }
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, logoUrl: e.target.value })
                        }
                        placeholder={
                          settingsForm.logoUrl.startsWith('data:')
                            ? 'Uploaded image ready (click Save All Changes)'
                            : 'https://example.com/logo.png'
                        }
                        className="w-full min-h-[40px] px-3 rounded-xl bg-[#111715] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-xs text-[#F1F5F3] placeholder:text-[#5B6E66]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">App Name</label>
                      <input
                        type="text"
                        required
                        value={settingsForm.appName}
                        onChange={(e) => setSettingsForm({ ...settingsForm, appName: e.target.value })}
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">App Subtitle / Tagline</label>
                      <input
                        type="text"
                        value={settingsForm.appSubtitle}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, appSubtitle: e.target.value })
                        }
                        placeholder="Rewards & Cashback"
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                      />
                    </div>
                  </div>

                  {/* PWA App Name & Home Screen Identity */}
                  <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F1F5F3]">
                          PWA Installed App Name
                        </p>
                        <p className="text-[11px] text-[#7E9088]">
                          Displayed in the browser install dialog and under the mobile home screen icon.
                        </p>
                      </div>
                      <div className="flex flex-col items-center gap-1 shrink-0 px-2">
                        <BrandLogo size="sm" enableAdminHold={false} previewUrl={settingsForm.logoUrl} />
                        <span className="text-[10px] font-medium text-[#C8D4CE] max-w-[68px] truncate">
                          {settingsForm.pwaShortName || settingsForm.appName}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-[#A9B9B2]">
                          PWA Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={settingsForm.pwaAppName}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, pwaAppName: e.target.value })
                          }
                          placeholder="NairaPulse — Rewards & Cashback"
                          className="w-full min-h-[42px] px-3 rounded-xl bg-[#111715] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3]"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] font-medium text-[#A9B9B2]">
                            Home Screen Short Name
                          </label>
                          <span
                            className={`font-mono text-[10px] tabular-nums ${
                              settingsForm.pwaShortName.length <= 12
                                ? 'text-[#00D084]'
                                : 'text-[#F59E0B]'
                            }`}
                          >
                            {settingsForm.pwaShortName.length}/12
                          </span>
                        </div>
                        <input
                          type="text"
                          maxLength={12}
                          required
                          value={settingsForm.pwaShortName}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              pwaShortName: e.target.value.slice(0, 12),
                            })
                          }
                          placeholder="NairaPulse"
                          className="w-full min-h-[42px] px-3 rounded-xl bg-[#111715] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">
                        Official Domain (Top Ticker)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.officialDomain}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, officialDomain: e.target.value })
                        }
                        placeholder="www.nairapulse.com"
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-xs text-[#00D084]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">
                        License Verification Banner
                      </label>
                      <input
                        type="text"
                        value={settingsForm.licenseBadgeText}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, licenseBadgeText: e.target.value })
                        }
                        placeholder="Verified & Licensed by CBN"
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Footer Tagline</label>
                    <input
                      type="text"
                      value={settingsForm.footerTagline}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, footerTagline: e.target.value })
                      }
                      placeholder="Your trusted partner for daily rewards & cashback"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Landing Hero Headline</label>
                    <input
                      type="text"
                      value={settingsForm.heroHeadline}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, heroHeadline: e.target.value })
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Landing Hero Subtext</label>
                    <textarea
                      rows={2}
                      value={settingsForm.heroSubtext}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, heroSubtext: e.target.value })
                      }
                      className="w-full p-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3] leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Trust Badge Text</label>
                    <input
                      type="text"
                      value={settingsForm.trustBadgeText}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, trustBadgeText: e.target.value })
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Top Marquee Ticker Text</label>
                    <textarea
                      rows={3}
                      required
                      value={settingsForm.marqueeText}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, marqueeText: e.target.value })
                      }
                      className="w-full p-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3] leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">Support URL</label>
                      <input
                        type="url"
                        required
                        value={settingsForm.supportUrl}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, supportUrl: e.target.value })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-xs text-[#F1F5F3]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">Community URL</label>
                      <input
                        type="url"
                        required
                        value={settingsForm.communityUrl}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, communityUrl: e.target.value })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-xs text-[#F1F5F3]"
                      />
                    </div>
                  </div>
                </div>

                {/* Reward & Pricing Figures */}
                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-4">
                  <h3 className="text-sm font-bold text-[#F1F5F3]">Reward &amp; Pricing Controls (₦)</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">Sign-Up Bonus</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={settingsForm.signUpBonus}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, signUpBonus: Number(e.target.value) })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#F59E0B] tabular-nums"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">Daily Claim Amount</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={settingsForm.dailyClaimAmount}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            dailyClaimAmount: Number(e.target.value),
                          })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#00D084] tabular-nums"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">Referral Bonus</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={settingsForm.referralBonus}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            referralBonus: Number(e.target.value),
                          })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#F1F5F3] tabular-nums"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">CashBack Code Price</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={settingsForm.cashbackCodePrice}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            cashbackCodePrice: Number(e.target.value),
                          })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#F1F5F3] tabular-nums"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block text-xs font-medium text-[#A9B9B2]">Default Deposit Amount</label>
                      <input
                        type="number"
                        min={1000}
                        required
                        value={settingsForm.depositAmount}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            depositAmount: Number(e.target.value),
                          })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#F1F5F3] tabular-nums"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Important Notice Modal Settings */}
              <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#F1F5F3]">Important Notice Modal</h3>
                    <p className="text-xs text-[#8B9D95]">
                      Shown before bank payment details during Buy CashBack Code and Deposit flows.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settingsForm.noticeModalEnabled}
                    onClick={() =>
                      setSettingsForm({
                        ...settingsForm,
                        noticeModalEnabled: !settingsForm.noticeModalEnabled,
                      })
                    }
                    className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                      settingsForm.noticeModalEnabled ? 'bg-[#00D084]' : 'bg-[#26332E]'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-[#090D0C] transition-transform ${
                        settingsForm.noticeModalEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Notice Title</label>
                    <input
                      type="text"
                      value={settingsForm.noticeModalTitle}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, noticeModalTitle: e.target.value })
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Notice Message</label>
                    <textarea
                      rows={3}
                      value={settingsForm.noticeModalMessage}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, noticeModalMessage: e.target.value })
                      }
                      className="w-full p-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3] leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* ================= 2B. SEQUENTIAL POP-UPS & SCHEDULE ================= */}
          {activeTab === 'popups' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#F1F5F3]">
                    Sequential Pop-Ups &amp; Interval Scheduler
                  </h2>
                  <p className="text-xs text-[#8B9D95]">
                    App Installation pops up first, followed automatically by Official Support Platform on your chosen repeat schedule.
                  </p>
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#00D084] hover:bg-[#00E08F] text-[#05140E] font-bold text-xs flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Pop-Up Schedule</span>
                </button>
              </div>

              {/* Timing Scheduler Card */}
              <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#F59E0B]" />
                  <h3 className="text-sm font-bold text-[#F1F5F3]">Pop-Up Timing Schedule</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">
                      Initial Delay (seconds)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      required
                      value={settingsForm.popupInitialDelaySec}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          popupInitialDelaySec: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#00D084] tabular-nums"
                    />
                    <p className="text-[11px] text-[#73857D]">Wait time before 1st pop-up opens.</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">
                      Gap Between Pop-Ups (seconds)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      required
                      value={settingsForm.popupSequenceGapSec}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          popupSequenceGapSec: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#F59E0B] tabular-nums"
                    />
                    <p className="text-[11px] text-[#73857D]">
                      Delay after closing Install before Support pops up.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">
                      Repeat Interval (seconds · 0 = once)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={86400}
                      required
                      value={settingsForm.popupIntervalSeconds}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          popupIntervalSeconds: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#F1F5F3] tabular-nums"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {[
                        { label: 'Once', val: 0 },
                        { label: '30s', val: 30 },
                        { label: '1m', val: 60 },
                        { label: '3m', val: 180 },
                        { label: '5m', val: 300 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setSettingsForm({ ...settingsForm, popupIntervalSeconds: preset.val })
                          }
                          className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold border transition-colors ${
                            settingsForm.popupIntervalSeconds === preset.val
                              ? 'bg-[#00D084]/15 border-[#00D084]/40 text-[#00D084]'
                              : 'bg-[#0C1210] border-[#1F2925] text-[#8B9D95] hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Pop-Up 1: PWA Install */}
                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#F1F5F3]">
                        1. App Installation Pop-Up
                      </h3>
                      <p className="text-xs text-[#8B9D95]">Prompts visitors to install the PWA.</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settingsForm.installPopupEnabled}
                      onClick={() =>
                        setSettingsForm({
                          ...settingsForm,
                          installPopupEnabled: !settingsForm.installPopupEnabled,
                        })
                      }
                      className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                        settingsForm.installPopupEnabled ? 'bg-[#00D084]' : 'bg-[#26332E]'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-[#090D0C] transition-transform ${
                          settingsForm.installPopupEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">
                        PWA Full App Name
                      </label>
                      <input
                        type="text"
                        value={settingsForm.pwaAppName}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, pwaAppName: e.target.value })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-medium text-[#A9B9B2]">
                          PWA Home Screen Name
                        </label>
                        <span className="font-mono text-[10px] text-[#00D084] tabular-nums">
                          {settingsForm.pwaShortName.length}/12
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={12}
                        value={settingsForm.pwaShortName}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            pwaShortName: e.target.value.slice(0, 12),
                          })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Pop-Up Title</label>
                    <input
                      type="text"
                      value={settingsForm.installPopupTitle}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, installPopupTitle: e.target.value })
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Pop-Up Message</label>
                    <textarea
                      rows={3}
                      value={settingsForm.installPopupMessage}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, installPopupMessage: e.target.value })
                      }
                      className="w-full p-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3] leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Button Label</label>
                    <input
                      type="text"
                      value={settingsForm.installPopupButtonText}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          installPopupButtonText: e.target.value,
                        })
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                    />
                  </div>
                </div>

                {/* Pop-Up 2: Join Official Support Platform */}
                <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[#F1F5F3]">
                        2. Join Official Support Platform Pop-Up
                      </h3>
                      <p className="text-xs text-[#8B9D95]">
                        Appears right after the Install pop-up closes.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settingsForm.supportPopupEnabled}
                      onClick={() =>
                        setSettingsForm({
                          ...settingsForm,
                          supportPopupEnabled: !settingsForm.supportPopupEnabled,
                        })
                      }
                      className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                        settingsForm.supportPopupEnabled ? 'bg-[#00D084]' : 'bg-[#26332E]'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-[#090D0C] transition-transform ${
                          settingsForm.supportPopupEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Pop-Up Title</label>
                    <input
                      type="text"
                      value={settingsForm.supportPopupTitle}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, supportPopupTitle: e.target.value })
                      }
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Pop-Up Message</label>
                    <textarea
                      rows={3}
                      value={settingsForm.supportPopupMessage}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, supportPopupMessage: e.target.value })
                      }
                      className="w-full p-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3] leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">Button Label</label>
                      <input
                        type="text"
                        value={settingsForm.supportPopupButtonText}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            supportPopupButtonText: e.target.value,
                          })
                        }
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#A9B9B2]">
                        Support Platform URL
                      </label>
                      <input
                        type="url"
                        value={settingsForm.supportPopupUrl}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, supportPopupUrl: e.target.value })
                        }
                        placeholder="https://t.me/nairapulse_support"
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-xs text-[#F1F5F3]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* ================= 3. PAYMENT ACCOUNT SETTINGS ================= */}
          {activeTab === 'payment' && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <form
                onSubmit={handleSavePaymentAccount}
                className="lg:col-span-3 rounded-2xl bg-[#111715] border border-[#1F2925] p-6 space-y-5"
              >
                <div>
                  <h2 className="text-lg font-bold text-[#F1F5F3]">Merchant Receiving Account</h2>
                  <p className="text-xs text-[#8B9D95] mt-1">
                    Updates immediately reflect on the Buy CashBack Code and Deposit payment screens.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Bank Name</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.bankName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, bankName: e.target.value })}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#A9B9B2]">Account Name</label>
                    <input
                      type="text"
                      required
                      value={settingsForm.accountName}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, accountName: e.target.value })
                      }
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-medium text-[#A9B9B2]">Account Number</label>
                      <span className="font-mono text-xs text-[#7E9088] tabular-nums">
                        {settingsForm.accountNumber.length}/10
                      </span>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={settingsForm.accountNumber}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          accountNumber: e.target.value.replace(/\D/g, '').slice(0, 10),
                        })
                      }
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm tracking-wider text-[#00D084] tabular-nums"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="min-h-[48px] px-6 rounded-xl bg-[#00D084] hover:bg-[#00E08F] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Update Payment Account</span>
                </button>
              </form>

              {/* Live Preview Card */}
              <div className="lg:col-span-2 rounded-2xl bg-[#111715] border border-[#1F2925] p-6 space-y-4">
                <p className="text-xs font-semibold text-[#8B9D95]">Live User Payment Card Preview</p>
                <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] divide-y divide-[#1F2925] text-xs">
                  <div className="px-4 py-3.5 flex justify-between gap-2">
                    <span className="text-[#7E9088]">Bank Name</span>
                    <span className="font-semibold text-[#F1F5F3] text-right">
                      {settingsForm.bankName || '—'}
                    </span>
                  </div>
                  <div className="px-4 py-3.5 flex justify-between gap-2">
                    <span className="text-[#7E9088]">Account Name</span>
                    <span className="font-semibold text-[#F1F5F3] text-right">
                      {settingsForm.accountName || '—'}
                    </span>
                  </div>
                  <div className="px-4 py-3.5 flex justify-between gap-2">
                    <span className="text-[#7E9088]">Account Number</span>
                    <span className="font-mono font-bold text-[#00D084] tracking-wider tabular-nums">
                      {settingsForm.accountNumber || '—'}
                    </span>
                  </div>
                  <div className="px-4 py-3.5 flex justify-between gap-2">
                    <span className="text-[#7E9088]">Code Price</span>
                    <span className="font-mono font-bold text-[#F59E0B] tabular-nums">
                      {formatCurrency(db.settings.cashbackCodePrice)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= 4. RECEIPT VERIFICATION QUEUE ================= */}
          {activeTab === 'receipts' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#F1F5F3]">Receipt &amp; Payment Verification</h2>
                  <p className="text-xs text-[#8B9D95]">
                    Approving a CashBack Code purchase auto-generates and assigns a unique code to the user.
                  </p>
                </div>
                <div className="inline-flex p-1 rounded-xl bg-[#111715] border border-[#1F2925] self-start">
                  {(['pending', 'approved', 'rejected', 'all'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setReceiptFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                        receiptFilter === status
                          ? 'bg-[#00D084] text-[#05140E]'
                          : 'text-[#8B9D95] hover:text-[#F1F5F3]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#111715] border border-[#1F2925] overflow-hidden">
                {filteredReceipts.length === 0 ? (
                  <div className="p-10 text-center text-xs text-[#7E9088]">
                    No receipt submissions in the &ldquo;{receiptFilter}&rdquo; view.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#1F2925] text-[11px] font-semibold text-[#7E9088] bg-[#0D1311]">
                          <th className="py-3 px-4">User</th>
                          <th className="py-3 px-4">Type</th>
                          <th className="py-3 px-4 text-right">Amount</th>
                          <th className="py-3 px-4">Submitted</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1F2925] text-xs">
                        {filteredReceipts.map((r) => (
                          <tr key={r.id} className="hover:bg-[#151D1A] transition-colors">
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#F1F5F3]">{r.userName}</p>
                              <p className="text-[11px] text-[#7E9088]">{r.userEmail}</p>
                            </td>
                            <td className="py-3.5 px-4 text-[#C8D4CE]">
                              {r.type === 'cashback_code' ? 'CashBack Code' : 'Wallet Deposit'}
                              {r.generatedCode && (
                                <p className="font-mono text-[11px] text-[#00D084] mt-0.5">
                                  Issued: {r.generatedCode}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-bold text-[#F59E0B] tabular-nums">
                              {formatCurrency(r.amount)}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[11px] text-[#8B9D95] whitespace-nowrap">
                              {formatDateTime(r.createdAt)}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`font-semibold capitalize ${
                                  r.status === 'approved'
                                    ? 'text-[#00D084]'
                                    : r.status === 'rejected'
                                    ? 'text-red-400'
                                    : 'text-[#F59E0B]'
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setViewingReceipt(r)}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#17211E] border border-[#24322C] hover:border-[#00D084]/40 text-[#E2ECE7] font-medium flex items-center gap-1 whitespace-nowrap"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View Receipt</span>
                                </button>
                                {r.status === 'pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => approveReceipt(r.id)}
                                      className="px-2.5 py-1.5 rounded-lg bg-[#00D084] hover:bg-[#00E08F] text-[#05140E] font-bold flex items-center gap-1 whitespace-nowrap"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Approve</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => rejectReceipt(r.id)}
                                      className="px-2.5 py-1.5 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/15 font-semibold flex items-center gap-1 whitespace-nowrap"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                      <span>Reject</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= 5. USER MANAGEMENT ================= */}
          {activeTab === 'users' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#F1F5F3]">User Management</h2>
                  <p className="text-xs text-[#8B9D95]">
                    Adjust wallet balances, assign or revoke CashBack Codes, and manage account status.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, email, account..."
                    className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#111715] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-xs text-[#F1F5F3]"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#111715] border border-[#1F2925] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#1F2925] text-[11px] font-semibold text-[#7E9088] bg-[#0D1311]">
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Account No.</th>
                        <th className="py-3 px-4 text-right">Balance</th>
                        <th className="py-3 px-4">CashBack Code</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1F2925] text-xs">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-[#7E9088]">
                            No users found matching &ldquo;{userSearch}&rdquo;.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-[#151D1A] transition-colors">
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#F1F5F3]">{u.fullName}</p>
                              <p className="text-[11px] text-[#7E9088]">{u.email}</p>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[#C8D4CE] tabular-nums">
                              {u.accountNumber}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-bold text-[#F59E0B] tabular-nums">
                              {formatCurrency(u.balance)}
                            </td>
                            <td className="py-3.5 px-4">
                              {u.cashbackCode ? (
                                <span className="font-mono font-bold text-[#00D084]">
                                  {u.cashbackCode}
                                </span>
                              ) : (
                                <span className="text-[#7E9088]">None</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`font-semibold capitalize ${
                                  u.status === 'active' ? 'text-[#00D084]' : 'text-red-400'
                                }`}
                              >
                                {u.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBalanceTarget(u);
                                    setBalanceAction('credit');
                                    setBalanceAmount('');
                                    setBalanceReason('');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#17211E] border border-[#24322C] hover:border-[#F59E0B]/50 text-[#F59E0B] font-semibold whitespace-nowrap"
                                >
                                  Credit/Debit
                                </button>

                                {u.cashbackCode ? (
                                  <button
                                    type="button"
                                    onClick={() => revokeCashbackCode(u.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#17211E] border border-[#24322C] hover:border-red-400/50 text-[#C8D4CE] hover:text-red-300 font-medium whitespace-nowrap"
                                  >
                                    Revoke Code
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => assignCashbackCode(u.id)}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#00D084]/15 border border-[#00D084]/35 text-[#00D084] hover:bg-[#00D084]/25 font-semibold flex items-center gap-1 whitespace-nowrap"
                                  >
                                    <KeyRound className="w-3 h-3" />
                                    <span>Assign Code</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => toggleUserStatus(u.id)}
                                  className={`px-2.5 py-1.5 rounded-lg border font-semibold flex items-center gap-1 whitespace-nowrap ${
                                    u.status === 'active'
                                      ? 'border-red-500/35 text-red-400 hover:bg-red-500/15'
                                      : 'border-[#00D084]/40 text-[#00D084] hover:bg-[#00D084]/15'
                                  }`}
                                >
                                  {u.status === 'active' ? (
                                    <>
                                      <Ban className="w-3 h-3" />
                                      <span>Suspend</span>
                                    </>
                                  ) : (
                                    <>
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Activate</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= 6. WITHDRAWAL REQUESTS ================= */}
          {activeTab === 'withdrawals' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#F1F5F3]">Withdrawal Requests</h2>
                  <p className="text-xs text-[#8B9D95]">
                    Approve payouts once dispatched, or decline to automatically refund the user&apos;s balance.
                  </p>
                </div>
                <div className="inline-flex p-1 rounded-xl bg-[#111715] border border-[#1F2925] self-start">
                  {(['pending', 'approved', 'declined', 'all'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setWithdrawalFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                        withdrawalFilter === status
                          ? 'bg-[#00D084] text-[#05140E]'
                          : 'text-[#8B9D95] hover:text-[#F1F5F3]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#111715] border border-[#1F2925] overflow-hidden">
                {filteredWithdrawals.length === 0 ? (
                  <div className="p-10 text-center text-xs text-[#7E9088]">
                    No withdrawal requests in the &ldquo;{withdrawalFilter}&rdquo; queue.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#1F2925] text-[11px] font-semibold text-[#7E9088] bg-[#0D1311]">
                          <th className="py-3 px-4">User</th>
                          <th className="py-3 px-4">Bank Details</th>
                          <th className="py-3 px-4">Code Used</th>
                          <th className="py-3 px-4 text-right">Amount</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1F2925] text-xs">
                        {filteredWithdrawals.map((w) => (
                          <tr key={w.id} className="hover:bg-[#151D1A] transition-colors">
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#F1F5F3]">{w.userName}</p>
                              <p className="text-[11px] text-[#7E9088]">{formatDateTime(w.createdAt)}</p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#F1F5F3]">{w.bankName}</p>
                              <p className="font-mono text-[11px] text-[#92A39B] tabular-nums">
                                {w.accountNumber} · {w.accountHolderName}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-[#00D084] font-semibold">
                              {w.cashbackCodeUsed}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-bold text-[#F59E0B] tabular-nums">
                              {formatCurrency(w.amount)}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`font-semibold capitalize ${
                                  w.status === 'approved'
                                    ? 'text-[#00D084]'
                                    : w.status === 'declined'
                                    ? 'text-red-400'
                                    : 'text-[#F59E0B]'
                                }`}
                              >
                                {w.status === 'approved' ? 'Paid' : w.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center justify-end gap-2">
                                {w.status === 'pending' ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => approveWithdrawal(w.id)}
                                      className="px-3 py-1.5 rounded-lg bg-[#00D084] hover:bg-[#00E08F] text-[#05140E] font-bold whitespace-nowrap"
                                    >
                                      Mark Paid
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => declineWithdrawal(w.id)}
                                      className="px-3 py-1.5 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/15 font-semibold whitespace-nowrap"
                                    >
                                      Decline
                                    </button>
                                  </>
                                ) : (
                                  <span className="text-[11px] text-[#6E8078]">
                                    {w.reviewedAt ? formatDateTime(w.reviewedAt) : 'Processed'}
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================= FULL-SIZE RECEIPT VIEWER MODAL ================= */}
      {viewingReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          onClick={() => setViewingReceipt(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[92vh] flex flex-col rounded-3xl bg-[#111715] border border-[#1F2925] overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-[#1F2925] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#F1F5F3]">
                  Payment Receipt · {viewingReceipt.userName}
                </h3>
                <p className="text-xs text-[#8B9D95]">
                  {viewingReceipt.type === 'cashback_code' ? 'CashBack Code' : 'Deposit'} ·{' '}
                  <span className="font-mono text-[#F59E0B] font-semibold">
                    {formatCurrency(viewingReceipt.amount)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white"
                aria-label="Close receipt preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 flex-1 overflow-y-auto bg-[#090D0C] flex items-center justify-center">
              <img
                src={viewingReceipt.receiptImage}
                alt={`Payment receipt from ${viewingReceipt.userName}`}
                className="max-h-[62vh] w-auto rounded-xl border border-[#1F2925] object-contain"
              />
            </div>

            {viewingReceipt.status === 'pending' && (
              <div className="p-4 border-t border-[#1F2925] flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    rejectReceipt(viewingReceipt.id);
                    setViewingReceipt(null);
                  }}
                  className="flex-1 min-h-[44px] rounded-xl border border-red-500/40 text-red-400 hover:bg-red-500/15 text-xs font-bold"
                >
                  Reject Receipt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    approveReceipt(viewingReceipt.id);
                    setViewingReceipt(null);
                  }}
                  className="flex-[2] min-h-[44px] rounded-xl bg-[#00D084] hover:bg-[#00E08F] text-[#05140E] text-xs font-bold"
                >
                  Approve &amp;{' '}
                  {viewingReceipt.type === 'cashback_code' ? 'Generate Code' : 'Credit Wallet'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= CREDIT / DEBIT USER BALANCE MODAL ================= */}
      {balanceTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setBalanceTarget(null)}
        >
          <form
            onSubmit={handleBalanceSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#111715] border border-[#1F2925] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#F1F5F3]">Adjust User Balance</h3>
                <p className="text-xs text-[#8B9D95]">
                  {balanceTarget.fullName} · Current:{' '}
                  <span className="font-mono text-[#F59E0B] font-semibold">
                    {formatCurrency(balanceTarget.balance)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBalanceTarget(null)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0C1210] border border-[#1F2925]">
              <button
                type="button"
                onClick={() => setBalanceAction('credit')}
                className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                  balanceAction === 'credit'
                    ? 'bg-[#00D084] text-[#05140E]'
                    : 'text-[#8B9D95] hover:text-white'
                }`}
              >
                Credit (+)
              </button>
              <button
                type="button"
                onClick={() => setBalanceAction('debit')}
                className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                  balanceAction === 'debit'
                    ? 'bg-red-500 text-white'
                    : 'text-[#8B9D95] hover:text-white'
                }`}
              >
                Debit (-)
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#A9B9B2]">Amount (₦)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={balanceAmount}
                  onChange={(e) => setBalanceAmount(e.target.value)}
                  placeholder="e.g. 10000"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#F1F5F3] tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#A9B9B2]">Note / Reason</label>
                <input
                  type="text"
                  value={balanceReason}
                  onChange={(e) => setBalanceReason(e.target.value)}
                  placeholder="e.g. Promotional cashback adjustment"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                />
              </div>
            </div>

            <button
              type="submit"
              className={`w-full min-h-[48px] rounded-xl font-bold text-sm transition-colors ${
                balanceAction === 'credit'
                  ? 'bg-[#00D084] hover:bg-[#00E08F] text-[#05140E]'
                  : 'bg-red-500 hover:bg-red-600 text-white'
              }`}
            >
              {balanceAction === 'credit' ? 'Apply Credit' : 'Apply Debit'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
