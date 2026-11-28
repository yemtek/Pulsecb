import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { NIGERIAN_BANKS } from '../../data/seedData';
import { formatCurrency } from '../../utils/format';

interface WithdrawModalProps {
  onClose: () => void;
  onGoToBuyCode: () => void;
}

export const WithdrawModal: React.FC<WithdrawModalProps> = ({ onClose, onGoToBuyCode }) => {
  const { db, currentUser, submitWithdrawal, showToast } = useApp();
  const [bankName, setBankName] = useState(NIGERIAN_BANKS[0]);
  const [accountNumber, setAccountNumber] = useState(currentUser?.accountNumber || '');
  const [accountHolderName, setAccountHolderName] = useState(currentUser?.fullName || '');
  const [amount, setAmount] = useState('');
  const [cashbackCode, setCashbackCode] = useState(currentUser?.cashbackCode || '');
  const [submitted, setSubmitted] = useState(false);

  if (!currentUser) return null;

  const hasApprovedCode = Boolean(currentUser.cashbackCode);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    const res = submitWithdrawal({
      bankName,
      accountNumber,
      accountHolderName,
      amount: numericAmount,
      cashbackCode,
    });
    if (!res.ok) {
      showToast({
        type: 'error',
        title: 'Withdrawal Error',
        description: res.error,
      });
      return;
    }
    setSubmitted(true);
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
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl"
      >
        {/* Sheet Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#111715]/95 backdrop-blur-md border-b border-[#1F2925]">
          <div>
            <h3 className="text-base font-bold text-[#F1F5F3]">Withdraw Funds</h3>
            <p className="text-xs text-[#7E9088]">
              Available: <span className="font-mono text-[#F59E0B] font-semibold tabular-nums">{formatCurrency(currentUser.balance)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white transition-colors"
            aria-label="Close withdraw modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {submitted ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#00D084]/15 border border-[#00D084]/30 flex items-center justify-center text-[#00D084]">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-lg font-bold text-[#F1F5F3]">Withdrawal Submitted</h4>
                <p className="text-xs text-[#92A39B] leading-relaxed max-w-xs mx-auto">
                  Your request for <span className="font-mono text-[#F59E0B] font-semibold">{formatCurrency(Number(amount))}</span> to{' '}
                  <span className="text-[#F1F5F3] font-medium">{bankName}</span> is now in our payout queue.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[48px] rounded-xl bg-[#00D084] text-[#05140E] font-bold text-sm hover:bg-[#00E08F] transition-colors"
              >
                Back to Dashboard
              </button>
            </div>
          ) : (
            <>
              {/* Amber Warning Box if user does NOT have an approved CashBack Code */}
              {!hasApprovedCode && (
                <div className="rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#FDE68A]">
                        Don&apos;t have a CashBack Code?
                      </p>
                      <p className="text-xs text-[#D6C3A0] mt-1 leading-relaxed">
                        An active CashBack Code is required to verify and unlock instant bank withdrawals.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToBuyCode();
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#1A1202] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Buy CashBack Code ({formatCurrency(db.settings.cashbackCodePrice)})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="wd-bank" className="block text-xs font-medium text-[#A9B9B2]">
                    Select Bank
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      id="wd-bank"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                    >
                      {NIGERIAN_BANKS.map((bank) => (
                        <option key={bank} value={bank} className="bg-[#111715]">
                          {bank}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="wd-acct" className="block text-xs font-medium text-[#A9B9B2]">
                      10-Digit Account Number
                    </label>
                    <span className="font-mono text-xs text-[#7E9088] tabular-nums">
                      {accountNumber.length}/10
                    </span>
                  </div>
                  <input
                    id="wd-acct"
                    type="text"
                    inputMode="numeric"
                    required
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="0123456789"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm tracking-wider text-[#F1F5F3] tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wd-holder" className="block text-xs font-medium text-[#A9B9B2]">
                    Account Holder Name
                  </label>
                  <input
                    id="wd-holder"
                    type="text"
                    required
                    value={accountHolderName}
                    onChange={(e) => setAccountHolderName(e.target.value)}
                    placeholder="Account holder full name"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none text-sm text-[#F1F5F3]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="wd-amount" className="block text-xs font-medium text-[#A9B9B2]">
                      Amount (₦)
                    </label>
                    <button
                      type="button"
                      onClick={() => setAmount(String(currentUser.balance))}
                      className="text-xs font-semibold text-[#00D084] hover:underline"
                    >
                      Max ({formatCurrency(currentUser.balance)})
                    </button>
                  </div>
                  <input
                    id="wd-amount"
                    type="number"
                    min={1000}
                    max={currentUser.balance}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 50000"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#F1F5F3] tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wd-code" className="block text-xs font-medium text-[#A9B9B2]">
                    CashBack Code
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#6B7E76] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="wd-code"
                      type="text"
                      required
                      value={cashbackCode}
                      onChange={(e) => setCashbackCode(e.target.value.toUpperCase())}
                      placeholder="CB-XXXX-XXX"
                      className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm uppercase text-[#F1F5F3]"
                    />
                  </div>
                  {hasApprovedCode && (
                    <p className="text-[11px] text-[#00D084]">
                      Verified code pre-filled from your account.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[50px] mt-1 rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.985] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-all"
                >
                  <span>Submit Withdrawal Request</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};
