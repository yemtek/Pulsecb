import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Gift } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrencySpaced } from '../../utils/format';

export const WelcomeBonusScreen: React.FC = () => {
  const { db, currentUser, completeWelcomeBonus } = useApp();
  const targetAmount = db.settings.signUpBonus;
  const [displayAmount, setDisplayAmount] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const duration = 2200;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Smooth ease-out expo curve
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplayAmount(Math.round(targetAmount * eased));

      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        setDisplayAmount(targetAmount);
        setFinished(true);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [targetAmount]);

  if (!currentUser) return null;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10 bg-[#090D0C] text-[#F1F5F3] relative overflow-hidden">
      {/* Subtle radial emerald & gold ambient wash */}
      <div
        className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full blur-3xl opacity-20"
        style={{
          background: finished
            ? 'radial-gradient(circle, #00D084 0%, transparent 70%)'
            : 'radial-gradient(circle, #F59E0B 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 w-full max-w-sm flex flex-col items-center text-center space-y-6">
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className={`w-20 h-20 rounded-3xl flex items-center justify-center border ${
            finished
              ? 'bg-[#00D084]/15 border-[#00D084]/40 text-[#00D084]'
              : 'bg-[#F59E0B]/15 border-[#F59E0B]/40 text-[#F59E0B]'
          }`}
        >
          {finished ? <CheckCircle2 className="w-10 h-10" /> : <Gift className="w-10 h-10" />}
        </motion.div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#F1F5F3]">
            Welcome, {currentUser.fullName}
          </h1>
          <p className="text-sm text-[#92A39B]">
            {finished
              ? '🎉 Congratulations! Your cashback is ready!'
              : 'Your bonus is being credited...'}
          </p>
        </div>

        {/* Counter Card */}
        <div className="w-full rounded-3xl bg-[#111715] border border-[#1F2925] p-6 space-y-3">
          <p className="text-xs font-medium text-[#7E9088]">Welcome Sign-Up Bonus</p>
          <p className="font-mono text-4xl font-extrabold text-[#F59E0B] tabular-nums tracking-tight">
            {formatCurrencySpaced(displayAmount)}
          </p>
          <div className="w-full h-1.5 rounded-full bg-[#1B2420] overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-[#F59E0B] to-[#00D084] rounded-full"
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: finished ? 1 : 0.4, y: finished ? 0 : 6 }}
          transition={{ duration: 0.3 }}
          className="w-full pt-2"
        >
          <button
            type="button"
            disabled={!finished}
            onClick={completeWelcomeBonus}
            className="w-full min-h-[52px] rounded-2xl bg-[#00D084] hover:bg-[#00E08F] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.985] text-[#05140E] font-bold text-[15px] flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#00D084]/20"
          >
            <span>Go to Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>
    </div>
  );
};
