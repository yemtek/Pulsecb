import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  Copy,
  ExternalLink,
  Headphones,
  KeyRound,
  MessageSquare,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { copyTextToClipboard, formatCurrency, formatDateTime } from '../../utils/format';
import { PWAInstallButton } from '../PWAInstallPopup';

/* ================= NOTIFICATIONS DRAWER ================= */
export const NotificationsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { currentUser, markAllNotificationsRead } = useApp();
  if (!currentUser) return null;

  const unreadCount = currentUser.notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1F2925]">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-[#00D084]" />
            <h3 className="text-base font-bold text-[#F1F5F3]">Notifications</h3>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="text-xs font-semibold text-[#00D084] hover:underline flex items-center gap-1 px-2 py-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark read</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#1F2925]">
          {currentUser.notifications.length === 0 ? (
            <div className="py-12 px-6 text-center text-xs text-[#7E9088]">
              No notifications yet. Claims, referrals, and approvals will show here.
            </div>
          ) : (
            currentUser.notifications.map((n) => (
              <div
                key={n.id}
                className={`px-5 py-4 space-y-1 transition-colors ${
                  !n.read ? 'bg-[#00D084]/[0.04]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#F1F5F3]">{n.title}</p>
                  <span className="text-[11px] font-mono text-[#6F827A] shrink-0">
                    {formatDateTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-[#92A39B] leading-relaxed">{n.message}</p>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </div>
  );
};

/* ================= ALL TRANSACTIONS MODAL ================= */
export const AllTransactionsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { currentUser } = useApp();
  const [filter, setFilter] = useState<'all' | 'credit' | 'debit'>('all');

  if (!currentUser) return null;

  const filtered = currentUser.transactions.filter((tx) =>
    filter === 'all' ? true : tx.type === filter
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#1F2925] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#F1F5F3]">Transaction History</h3>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white"
              aria-label="Close transactions"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0C1210] border border-[#1F2925]">
            {(['all', 'credit', 'debit'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`min-h-[36px] rounded-lg text-xs font-semibold capitalize transition-colors ${
                  filter === tab
                    ? 'bg-[#1A2622] text-[#00D084]'
                    : 'text-[#7E9088] hover:text-[#F1F5F3]'
                }`}
              >
                {tab === 'all' ? 'All' : tab === 'credit' ? 'Credits' : 'Debits'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#1F2925]">
          {filtered.length === 0 ? (
            <div className="py-12 px-6 text-center text-xs text-[#7E9088]">
              No transactions match this filter.
            </div>
          ) : (
            filtered.map((tx) => {
              const isCredit = tx.type === 'credit';
              return (
                <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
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
                      <p className="text-xs font-semibold text-[#F1F5F3] truncate">{tx.title}</p>
                      <p className="text-[11px] text-[#7E9088] truncate">
                        {tx.subtitle} · {formatDateTime(tx.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono text-xs font-bold tabular-nums ${
                        isCredit ? 'text-[#00D084]' : 'text-[#F1F5F3]'
                      }`}
                    >
                      {isCredit ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </p>
                    <p className="text-[10px] text-[#7E9088] capitalize">{tx.status}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
};

/* ================= SETTINGS / ACCOUNT MODAL ================= */
export const AccountSettingsModal: React.FC<{
  onClose: () => void;
  onOpenInstall?: () => void;
}> = ({ onClose, onOpenInstall }) => {
  const { currentUser, showToast } = useApp();
  const [copiedCode, setCopiedCode] = useState(false);

  if (!currentUser) return null;

  const copyCode = async () => {
    if (!currentUser.cashbackCode) return;
    const ok = await copyTextToClipboard(currentUser.cashbackCode);
    if (ok) {
      setCopiedCode(true);
      showToast({ type: 'success', title: 'CashBack Code Copied', description: currentUser.cashbackCode });
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1F2925]">
          <div className="flex items-center gap-2.5">
            <UserIcon className="w-4 h-4 text-[#00D084]" />
            <h3 className="text-base font-bold text-[#F1F5F3]">Account &amp; Security</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] divide-y divide-[#1F2925] text-xs">
            <div className="px-4 py-3 flex justify-between gap-2">
              <span className="text-[#7E9088]">Account Holder</span>
              <span className="font-semibold text-[#F1F5F3]">{currentUser.fullName}</span>
            </div>
            <div className="px-4 py-3 flex justify-between gap-2">
              <span className="text-[#7E9088]">Email Address</span>
              <span className="text-[#C8D4CE]">{currentUser.email}</span>
            </div>
            <div className="px-4 py-3 flex justify-between gap-2">
              <span className="text-[#7E9088]">10-Digit Account</span>
              <span className="font-mono text-[#F1F5F3] tabular-nums">{currentUser.accountNumber}</span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-[#7E9088]">CashBack Code</span>
              {currentUser.cashbackCode ? (
                <button
                  type="button"
                  onClick={copyCode}
                  className="font-mono font-bold text-[#00D084] flex items-center gap-1.5 hover:underline"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{currentUser.cashbackCode}</span>
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              ) : (
                <span className="text-[#F59E0B] font-medium">Not Activated</span>
              )}
            </div>
          </div>

          {onOpenInstall && (
            <PWAInstallButton
              onTrigger={() => {
                onClose();
                onOpenInstall();
              }}
            />
          )}
        </div>
      </motion.div>
    </div>
  );
};

/* ================= COMMUNITY / SUPPORT LINK MODAL ================= */
export const ExternalChannelModal: React.FC<{
  kind: 'community' | 'support';
  onClose: () => void;
}> = ({ kind, onClose }) => {
  const { db, showToast } = useApp();
  const url = kind === 'community' ? db.settings.communityUrl : db.settings.supportUrl;
  const isCommunity = kind === 'community';

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      showToast({
        type: 'success',
        title: `${isCommunity ? 'Community' : 'Support'} Link Copied`,
        description: url,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1F2925]">
          <div className="flex items-center gap-2.5">
            {isCommunity ? (
              <MessageSquare className="w-5 h-5 text-[#00D084]" />
            ) : (
              <Headphones className="w-5 h-5 text-[#F59E0B]" />
            )}
            <h3 className="text-base font-bold text-[#F1F5F3]">
              {isCommunity ? `${db.settings.appName} Community` : '24/7 Customer Support'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-[#92A39B] leading-relaxed">
            {isCommunity
              ? `Connect with thousands of verified ${db.settings.appName} members for payout updates, cashback drop alerts, and referral tips.`
              : `Need help with a receipt verification, CashBack Code, or bank payout? Reach our dedicated ${db.settings.appName} support team directly.`}
          </p>

          <div className="rounded-xl bg-[#0C1210] border border-[#1F2925] px-4 py-3 flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-[#C2CEC8] truncate">{url}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="text-xs font-semibold text-[#00D084] hover:underline shrink-0 flex items-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </button>
          </div>

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] rounded-xl bg-[#00D084] hover:bg-[#00E08F] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>{isCommunity ? 'Join Official Channel' : 'Message Support Team'}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </motion.div>
    </div>
  );
};

/* ================= LEGAL MODAL (PRIVACY / TERMS) ================= */
export const LegalModal: React.FC<{ kind: 'privacy' | 'terms'; onClose: () => void }> = ({
  kind,
  onClose,
}) => {
  const { db } = useApp();
  const isPrivacy = kind === 'privacy';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[82vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1F2925]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#00D084]" />
            <h3 className="text-base font-bold text-[#F1F5F3]">
              {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white"
            aria-label="Close legal modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3 text-xs text-[#92A39B] leading-relaxed">
          {isPrivacy ? (
            <>
              <p>
                {db.settings.appName} respects your privacy. Account details, 10-digit settlement numbers, and uploaded payment receipts are used strictly to credit rewards and process bank payouts.
              </p>
              <p>
                Uploaded receipt screenshots are inspected only by authorized verification personnel and are never shared with third-party advertisers.
              </p>
              <p>
                You may request account review or deletion at any time by contacting our official support channel.
              </p>
            </>
          ) : (
            <>
              <p>
                By creating a {db.settings.appName} cashback wallet, you agree to provide accurate banking information and authentic payment transfer receipts.
              </p>
              <p>
                Daily rewards may be claimed once every 24 hours per active account. Referral bonuses apply automatically when new users register with your referral code.
              </p>
              <p>
                Withdrawals require an approved, active CashBack Code assigned to your account. Duplicate or fraudulent receipt uploads may result in account suspension.
              </p>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};
