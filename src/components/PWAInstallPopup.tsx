import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Headphones,
  MoreVertical,
  Share,
  ShieldCheck,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { copyTextToClipboard } from '../utils/format';
import { BrandLogo } from './BrandLogo';

interface SequentialPopupsProps {
  externalInstallOpen?: boolean;
  onExternalInstallClose?: () => void;
}

type ActivePopup = null | 'install' | 'support';

export const SequentialPopups: React.FC<SequentialPopupsProps> = ({
  externalInstallOpen = false,
  onExternalInstallClose,
}) => {
  const { db, route, showToast } = useApp();
  const { settings } = db;
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();

  const [scheduledPopup, setScheduledPopup] = useState<ActivePopup>(null);
  const [showManualSteps, setShowManualSteps] = useState(false);

  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const canShowInstall = settings.installPopupEnabled && !isInstalled;
  const canShowSupport = settings.supportPopupEnabled;

  // Start initial pop-up sequence whenever on User App or when Admin updates schedule config
  useEffect(() => {
    clearTimer();
    setScheduledPopup(null);
    setShowManualSteps(false);

    if (route === 'admin') return;
    if (!canShowInstall && !canShowSupport) return;

    const initialDelayMs = Math.max(0.5, Number(settings.popupInitialDelaySec) || 3) * 1000;

    timerRef.current = window.setTimeout(() => {
      if (canShowInstall) {
        setScheduledPopup('install');
      } else if (canShowSupport) {
        setScheduledPopup('support');
      }
    }, initialDelayMs);

    return clearTimer;
  }, [
    route,
    canShowInstall,
    canShowSupport,
    settings.popupInitialDelaySec,
    settings.popupSequenceGapSec,
    settings.popupIntervalSeconds,
  ]);

  const scheduleNextCycle = () => {
    clearTimer();
    const intervalSec = Number(settings.popupIntervalSeconds) || 0;
    if (intervalSec <= 0 || route === 'admin') return;
    if (!canShowInstall && !canShowSupport) return;

    timerRef.current = window.setTimeout(() => {
      if (canShowInstall) {
        setScheduledPopup('install');
      } else if (canShowSupport) {
        setScheduledPopup('support');
      }
    }, intervalSec * 1000);
  };

  const handleCloseInstall = (wasManualTrigger: boolean) => {
    setShowManualSteps(false);
    if (wasManualTrigger && onExternalInstallClose) {
      onExternalInstallClose();
      return;
    }

    setScheduledPopup(null);

    // Pop up #2 ("Join Official Support Platform") immediately after Install pop-up closes
    if (canShowSupport) {
      clearTimer();
      const gapMs = Math.max(0.5, Number(settings.popupSequenceGapSec) || 2) * 1000;
      timerRef.current = window.setTimeout(() => {
        setScheduledPopup('support');
      }, gapMs);
    } else {
      scheduleNextCycle();
    }
  };

  const handleCloseSupport = () => {
    setScheduledPopup(null);
    scheduleNextCycle();
  };

  const handleInstallAction = async (wasManualTrigger: boolean) => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        showToast({
          type: 'success',
          title: `${settings.pwaShortName || settings.appName} Installed`,
          description: 'Launch directly from your home screen anytime.',
        });
        handleCloseInstall(wasManualTrigger);
      } else if (outcome === 'dismissed') {
        showToast({
          type: 'info',
          title: 'Installation Dismissed',
          description: 'You can install anytime from the header or Settings.',
        });
      }
      return;
    }
    setShowManualSteps(true);
  };

  const supportHref = (settings.supportPopupUrl || settings.supportUrl || '').trim();
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  const handleCopySupportLink = async () => {
    if (!supportHref) return;
    const ok = await copyTextToClipboard(supportHref);
    if (ok) {
      showToast({
        type: 'success',
        title: 'Support Link Copied',
        description: supportHref,
      });
    }
  };

  const showingInstall = externalInstallOpen || scheduledPopup === 'install';
  const showingSupport = !externalInstallOpen && scheduledPopup === 'support';

  return (
    <AnimatePresence mode="wait">
      {/* ==================== POP-UP 1: PWA APP INSTALLATION ==================== */}
      {showingInstall && (
        <div
          key="popup-install"
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => handleCloseInstall(externalInstallOpen)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-[#2A3833]" />
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <BrandLogo size="lg" enableAdminHold={false} />
                  <div className="min-w-0">
                    <h3
                      id="pwa-install-title"
                      className="text-base font-bold text-[#F1F5F3] leading-snug"
                    >
                      {settings.installPopupTitle || `Install ${settings.pwaAppName || settings.appName}`}
                    </h3>
                    <p className="text-xs text-[#8B9D95] mt-0.5 truncate">
                      {settings.pwaShortName || settings.appName} · {settings.officialDomain || 'Official App'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCloseInstall(externalInstallOpen)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0C1210] border border-[#1F2925] text-[#8B9D95] hover:text-white transition-colors shrink-0"
                  aria-label="Close install popup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!showManualSteps ? (
                <>
                  <p className="text-xs text-[#A5B5AE] leading-relaxed">
                    {settings.installPopupMessage ||
                      `Add ${settings.appName} to your home screen for one-tap access and faster payouts.`}
                  </p>

                  <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] p-3.5 space-y-2.5">
                    {[
                      'Launches full-screen like a native mobile app',
                      'Instant access to daily bonus claims & withdrawals',
                      'Works smoothly on Android, iPhone, iPad & Desktop',
                    ].map((benefit) => (
                      <div key={benefit} className="flex items-center gap-2.5 text-xs text-[#C8D4CE]">
                        <CheckCircle2 className="w-4 h-4 text-[#00D084] shrink-0" />
                        <span>{benefit}</span>
                      </div>
                    ))}
                  </div>

                  {isInIframe && !isInstallable ? (
                    <div className="space-y-2.5 pt-1">
                      <p className="text-[11px] text-[#F59E0B] leading-relaxed">
                        Browsers only allow app installation from a full browser tab. Open the live app in a new tab to install directly onto your device.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <a
                          href={currentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.985] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00D084]/20"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>Open Full Tab to Install</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCloseInstall(externalInstallOpen)}
                          className="sm:w-28 min-h-[48px] px-4 rounded-2xl bg-[#0C1210] border border-[#1F2925] hover:border-[#2C3B35] text-xs font-semibold text-[#92A39B] hover:text-[#F1F5F3] transition-colors"
                        >
                          Later
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleInstallAction(externalInstallOpen)}
                        className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.985] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00D084]/20"
                      >
                        <Download className="w-4 h-4" />
                        <span>
                          {settings.installPopupButtonText ||
                            (isIOS && !isInstallable ? 'How to Install' : 'Install App Now')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCloseInstall(externalInstallOpen)}
                        className="sm:w-32 min-h-[48px] px-4 rounded-2xl bg-[#0C1210] border border-[#1F2925] hover:border-[#2C3B35] text-xs font-semibold text-[#92A39B] hover:text-[#F1F5F3] transition-colors"
                      >
                        Later
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#00D084]">
                      <Smartphone className="w-4 h-4" />
                      <span>
                        {isIOS
                          ? 'Install on iPhone / iPad (Safari)'
                          : 'Add to Home Screen / Install App'}
                      </span>
                    </div>

                    {isIOS ? (
                      <ol className="space-y-2.5 text-xs text-[#C8D4CE]">
                        <li className="flex items-start gap-2.5">
                          <span className="font-mono text-[#00D084] font-bold">1.</span>
                          <span className="leading-relaxed">
                            Tap the <Share className="inline w-3.5 h-3.5 text-[#00D084] mx-0.5" />{' '}
                            <strong className="text-[#F1F5F3]">Share</strong> button in Safari.
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <span className="font-mono text-[#00D084] font-bold">2.</span>
                          <span className="leading-relaxed">
                            Tap <strong className="text-[#F1F5F3]">Add to Home Screen</strong>,
                            then tap <strong className="text-[#F1F5F3]">Add</strong>.
                          </span>
                        </li>
                      </ol>
                    ) : (
                      <ol className="space-y-2.5 text-xs text-[#C8D4CE]">
                        <li className="flex items-start gap-2.5">
                          <span className="font-mono text-[#00D084] font-bold">1.</span>
                          <span className="leading-relaxed">
                            Tap your browser menu{' '}
                            <MoreVertical className="inline w-3.5 h-3.5 text-[#00D084]" /> (or the
                            install icon in your address bar).
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <span className="font-mono text-[#00D084] font-bold">2.</span>
                          <span className="leading-relaxed">
                            Select <strong className="text-[#F1F5F3]">Install App</strong> or{' '}
                            <strong className="text-[#F1F5F3]">Add to Home screen</strong>.
                          </span>
                        </li>
                      </ol>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCloseInstall(externalInstallOpen)}
                    className="w-full min-h-[46px] rounded-xl bg-[#00D084] hover:bg-[#00E08F] text-[#05140E] font-bold text-sm transition-colors"
                  >
                    Got It
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* ==================== POP-UP 2: JOIN OFFICIAL SUPPORT PLATFORM ==================== */}
      {showingSupport && (
        <div
          key="popup-support"
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={handleCloseSupport}
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-popup-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-[#2A3833]" />
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B] shrink-0">
                    <Headphones className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="support-popup-title"
                      className="text-base font-bold text-[#F1F5F3] leading-snug"
                    >
                      {settings.supportPopupTitle || 'Join Our Official Support Platform'}
                    </h3>
                    <p className="text-xs text-[#00D084] mt-0.5 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Verified {settings.appName} Channel</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseSupport}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0C1210] border border-[#1F2925] text-[#8B9D95] hover:text-white transition-colors shrink-0"
                  aria-label="Close support popup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[#A5B5AE] leading-relaxed">
                {settings.supportPopupMessage ||
                  'Join our official support platform for instant receipt approvals, verified payout updates, and 24/7 assistance.'}
              </p>

              {supportHref && (
                <div className="rounded-xl bg-[#0C1210] border border-[#1F2925] px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#C2CEC8] truncate">{supportHref}</span>
                  <button
                    type="button"
                    onClick={handleCopySupportLink}
                    className="text-xs font-semibold text-[#00D084] hover:underline flex items-center gap-1 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <a
                  href={supportHref || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleCloseSupport}
                  className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] active:scale-[0.985] text-[#1A1202] font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#F59E0B]/20"
                >
                  <span>{settings.supportPopupButtonText || 'Join Official Support'}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={handleCloseSupport}
                  className="sm:w-28 min-h-[48px] px-4 rounded-2xl bg-[#0C1210] border border-[#1F2925] hover:border-[#2C3B35] text-xs font-semibold text-[#92A39B] hover:text-[#F1F5F3] transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const PWAInstallButton: React.FC<{ onTrigger: () => void; compact?: boolean }> = ({
  onTrigger,
  compact = false,
}) => {
  const { isInstalled } = usePWAInstall();
  if (isInstalled) return null;

  return (
    <button
      type="button"
      onClick={onTrigger}
      className={
        compact
          ? 'min-h-[40px] px-3 rounded-xl bg-[#00D084]/12 border border-[#00D084]/30 hover:bg-[#00D084]/20 text-[#00D084] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0'
          : 'w-full min-h-[46px] px-4 rounded-xl bg-[#00D084]/12 border border-[#00D084]/30 hover:bg-[#00D084]/20 text-[#00D084] text-xs font-semibold flex items-center justify-center gap-2 transition-colors'
      }
    >
      <Download className="w-4 h-4 shrink-0" />
      <span>Install App</span>
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:right-auto z-[80] flex items-center gap-2 rounded-xl bg-[#F59E0B] px-3.5 py-2 text-xs font-bold text-[#1A1202] shadow-xl">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Cached wallet data is active.</span>
    </div>
  );
};
