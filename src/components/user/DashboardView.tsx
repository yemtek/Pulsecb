import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Check,
  Clock,
  Copy,
  Disc3,
  Eye,
  EyeOff,
  Gift,
  Headphones,
  History,
  KeyRound,
  LogOut,
  MessageSquare,
  PlusCircle,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  copyTextToClipboard,
  formatCountdownHMS,
  formatCurrency,
  formatCurrencySpaced,
  formatDateTime,
  getTimeGreeting,
} from '../../utils/format';
import { BrandLogo } from '../BrandLogo';
import { TopVerificationMarquee } from '../TopVerificationMarquee';
import { PaymentFlowModal } from './PaymentFlowModal';
import { ReferEarnModal } from './ReferEarnModal';
import { SpinWinModal } from './SpinWinModal';
import {
  AccountSettingsModal,
  AllTransactionsModal,
  ExternalChannelModal,
  LegalModal,
  NotificationsModal,
} from './UtilityModals';
import { WithdrawModal } from './WithdrawModal';

type ActiveModal =
  | null
  | 'withdraw'
  | 'buy_code'
  | 'deposit'
  | 'refer'
  | 'community'
  | 'support'
  | 'game'
  | 'notifications'
  | 'settings'
  | 'transactions'
  | 'privacy'
  | 'terms';

const COOLDOWN_MS = 24 * 3600 * 1000;

interface DashboardViewProps {
  onOpenInstall?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onOpenInstall }) => {
  const { db, currentUser, claimDailyBonus, logoutUser, showToast } = useApp();
  const { settings } = db;

  const [balanceHidden, setBalanceHidden] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [activeSlide, setActiveSlide] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Live 1-second timer for 24-hour Daily Claim countdown
  useEffect(() => {
    const interval = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Auto-slide promo carousel every 5 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 3);
    }, 5200);
    return () => window.clearInterval(timer);
  }, []);

  if (!currentUser) return null;

  const firstName = currentUser.fullName.split(' ')[0] || currentUser.fullName;
  const unreadNotifs = currentUser.notifications.filter((n) => !n.read).length;

  const remainingCooldownMs = currentUser.lastDailyClaimAt
    ? Math.max(0, currentUser.lastDailyClaimAt + COOLDOWN_MS - nowTick)
    : 0;
  const isClaimReady = remainingCooldownMs === 0;

  const handleDailyClaim = () => {
    if (!isClaimReady) return;
    const res = claimDailyBonus();
    if (!res.ok && res.error) {
      showToast({ type: 'warning', title: 'Daily Claim', description: res.error });
    }
  };

  const handleCopyCashbackCode = async () => {
    if (!currentUser.cashbackCode) return;
    const ok = await copyTextToClipboard(currentUser.cashbackCode);
    if (ok) {
      setCopiedCode(true);
      showToast({
        type: 'success',
        title: 'CashBack Code Copied',
        description: currentUser.cashbackCode,
      });
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const promoBanners = [
    {
      id: 'daily',
      image: '/src/assets/images/promo_daily_bonus_1795818576110.jpg',
      kicker: 'Daily Cashback Drop',
      title: `Claim ${formatCurrency(settings.dailyClaimAmount)} every 24h`,
      subtitle: 'Tap your gold claim button daily to grow your withdrawable balance.',
      cta: isClaimReady ? 'Claim Now' : `Next in ${formatCountdownHMS(remainingCooldownMs)}`,
      onClick: () => {
        if (isClaimReady) handleDailyClaim();
      },
    },
    {
      id: 'referral',
      image: '/src/assets/images/promo_referral_network_1795818578026.jpg',
      kicker: 'Referral Network',
      title: `Earn ${formatCurrency(settings.referralBonus)} per friend`,
      subtitle: 'Share your personal invite code and unlock instant referral credits.',
      cta: 'Invite Friends',
      onClick: () => setActiveModal('refer'),
    },
    {
      id: 'code',
      image: '/src/assets/images/promo_cashback_vault_1795818577357.jpg',
      kicker: 'Instant Bank Payouts',
      title: currentUser.cashbackCode ? 'Your CashBack Code is Active' : 'Unlock Fast Withdrawals',
      subtitle: currentUser.cashbackCode
        ? `Use code ${currentUser.cashbackCode} to transfer directly to any bank.`
        : `Activate your personal CashBack Code for ${formatCurrency(settings.cashbackCodePrice)}.`,
      cta: currentUser.cashbackCode ? 'Withdraw Funds' : 'Get Code',
      onClick: () => setActiveModal(currentUser.cashbackCode ? 'withdraw' : 'buy_code'),
    },
  ];

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta < 0) {
        setActiveSlide((prev) => (prev + 1) % promoBanners.length);
      } else {
        setActiveSlide((prev) => (prev - 1 + promoBanners.length) % promoBanners.length);
      }
    }
    touchStartX.current = null;
  };

  const quickActions = [
    {
      id: 'buy_code',
      label: 'Buy CashBack Code',
      sublabel: formatCurrency(settings.cashbackCodePrice),
      accent: 'text-[#00D084]',
      iconBg: 'bg-[#F59E0B]/12 border-[#F59E0B]/20 text-[#F59E0B]',
      Icon: KeyRound,
      onClick: () => setActiveModal('buy_code'),
    },
    {
      id: 'refer',
      label: 'Refer & Earn',
      sublabel: formatCurrency(settings.referralBonus),
      accent: 'text-[#F59E0B]',
      iconBg: 'bg-[#00D084]/12 border-[#00D084]/20 text-[#00D084]',
      Icon: Users,
      onClick: () => setActiveModal('refer'),
    },
    {
      id: 'community',
      label: 'Community',
      sublabel: 'Official Group',
      accent: 'text-[#92A39B]',
      iconBg: 'bg-[#00D084]/12 border-[#00D084]/20 text-[#00D084]',
      Icon: MessageSquare,
      onClick: () => setActiveModal('community'),
    },
    {
      id: 'deposit',
      label: 'Add Money',
      sublabel: formatCurrency(settings.depositAmount),
      accent: 'text-[#00D084]',
      iconBg: 'bg-[#00D084]/12 border-[#00D084]/20 text-[#00D084]',
      Icon: PlusCircle,
      onClick: () => setActiveModal('deposit'),
    },
    {
      id: 'support',
      label: 'Support',
      sublabel: 'Need Help',
      accent: 'text-[#92A39B]',
      iconBg: 'bg-[#17211E] border-[#25332E] text-[#A8B8B0]',
      Icon: Headphones,
      onClick: () => setActiveModal('support'),
    },
    {
      id: 'game',
      label: 'Game',
      sublabel: 'Spin & Win',
      accent: 'text-[#F59E0B]',
      iconBg: 'bg-[#F59E0B]/12 border-[#F59E0B]/20 text-[#F59E0B]',
      Icon: Disc3,
      onClick: () => setActiveModal('game'),
    },
  ];

  const recentTransactions = currentUser.transactions.slice(0, 5);

  return (
    <div className="min-h-screen flex flex-col bg-[#090D0C] text-[#F1F5F3]">
      {/* Top Scrolling Verification Marquee Bar (Screenshot 2) */}
      <TopVerificationMarquee />

      {/* Sticky Top App Bar */}
      <header className="sticky top-0 z-30 bg-[#090D0C]/92 backdrop-blur-md border-b border-[#1F2925]/70">
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" />
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-[#00D084] uppercase truncate">
              {settings.appName}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModal('notifications')}
              className="relative min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#111715] border border-[#1F2925] text-[#C8D4CE] hover:text-white hover:border-[#2C3B35] transition-colors"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#00D084] text-[#05140E] font-mono text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('settings')}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#111715] border border-[#1F2925] text-[#C8D4CE] hover:text-white hover:border-[#2C3B35] transition-colors"
              aria-label="Open account settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Scrollable Body */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {/* Time-Based Greeting */}
        <section>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#F1F5F3]">
            {getTimeGreeting()}, {firstName} 👋
          </h1>
          <p className="text-xs text-[#7E9088] mt-1 font-mono tabular-nums">
            Acct: {currentUser.accountNumber} · {currentUser.cashbackCode ? 'Verified Tier' : 'Standard Wallet'}
          </p>
        </section>

        {/* Responsive 1-col Mobile / 2-col Desktop Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Primary Column */}
          <div className="lg:col-span-7 space-y-6 min-w-0">
            {/* Primary Balance Card */}
            <section className="rounded-3xl bg-[#111715] border border-[#1F2925] p-5 sm:p-6 space-y-5 relative overflow-hidden">
              <div
                className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl opacity-15"
                style={{ background: 'radial-gradient(circle, #F59E0B 0%, transparent 70%)' }}
              />

              <div className="relative space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-[0.14em] text-[#8B9D95] uppercase">
                    TOTAL BALANCE
                  </span>
                  <button
                    type="button"
                    onClick={() => setBalanceHidden((prev) => !prev)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8B9D95] hover:text-[#F1F5F3] hover:bg-[#19231F] transition-colors"
                    aria-label={balanceHidden ? 'Show balance' : 'Hide balance'}
                  >
                    {balanceHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="font-mono text-[30px] sm:text-[38px] font-extrabold text-[#F59E0B] tabular-nums tracking-tight leading-none break-all">
                  {balanceHidden ? '••••••' : formatCurrencySpaced(currentUser.balance)}
                </div>

                {currentUser.cashbackCode && (
                  <div className="pt-1.5 flex items-center justify-between gap-2 text-xs text-[#8B9D95]">
                    <span>Active CashBack Code</span>
                    <button
                      type="button"
                      onClick={handleCopyCashbackCode}
                      className="font-mono font-bold text-[#00D084] flex items-center gap-1.5 hover:underline shrink-0"
                    >
                      <span>{currentUser.cashbackCode}</span>
                      {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}
              </div>

              {/* Primary Action Buttons */}
              <div className="relative grid grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setActiveModal('withdraw')}
                  className="min-h-[48px] px-3 sm:px-4 rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.98] text-[#05140E] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 transition-all shadow-md shadow-[#00D084]/15 whitespace-nowrap"
                >
                  <Wallet className="w-4 h-4 shrink-0" />
                  <span>Withdraw</span>
                </button>

                <button
                  type="button"
                  onClick={handleDailyClaim}
                  disabled={!isClaimReady}
                  className={`min-h-[48px] px-2.5 sm:px-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                    isClaimReady
                      ? 'bg-[#F59E0B] hover:bg-[#FBBF24] active:scale-[0.98] text-[#1A1202] shadow-md shadow-[#F59E0B]/15'
                      : 'bg-[#19221F] border border-[#273530] text-[#94A69E] cursor-not-allowed'
                  }`}
                >
                  {isClaimReady ? (
                    <>
                      <Gift className="w-4 h-4 shrink-0" />
                      <span className="truncate">Claim {formatCurrency(settings.dailyClaimAmount)}</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4 shrink-0 text-[#94A69E]" />
                      <span className="font-mono tabular-nums text-xs sm:text-sm">
                        {formatCountdownHMS(remainingCooldownMs)}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Promotional Banner Carousel */}
            <section aria-label="Promotions" className="space-y-3">
              <div
                className="relative overflow-hidden rounded-3xl border border-[#1F2925] bg-[#111715]"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <div
                  className="flex transition-transform duration-500 ease-out"
                  style={{ transform: `translateX(-${activeSlide * 100}%)` }}
                >
                  {promoBanners.map((banner) => (
                    <div
                      key={banner.id}
                      onClick={banner.onClick}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') banner.onClick();
                      }}
                      className="w-full shrink-0 relative h-36 sm:h-44 cursor-pointer group overflow-hidden"
                    >
                      <img
                        src={banner.image}
                        alt={banner.title}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#090D0C]/95 via-[#090D0C]/80 to-[#090D0C]/20" />
                      <div className="relative z-10 h-full p-4 sm:p-5 flex flex-col justify-between max-w-[82%] sm:max-w-[75%]">
                        <div className="space-y-1">
                          <p className="text-[11px] font-semibold text-[#00D084] tracking-wide">
                            {banner.kicker}
                          </p>
                          <h2 className="text-sm sm:text-base font-bold text-[#F1F5F3] leading-snug">
                            {banner.title}
                          </h2>
                          <p className="text-[11px] sm:text-xs text-[#A5B5AE] leading-relaxed line-clamp-2">
                            {banner.subtitle}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#F59E0B] group-hover:underline">
                          {banner.cta} →
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pagination Dots */}
              <div className="flex items-center justify-center gap-2">
                {promoBanners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Show banner ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      activeSlide === idx ? 'w-6 bg-[#00D084]' : 'w-1.5 bg-[#2A3833] hover:bg-[#3C4F48]'
                    }`}
                  />
                ))}
              </div>
            </section>

            {/* Quick Actions 2x3 Grid */}
            <section aria-label="Quick Actions" className="space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-[#F1F5F3]">Quick Actions</h2>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {quickActions.map((item) => {
                  const Icon = item.Icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className="rounded-2xl bg-[#111715] border border-[#1F2925] hover:border-[#2F4039] active:scale-[0.97] p-3 sm:p-4 flex flex-col items-center text-center gap-2 transition-all min-w-0"
                    >
                      <div
                        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBg}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="space-y-0.5 w-full min-w-0">
                        <p className="text-[11px] sm:text-xs font-semibold text-[#F1F5F3] leading-tight truncate">
                          {item.label}
                        </p>
                        <p className={`text-[10px] sm:text-[11px] font-mono font-medium tabular-nums truncate ${item.accent}`}>
                          {item.sublabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right / Secondary Column (Recent Transactions + CBN Verified Banner + Logout) */}
          <div className="lg:col-span-5 space-y-5 min-w-0">
            {/* Recent Transactions */}
            <section aria-label="Recent Transactions" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm sm:text-base font-bold text-[#F1F5F3]">Recent Transactions</h2>
                <button
                  type="button"
                  onClick={() => setActiveModal('transactions')}
                  className="text-xs font-semibold text-[#00D084] hover:underline min-h-[36px] px-1 flex items-center gap-1.5"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>View All</span>
                </button>
              </div>

              <div className="rounded-2xl bg-[#111715] border border-[#1F2925] divide-y divide-[#1F2925] overflow-hidden">
                {recentTransactions.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#7E9088]">
                    No transactions recorded yet.
                  </div>
                ) : (
                  recentTransactions.map((tx) => {
                    const isCredit = tx.type === 'credit';
                    return (
                      <div
                        key={tx.id}
                        className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#151D1A] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isCredit
                                ? 'bg-[#00D084]/12 text-[#00D084]'
                                : 'bg-[#F59E0B]/12 text-[#F59E0B]'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="w-4 h-4" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-[#F1F5F3] truncate">
                              {tx.title}
                            </p>
                            <p className="text-[11px] text-[#7E9088] truncate">
                              {formatDateTime(tx.createdAt)} · {tx.status}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`font-mono text-xs sm:text-sm font-bold tabular-nums shrink-0 ${
                            isCredit ? 'text-[#00D084]' : 'text-[#F1F5F3]'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatCurrency(tx.amount)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {/* Verified & Licensed by CBN Banner (Screenshot 1 Red Circle #1) */}
            <div className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-[#0A2219] border border-[#00D084]/25 flex items-center justify-center gap-2.5 text-center">
              <ShieldCheck className="w-5 h-5 text-[#00D084] shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-[#F1F5F3] tracking-tight">
                {settings.licenseBadgeText || 'Verified & Licensed by CBN'}
              </span>
            </div>

            {/* Red-Outlined Logout Button */}
            <button
              type="button"
              onClick={logoutUser}
              className="w-full min-h-[52px] rounded-2xl border border-red-500/45 bg-red-500/[0.06] hover:bg-red-500/15 active:scale-[0.985] text-red-400 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Rich Branded Footer (Screenshot 1 Red Circle #2) */}
        <footer className="pt-6 pb-4 border-t border-[#1F2925]/80 flex flex-col items-center text-center space-y-3.5">
          <div className="flex items-center justify-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-[#00D084] uppercase">
              {settings.appName}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[#8E9F97] max-w-sm leading-relaxed">
            {settings.footerTagline || 'Your trusted partner for daily rewards & cashback'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs text-[#94A69E]">
            <button
              type="button"
              onClick={() => setActiveModal('privacy')}
              className="hover:text-[#F1F5F3] transition-colors py-1"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true" className="text-[#4B5C55]">•</span>
            <button
              type="button"
              onClick={() => setActiveModal('terms')}
              className="hover:text-[#F1F5F3] transition-colors py-1"
            >
              Terms of Service
            </button>
            <span aria-hidden="true" className="text-[#4B5C55]">•</span>
            <button
              type="button"
              onClick={() => setActiveModal('support')}
              className="hover:text-[#00D084] transition-colors py-1"
            >
              Contact Us
            </button>
          </div>

          <p className="text-[11px] text-[#61736B]">
            © {new Date().getFullYear()} {settings.appName}. All rights reserved.
          </p>
        </footer>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {activeModal === 'withdraw' && (
          <WithdrawModal
            onClose={() => setActiveModal(null)}
            onGoToBuyCode={() => setActiveModal('buy_code')}
          />
        )}
        {activeModal === 'buy_code' && (
          <PaymentFlowModal flowType="cashback_code" onClose={() => setActiveModal(null)} />
        )}
        {activeModal === 'deposit' && (
          <PaymentFlowModal flowType="deposit" onClose={() => setActiveModal(null)} />
        )}
        {activeModal === 'refer' && <ReferEarnModal onClose={() => setActiveModal(null)} />}
        {activeModal === 'game' && <SpinWinModal onClose={() => setActiveModal(null)} />}
        {activeModal === 'notifications' && (
          <NotificationsModal onClose={() => setActiveModal(null)} />
        )}
        {activeModal === 'transactions' && (
          <AllTransactionsModal onClose={() => setActiveModal(null)} />
        )}
        {activeModal === 'settings' && (
          <AccountSettingsModal
            onClose={() => setActiveModal(null)}
            onOpenInstall={onOpenInstall}
          />
        )}
        {activeModal === 'community' && (
          <ExternalChannelModal kind="community" onClose={() => setActiveModal(null)} />
        )}
        {activeModal === 'support' && (
          <ExternalChannelModal kind="support" onClose={() => setActiveModal(null)} />
        )}
        {activeModal === 'privacy' && (
          <LegalModal kind="privacy" onClose={() => setActiveModal(null)} />
        )}
        {activeModal === 'terms' && (
          <LegalModal kind="terms" onClose={() => setActiveModal(null)} />
        )}
      </AnimatePresence>
    </div>
  );
};
