import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  enableAdminHold?: boolean;
  previewUrl?: string;
}

const HOLD_DURATION_MS = 30_000;
const REVEAL_RING_AFTER_MS = 1_500;

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  enableAdminHold = true,
  previewUrl,
}) => {
  const { db, route, navigateTo, showToast } = useApp();
  const [imgError, setImgError] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0); // 0..1
  const [showRing, setShowRing] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const effectiveLogoUrl = previewUrl !== undefined ? previewUrl : db.settings.logoUrl;

  useEffect(() => {
    setImgError(false);
  }, [effectiveLogoUrl]);

  const stopHold = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startTimeRef.current = null;
    triggeredRef.current = false;
    setHoldProgress(0);
    setShowRing(false);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const canTriggerAdmin = enableAdminHold && route !== 'admin';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canTriggerAdmin) return;
    // Only primary mouse button or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    stopHold();
    startTimeRef.current = performance.now();
    triggeredRef.current = false;

    const tick = (now: number) => {
      if (startTimeRef.current === null || triggeredRef.current) return;
      const elapsed = now - startTimeRef.current;

      if (elapsed >= REVEAL_RING_AFTER_MS) {
        setShowRing(true);
      }

      const progress = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(progress);

      if (elapsed >= HOLD_DURATION_MS) {
        triggeredRef.current = true;
        stopHold();
        showToast({
          type: 'info',
          title: 'Admin Panel Unlocked',
          description: 'Redirecting to Admin Control Panel...',
        });
        navigateTo('admin');
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const dims =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
      ? 'w-12 h-12 rounded-2xl'
      : 'w-10 h-10 rounded-xl';
  const svgDims = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  const hasCustomLogo = Boolean(effectiveLogoUrl && effectiveLogoUrl.trim()) && !imgError;

  // Perimeter for subtle SVG progress ring (viewBox 0 0 44 44, r=20)
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - holdProgress);

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onContextMenu={(e) => {
        if (canTriggerAdmin) e.preventDefault();
      }}
      className={`relative ${dims} shrink-0 select-none touch-none ${
        canTriggerAdmin ? 'cursor-pointer' : ''
      }`}
    >
      <div
        className={`w-full h-full ${dims} overflow-hidden flex items-center justify-center shadow-lg shadow-[#00D084]/20 ${
          hasCustomLogo
            ? 'bg-[#111715] border border-[#1F2925]'
            : 'bg-gradient-to-br from-[#04D98B] to-[#059E68]'
        }`}
      >
        {hasCustomLogo ? (
          <img
            src={effectiveLogoUrl}
            alt={`${db.settings.appName} logo`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            draggable={false}
            className="w-full h-full object-cover pointer-events-none select-none"
          />
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className={`${svgDims} text-white pointer-events-none`}
            aria-hidden="true"
          >
            <path
              d="M19 8.5V6.8A1.8 1.8 0 0 0 17.2 5H6.5A2.5 2.5 0 0 0 4 7.5v9A2.5 2.5 0 0 0 6.5 19h10.7a1.8 1.8 0 0 0 1.8-1.8v-1.7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M4 7.5A1.5 1.5 0 0 0 5.5 9H19"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M20 11h-3.6a1.9 1.9 0 0 0 0 3.8H20a.8.8 0 0 0 .8-.8v-2.2a.8.8 0 0 0-.8-.8Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      {/* Subtle progress halo revealed only during a continuous hold (>1.5s) */}
      {showRing && canTriggerAdmin && (
        <svg
          viewBox="0 0 44 44"
          className="pointer-events-none absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="#1F2925"
            strokeWidth="2.5"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="#00D084"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
      )}
    </div>
  );
};
