import React, { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ShieldCheck,
  Users,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCompactCurrency, formatCurrency } from '../../utils/format';
import { BrandLogo } from '../BrandLogo';
import { PWAInstallButton } from '../PWAInstallPopup';
import { TopVerificationMarquee } from '../TopVerificationMarquee';
import { ExternalChannelModal, LegalModal } from './UtilityModals';

interface LandingViewProps {
  onGetStarted: () => void;
  onSignIn: () => void;
  onOpenInstall?: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onGetStarted,
  onSignIn,
  onOpenInstall,
}) => {
  const { db } = useApp();
  const { settings } = db;
  const [footerModal, setFooterModal] = useState<null | 'privacy' | 'terms' | 'support'>(null);

  return (
    <div className="min-h-screen flex flex-col bg-[#090D0C] text-[#F1F5F3]">
      {/* Top Verification Marquee Ticker */}
      <TopVerificationMarquee />

      {/* Responsive Header */}
      <header className="sticky top-0 z-30 bg-[#090D0C]/92 backdrop-blur-md border-b border-[#1F2925]/70">
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <BrandLogo size="md" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-[#00D084] uppercase truncate leading-tight">
                {settings.appName}
              </h1>
              <p className="text-[11px] sm:text-xs text-[#7E9088] truncate">
                {settings.appSubtitle || 'Rewards & Cashback'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenInstall && <PWAInstallButton onTrigger={onOpenInstall} compact />}
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#1F2925] bg-[#111715] text-xs font-semibold text-[#D6E0DB] hover:text-[#00D084] hover:border-[#2C3B35] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      {/* Responsive Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-7 sm:pt-12 pb-8 flex flex-col justify-between gap-8 sm:gap-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          {/* Hero Column */}
          <section className="lg:col-span-7 space-y-5 sm:space-y-6">
            <div className="flex items-center gap-2 text-xs font-medium text-[#00D084]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{settings.trustBadgeText || 'Trusted by 10,000+ users across Nigeria'}</span>
            </div>

            <div className="space-y-3">
              <h2 className="text-[28px] sm:text-[38px] lg:text-[44px] font-extrabold tracking-tight leading-[1.1] text-[#F1F5F3] [text-wrap:balance]">
                {settings.heroHeadline || 'Earn cashback on every transaction'}
              </h2>
              <p className="text-sm sm:text-base text-[#92A39B] leading-relaxed max-w-xl">
                {settings.heroSubtext ||
                  'Open your cashback wallet in seconds, unlock an instant welcome reward, claim daily bonuses, and withdraw directly to any local bank account.'}
              </p>
            </div>

            {/* Primary CTA */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={onGetStarted}
                className="w-full sm:w-auto sm:min-w-[220px] min-h-[52px] px-6 rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.985] text-[#05140E] font-bold text-[15px] flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00D084]/20"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* 3-Column Dynamic Highlight Grid */}
            <div aria-label="Reward highlights" className="grid grid-cols-3 gap-2 sm:gap-3 pt-1">
              <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-3 sm:p-4 flex flex-col justify-between min-w-0">
                <span className="font-mono text-base sm:text-xl font-bold text-[#F59E0B] tabular-nums leading-tight truncate">
                  {formatCompactCurrency(settings.signUpBonus)}
                </span>
                <span className="text-[11px] sm:text-xs font-medium text-[#8B9D95] mt-1.5 leading-snug">
                  Sign-Up Bonus
                </span>
              </div>

              <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-3 sm:p-4 flex flex-col justify-between min-w-0">
                <span className="font-mono text-base sm:text-xl font-bold text-[#00D084] tabular-nums leading-tight truncate">
                  {formatCurrency(settings.referralBonus)}
                </span>
                <span className="text-[11px] sm:text-xs font-medium text-[#8B9D95] mt-1.5 leading-snug">
                  Per Referral
                </span>
              </div>

              <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-3 sm:p-4 flex flex-col justify-between min-w-0">
                <span className="font-mono text-base sm:text-xl font-bold text-[#F1F5F3] tabular-nums leading-tight truncate">
                  Instant
                </span>
                <span className="text-[11px] sm:text-xs font-medium text-[#8B9D95] mt-1.5 leading-snug">
                  Withdrawals
                </span>
              </div>
            </div>
          </section>

          {/* Feature Cards Column */}
          <section aria-label="Platform features" className="lg:col-span-5 space-y-3">
            <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#00D084]/10 border border-[#00D084]/20 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#00D084]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#F1F5F3]">Bank-grade security</h3>
                <p className="text-xs text-[#899B93] mt-1 leading-relaxed">
                  Protected wallet ledgers and verified settlement codes keep every payout safe.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/20 flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5 text-[#F59E0B]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#F1F5F3]">Instant payouts</h3>
                <p className="text-xs text-[#899B93] mt-1 leading-relaxed">
                  Claim {formatCurrency(settings.dailyClaimAmount)} every 24 hours and transfer straight to all Nigerian banks.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#111715] border border-[#1F2925] p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#00D084]/10 border border-[#00D084]/20 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-[#00D084]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#F1F5F3]">Referral program</h3>
                <p className="text-xs text-[#899B93] mt-1 leading-relaxed">
                  Share your personal code and earn {formatCurrency(settings.referralBonus)} instantly for every friend who signs up.
                </p>
              </div>
            </div>

            {/* Verified & Licensed by CBN Banner */}
            <div className="w-full min-h-[50px] px-4 py-3 rounded-2xl bg-[#0A2219] border border-[#00D084]/25 flex items-center justify-center gap-2 text-center">
              <ShieldCheck className="w-4 h-4 text-[#00D084] shrink-0" />
              <span className="text-xs font-semibold text-[#F1F5F3]">
                {settings.licenseBadgeText || 'Verified & Licensed by CBN'}
              </span>
            </div>
          </section>
        </div>

        {/* Rich Branded Footer */}
        <footer className="pt-6 pb-2 border-t border-[#1F2925]/80 flex flex-col items-center text-center space-y-3">
          <div className="flex items-center justify-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="text-sm font-extrabold tracking-tight text-[#00D084] uppercase">
              {settings.appName}
            </span>
          </div>

          <p className="text-xs text-[#8E9F97] max-w-sm">
            {settings.footerTagline || 'Your trusted partner for daily rewards & cashback'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#94A69E]">
            <button
              type="button"
              onClick={() => setFooterModal('privacy')}
              className="hover:text-[#F1F5F3] transition-colors py-1"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true" className="text-[#4B5C55]">•</span>
            <button
              type="button"
              onClick={() => setFooterModal('terms')}
              className="hover:text-[#F1F5F3] transition-colors py-1"
            >
              Terms of Service
            </button>
            <span aria-hidden="true" className="text-[#4B5C55]">•</span>
            <button
              type="button"
              onClick={() => setFooterModal('support')}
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

      <AnimatePresence>
        {footerModal === 'privacy' && (
          <LegalModal kind="privacy" onClose={() => setFooterModal(null)} />
        )}
        {footerModal === 'terms' && (
          <LegalModal kind="terms" onClose={() => setFooterModal(null)} />
        )}
        {footerModal === 'support' && (
          <ExternalChannelModal kind="support" onClose={() => setFooterModal(null)} />
        )}
      </AnimatePresence>
    </div>
  );
};
