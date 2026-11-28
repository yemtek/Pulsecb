import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Disc3, Trophy, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, getTodayKey } from '../../utils/format';

interface SpinWinModalProps {
  onClose: () => void;
}

const SEGMENTS = [
  { label: '₦500', amount: 500, color: '#142620' },
  { label: '₦2,500', amount: 2500, color: '#00D084' },
  { label: 'Try Again', amount: 0, color: '#1B2420' },
  { label: '₦1,000', amount: 1000, color: '#142620' },
  { label: '₦5,000', amount: 5000, color: '#F59E0B' },
  { label: '₦250', amount: 250, color: '#1B2420' },
  { label: '₦1,500', amount: 1500, color: '#142620' },
  { label: '₦750', amount: 750, color: '#1B2420' },
];

export const SpinWinModal: React.FC<SpinWinModalProps> = ({ onClose }) => {
  const { currentUser, recordSpinReward, showToast } = useApp();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastResult, setLastResult] = useState<{ label: string; amount: number } | null>(null);

  if (!currentUser) return null;

  const today = getTodayKey();
  const spinsUsed = currentUser.lastSpinDate === today ? currentUser.dailySpinsUsed : 0;
  const spinsRemaining = Math.max(0, 3 - spinsUsed);

  const handleSpin = () => {
    if (spinning) return;
    if (spinsRemaining <= 0) {
      showToast({
        type: 'warning',
        title: 'Daily Spins Exhausted',
        description: 'You have used all 3 daily spins. Come back tomorrow!',
      });
      return;
    }

    setSpinning(true);
    setLastResult(null);

    const segmentIndex = Math.floor(Math.random() * SEGMENTS.length);
    const segmentAngle = 360 / SEGMENTS.length;
    // Align chosen segment center under the top pointer (0 deg)
    const targetSliceCenter = segmentIndex * segmentAngle + segmentAngle / 2;
    const extraSpins = 360 * 5;
    const nextRotation = rotation + extraSpins + (360 - ((rotation + targetSliceCenter) % 360));

    setRotation(nextRotation);

    window.setTimeout(() => {
      const won = SEGMENTS[segmentIndex];
      recordSpinReward(won.amount);
      setLastResult(won);
      setSpinning(false);

      if (won.amount > 0) {
        showToast({
          type: 'success',
          title: `You Won ${formatCurrency(won.amount)}!`,
          description: 'Cashback prize has been credited to your balance.',
        });
      } else {
        showToast({
          type: 'info',
          title: 'So Close!',
          description: 'No prize this spin — try again!',
        });
      }
    }, 3600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={spinning ? undefined : onClose}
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
            <Disc3 className="w-5 h-5 text-[#F59E0B]" />
            <div>
              <h3 className="text-base font-bold text-[#F1F5F3]">Spin &amp; Win</h3>
              <p className="text-xs text-[#7E9088] font-mono tabular-nums">
                {spinsRemaining} of 3 free spins left today
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={spinning}
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#0D1311] border border-[#1F2925] text-[#8B9D95] hover:text-white disabled:opacity-40 transition-colors"
            aria-label="Close spin game"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center space-y-5">
          {/* Wheel Container */}
          <div className="relative w-64 h-64 flex items-center justify-center">
            {/* Pointer Triangle */}
            <div
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-[#F59E0B] drop-shadow"
              aria-hidden="true"
            />

            <div
              className="w-64 h-64 rounded-full border-4 border-[#273832] shadow-2xl overflow-hidden"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 3.5s cubic-bezier(0.14, 0.85, 0.22, 1)' : 'none',
              }}
            >
              <svg viewBox="0 0 200 200" className="w-full h-full">
                {SEGMENTS.map((seg, i) => {
                  const slice = 360 / SEGMENTS.length;
                  const startAngle = (i * slice - 90) * (Math.PI / 180);
                  const endAngle = ((i + 1) * slice - 90) * (Math.PI / 180);
                  const x1 = 100 + 100 * Math.cos(startAngle);
                  const y1 = 100 + 100 * Math.sin(startAngle);
                  const x2 = 100 + 100 * Math.cos(endAngle);
                  const y2 = 100 + 100 * Math.sin(endAngle);
                  const midAngleDeg = i * slice + slice / 2;
                  const isBright = seg.color === '#00D084' || seg.color === '#F59E0B';

                  return (
                    <g key={i}>
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                        fill={seg.color}
                        stroke="#090D0C"
                        strokeWidth="1.2"
                      />
                      <text
                        x="100"
                        y="32"
                        textAnchor="middle"
                        fill={isBright ? '#06120D' : '#E5EFEA'}
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        transform={`rotate(${midAngleDeg}, 100, 100)`}
                      >
                        {seg.label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="100" cy="100" r="18" fill="#090D0C" stroke="#2D4039" strokeWidth="3" />
                <circle cx="100" cy="100" r="6" fill="#00D084" />
              </svg>
            </div>
          </div>

          {lastResult && (
            <div
              className={`w-full rounded-xl px-4 py-3 text-center border text-xs font-semibold flex items-center justify-center gap-2 ${
                lastResult.amount > 0
                  ? 'bg-[#00D084]/10 border-[#00D084]/35 text-[#00D084]'
                  : 'bg-[#161F1C] border-[#1F2925] text-[#92A39B]'
              }`}
            >
              {lastResult.amount > 0 && <Trophy className="w-4 h-4 text-[#F59E0B]" />}
              <span>
                {lastResult.amount > 0
                  ? `Won ${formatCurrency(lastResult.amount)} — Credited to balance!`
                  : 'No win this time — spin again!'}
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={spinning || spinsRemaining <= 0}
            onClick={handleSpin}
            className="w-full min-h-[50px] rounded-2xl bg-[#F59E0B] hover:bg-[#FBBF24] disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.985] text-[#1A1202] font-bold text-sm transition-all"
          >
            {spinning
              ? 'Spinning Wheel...'
              : spinsRemaining > 0
              ? 'Spin Now'
              : 'Come Back Tomorrow'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
