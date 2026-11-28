import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Gift, Share2, Users, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { copyTextToClipboard, formatCurrency } from '../../utils/format';

interface ReferEarnModalProps {
  onClose: () => void;
}

export const ReferEarnModal: React.FC<ReferEarnModalProps> = ({ onClose }) => {
  const { db, currentUser, showToast } = useApp();
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  if (!currentUser) return null;

  const referralLink = `${window.location.origin}/?ref=${currentUser.referralCode}`;
  const bonusFormatted = formatCurrency(db.settings.referralBonus);

  const handleCopy = async (kind: 'code' | 'link', value: string) => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopied(kind);
      showToast({
        type: 'success',
        title: kind === 'code' ? 'Referral Code Copied' : 'Referral Link Copied',
        description: value,
      });
      window.setTimeout(() => setCopied(null), 1800);
    }
  };

  const handleShare = async () => {
    const shareText = `Join me on ${db.settings.appName} and claim your ${formatCurrency(
      db.settings.signUpBonus
    )} welcome bonus! Use my referral code ${currentUser.referralCode}: ${referralLink}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${db.settings.appName} Rewards`,
          text: shareText,
          url: referralLink,
        });
        return;
      } catch {
        // User cancelled or share unavailable — fallback to copy
      }
    }
    const ok = await copyTextToClipboard(shareText);
    if (ok) {
      showToast({
        type: 'success',
        title: 'Invite Message Copied',
        description: 'Paste it in WhatsApp, Telegram, or SMS to invite friends.',
      });
    }
  };

  const steps = [
    'Copy your unique referral code or personal invite link below.',
    'Share it with friends on WhatsApp, Telegram, or social media.',
    `Your friend creates a ${db.settings.appName} wallet using your code.`,
    `${bonusFormatted} is credited immediately to your wallet balance.`,
    'Invite unlimited friends — there is no cap on referral earnings.',
  ];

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
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#111715]/95 backdrop-blur-md border-b border-[#1F2925]">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#00D084]" />
            <h3 className="text-base font-bold text-[#F1F5F3]">Refer &amp; Earn</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white transition-colors"
            aria-label="Close referral modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Reward Highlight */}
          <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] p-5 text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 flex items-center justify-center text-[#F59E0B]">
              <Gift className="w-6 h-6" />
            </div>
            <p className="text-xs font-medium text-[#8B9D95]">Earn per successful referral</p>
            <p className="font-mono text-3xl font-extrabold text-[#F59E0B] tabular-nums">
              {bonusFormatted}
            </p>
            <p className="text-xs text-[#92A39B] leading-relaxed">
              Every friend who registers with your code unlocks their welcome bonus and credits your wallet instantly.
            </p>
          </div>

          {/* Code & Link Boxes */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#A9B9B2]">Your Referral Code</span>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0C1210] border border-[#1F2925] px-4 py-2.5">
                <span className="font-mono text-sm font-bold text-[#00D084] tracking-widest">
                  {currentUser.referralCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('code', currentUser.referralCode)}
                  className="min-h-[36px] px-3 rounded-lg bg-[#00D084]/15 border border-[#00D084]/30 text-[#00D084] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#00D084]/25 transition-colors shrink-0"
                >
                  {copied === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied === 'code' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#A9B9B2]">Your Referral Link</span>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0C1210] border border-[#1F2925] px-4 py-2.5">
                <span className="font-mono text-xs text-[#C2CEC8] truncate">{referralLink}</span>
                <button
                  type="button"
                  onClick={() => handleCopy('link', referralLink)}
                  className="min-h-[36px] px-3 rounded-lg bg-[#161F1C] border border-[#24322C] text-[#F1F5F3] text-xs font-semibold flex items-center gap-1.5 hover:border-[#00D084]/40 transition-colors shrink-0"
                >
                  {copied === 'link' ? <Check className="w-3.5 h-3.5 text-[#00D084]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied === 'link' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Share Button */}
          <button
            type="button"
            onClick={handleShare}
            className="w-full min-h-[50px] rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.985] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00D084]/20"
          >
            <Share2 className="w-4 h-4" />
            <span>Share with Friends</span>
          </button>

          {/* 5-step How it works */}
          <div className="space-y-3 pt-1">
            <h4 className="text-xs font-bold text-[#F1F5F3]">How it works</h4>
            <ol className="space-y-2.5">
              {steps.map((text, idx) => (
                <li key={idx} className="flex items-start gap-3 text-xs text-[#92A39B]">
                  <span className="w-5 h-5 rounded-md bg-[#161F1C] border border-[#23302B] font-mono text-[11px] font-bold text-[#00D084] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
