import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ImagePlus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { copyTextToClipboard, formatCountdownMS, formatCurrency } from '../../utils/format';

interface PaymentFlowModalProps {
  flowType: 'cashback_code' | 'deposit';
  onClose: () => void;
}

type Step = 'overview' | 'notice' | 'processing' | 'payment' | 'done';

export const PaymentFlowModal: React.FC<PaymentFlowModalProps> = ({ flowType, onClose }) => {
  const { db, currentUser, submitReceipt, showToast } = useApp();
  const { settings } = db;

  const isCodeFlow = flowType === 'cashback_code';
  const defaultAmount = isCodeFlow ? settings.cashbackCodePrice : settings.depositAmount;
  const [customDepositAmount, setCustomDepositAmount] = useState(String(defaultAmount));
  const amountToPay = isCodeFlow
    ? settings.cashbackCodePrice
    : Math.max(1000, Number(customDepositAmount) || settings.depositAmount);

  const [step, setStep] = useState<Step>('overview');
  const [processingCount, setProcessingCount] = useState(3);
  const [paymentSecondsLeft, setPaymentSecondsLeft] = useState(180); // 3:00 countdown
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string>('');
  const [receiptFileName, setReceiptFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Processing 3 -> 2 -> 1 countdown
  useEffect(() => {
    if (step !== 'processing') return;
    setProcessingCount(3);
    const t1 = window.setTimeout(() => setProcessingCount(2), 950);
    const t2 = window.setTimeout(() => setProcessingCount(1), 1900);
    const t3 = window.setTimeout(() => {
      setPaymentSecondsLeft(180);
      setStep('payment');
    }, 2850);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [step]);

  // Step 4 payment 3:00 countdown timer
  useEffect(() => {
    if (step !== 'payment') return;
    const interval = window.setInterval(() => {
      setPaymentSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [step]);

  if (!currentUser) return null;

  const handleCopy = async (label: string, value: string) => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedField(label);
      showToast({
        type: 'success',
        title: `${label} Copied`,
        description: value,
      });
      window.setTimeout(() => setCopiedField(null), 1800);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast({
        type: 'error',
        title: 'Invalid File Type',
        description: 'Please upload a PNG, JPG, or WEBP screenshot of your payment receipt.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptPreview(reader.result);
        setReceiptFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmPayment = () => {
    if (!receiptPreview) {
      showToast({
        type: 'error',
        title: 'Upload Required',
        description: 'Please upload your payment receipt before confirming',
      });
      return;
    }

    const res = submitReceipt(flowType, amountToPay, receiptPreview);
    if (!res.ok) {
      showToast({
        type: 'error',
        title: 'Upload Required',
        description: res.error || 'Please upload your payment receipt before confirming',
      });
      return;
    }
    setStep('done');
  };

  const proceedFromOverview = () => {
    if (!isCodeFlow && (!Number.isFinite(Number(customDepositAmount)) || Number(customDepositAmount) < 1000)) {
      showToast({
        type: 'error',
        title: 'Invalid Amount',
        description: 'Minimum deposit amount is ₦1,000.',
      });
      return;
    }
    if (settings.noticeModalEnabled) {
      setStep('notice');
    } else {
      setStep('processing');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={step === 'processing' ? undefined : onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#111715] border border-[#1F2925] shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#111715]/95 backdrop-blur-md border-b border-[#1F2925]">
          <div>
            <h3 className="text-base font-bold text-[#F1F5F3]">
              {isCodeFlow ? 'Buy CashBack Code' : 'Add Money to Wallet'}
            </h3>
            <p className="text-xs text-[#7E9088]">
              {step === 'overview' && 'Step 1 of 4 · Order Summary'}
              {step === 'notice' && 'Step 2 of 4 · Important Notice'}
              {step === 'processing' && 'Step 3 of 4 · Generating Details'}
              {step === 'payment' && 'Step 4 of 4 · Transfer & Upload Receipt'}
              {step === 'done' && 'Submission Confirmed'}
            </p>
          </div>
          {step !== 'processing' && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white transition-colors"
              aria-label="Close payment modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5">
          {/* STEP 1: OVERVIEW */}
          {step === 'overview' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#8B9D95]">
                    {isCodeFlow ? 'CashBack Verification Code' : 'Wallet Funding Amount'}
                  </span>
                  <span className="font-mono text-xl font-extrabold text-[#F59E0B] tabular-nums">
                    {formatCurrency(amountToPay)}
                  </span>
                </div>
                <p className="text-xs text-[#92A39B] leading-relaxed">
                  {isCodeFlow
                    ? 'Your unique CashBack Code unlocks unlimited bank withdrawals and priority settlement processing on your account.'
                    : 'Fund your cashback wallet via instant bank transfer. Once your transfer receipt is approved, your balance is credited immediately.'}
                </p>
              </div>

              {!isCodeFlow && (
                <div className="space-y-1.5">
                  <label htmlFor="deposit-amt" className="block text-xs font-medium text-[#A9B9B2]">
                    Deposit Amount (₦)
                  </label>
                  <input
                    id="deposit-amt"
                    type="number"
                    min={1000}
                    value={customDepositAmount}
                    onChange={(e) => setCustomDepositAmount(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#0C1210] border border-[#1F2925] focus:border-[#00D084] focus:outline-none font-mono text-sm text-[#F1F5F3] tabular-nums"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="pay-email" className="block text-xs font-medium text-[#A9B9B2]">
                  Account Email (Pre-filled)
                </label>
                <input
                  id="pay-email"
                  type="email"
                  readOnly
                  value={currentUser.email}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#0C1210]/70 border border-[#1F2925] text-sm text-[#92A39B]"
                />
              </div>

              {/* Benefits checklist */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#C8D4CE]">What&apos;s included</p>
                {(isCodeFlow
                  ? [
                      'Unique personal CashBack Code issued immediately on verification',
                      'Unlocks instant withdrawals to any Nigerian bank account',
                      'One-time verification code linked directly to your account',
                    ]
                  : [
                      'Direct credit to your main spendable & withdrawable balance',
                      'Fast manual receipt verification by our settlement desk',
                      'Full transaction audit trail in your wallet history',
                    ]
                ).map((item) => (
                  <div key={item} className="flex items-start gap-2.5 text-xs text-[#A1B1AA]">
                    <CheckCircle2 className="w-4 h-4 text-[#00D084] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={proceedFromOverview}
                className="w-full min-h-[52px] rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.985] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00D084]/20"
              >
                <span>Pay {formatCurrency(amountToPay)}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 2: ADMIN-CONFIGURABLE NOTICE MODAL */}
          {step === 'notice' && (
            <div className="space-y-5 py-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F59E0B]/15 border border-[#F59E0B]/35 flex items-center justify-center text-[#F59E0B]">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div className="text-center space-y-2">
                <h4 className="text-lg font-bold text-[#F1F5F3]">{settings.noticeModalTitle}</h4>
                <p className="text-xs text-[#B4C2BC] leading-relaxed whitespace-pre-line">
                  {settings.noticeModalMessage}
                </p>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('overview')}
                  className="flex-1 min-h-[48px] rounded-xl bg-[#0C1210] border border-[#1F2925] text-xs font-semibold text-[#92A39B] hover:text-white transition-colors"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep('processing')}
                  className="flex-[2] min-h-[48px] rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#1A1202] font-bold text-sm transition-colors"
                >
                  I Understand
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: 3-SECOND COUNTDOWN SPINNER */}
          {step === 'processing' && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-5">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-[#1F2925]" />
                <div className="absolute inset-0 rounded-full border-4 border-t-[#00D084] border-r-[#00D084]/40 border-b-transparent border-l-transparent animate-spin" />
                <span className="font-mono text-3xl font-extrabold text-[#00D084] tabular-nums">
                  {processingCount}
                </span>
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-[#F1F5F3]">Preparing Payment Details</h4>
                <p className="text-xs text-[#8B9D95]">
                  Securing verified merchant account in {processingCount}...
                </p>
              </div>
            </div>
          )}

          {/* STEP 4: PAYMENT DETAILS & RECEIPT UPLOAD */}
          {step === 'payment' && (
            <div className="space-y-4">
              {/* Countdown Header */}
              <div className="flex items-center justify-between rounded-xl bg-[#0C1210] border border-[#1F2925] px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-[#92A39B]">
                  <Clock className="w-4 h-4 text-[#F59E0B]" />
                  <span>Complete transfer within</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      paymentSecondsLeft < 30 ? 'text-red-400' : 'text-[#F59E0B]'
                    }`}
                  >
                    {formatCountdownMS(paymentSecondsLeft)}
                  </span>
                  {paymentSecondsLeft === 0 && (
                    <button
                      type="button"
                      onClick={() => setPaymentSecondsLeft(180)}
                      className="text-[11px] font-semibold text-[#00D084] hover:underline"
                    >
                      Refresh
                    </button>
                  )}
                </div>
              </div>

              {/* Instructions */}
              <ol className="space-y-1.5 text-xs text-[#92A39B] list-decimal list-inside px-1">
                <li>Copy the account number below and open your banking app.</li>
                <li>Transfer the exact amount shown ({formatCurrency(amountToPay)}).</li>
                <li>Upload your payment receipt screenshot and tap &ldquo;I Have Paid&rdquo;.</li>
              </ol>

              {/* Admin-configured Bank Details Card */}
              <div className="rounded-2xl bg-[#0C1210] border border-[#1F2925] divide-y divide-[#1F2925]">
                <div className="px-4 py-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-[#7E9088]">Bank Name</span>
                  <span className="text-xs font-semibold text-[#F1F5F3] text-right">
                    {settings.bankName}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-[#7E9088]">Account Name</span>
                  <span className="text-xs font-semibold text-[#F1F5F3] text-right">
                    {settings.accountName}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-[#7E9088]">Account Number</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#00D084] tracking-wider tabular-nums">
                      {settings.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('Account Number', settings.accountNumber)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#00D084]/15 border border-[#00D084]/30 text-[#00D084] text-xs font-semibold flex items-center gap-1 hover:bg-[#00D084]/25 transition-colors"
                    >
                      {copiedField === 'Account Number' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="px-4 py-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-[#7E9088]">Amount to Pay</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#F59E0B] tabular-nums">
                      {formatCurrency(amountToPay)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('Amount', String(amountToPay))}
                      className="p-1.5 rounded-lg bg-[#161F1C] text-[#92A39B] hover:text-white transition-colors"
                      aria-label="Copy amount"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Receipt Upload Box */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#C8D4CE]">
                  Upload Payment Receipt <span className="text-red-400">*</span>
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {receiptPreview ? (
                  <div className="rounded-2xl bg-[#0C1210] border border-[#00D084]/40 p-3 space-y-2.5">
                    <div className="relative rounded-xl overflow-hidden bg-black/50 max-h-48 flex items-center justify-center">
                      <img
                        src={receiptPreview}
                        alt="Uploaded payment receipt preview"
                        className="max-h-48 w-auto object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#00D084] truncate font-medium">{receiptFileName || 'Receipt attached'}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setReceiptPreview('');
                          setReceiptFileName('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="text-red-400 hover:text-red-300 flex items-center gap-1 shrink-0 font-medium"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-2xl border-2 border-dashed border-[#273530] hover:border-[#00D084]/60 bg-[#0C1210] p-5 flex flex-col items-center justify-center gap-2 text-center transition-colors"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#161F1C] flex items-center justify-center text-[#00D084]">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#F1F5F3]">
                        Tap to upload transfer receipt
                      </p>
                      <p className="text-[11px] text-[#7E9088] mt-0.5">
                        Supports PNG, JPG, or screenshot image
                      </p>
                    </div>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleConfirmPayment}
                className="w-full min-h-[52px] rounded-2xl bg-[#00D084] hover:bg-[#00E08F] active:scale-[0.985] text-[#05140E] font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00D084]/20"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>I Have Paid</span>
              </button>
            </div>
          )}

          {/* STEP 5: CONFIRMATION */}
          {step === 'done' && (
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#00D084]/15 border border-[#00D084]/35 flex items-center justify-center text-[#00D084]">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-lg font-bold text-[#F1F5F3]">Receipt Submitted!</h4>
                <p className="text-xs text-[#92A39B] leading-relaxed max-w-xs mx-auto">
                  Your {formatCurrency(amountToPay)} payment receipt has been sent to our Admin
                  Verification Queue. Once approved, your{' '}
                  {isCodeFlow ? 'CashBack Code will appear on your dashboard' : 'wallet balance will update automatically'}.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[48px] rounded-xl bg-[#00D084] text-[#05140E] font-bold text-sm hover:bg-[#00E08F] transition-colors"
              >
                Return to Dashboard
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
