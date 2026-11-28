export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₦${Math.round(safe).toLocaleString('en-NG')}`;
}

export function formatCurrencySpaced(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₦ ${Math.round(safe).toLocaleString('en-NG')}`;
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1_000_000) {
    const val = amount / 1_000_000;
    return `₦${Number.isInteger(val) ? val : val.toFixed(1)}M`;
  }
  if (amount >= 10_000) {
    const val = amount / 1_000;
    return `₦${Number.isInteger(val) ? val : val.toFixed(1)}K`;
  }
  return formatCurrency(amount);
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en-NG', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCountdownHMS(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

export function formatCountdownMS(secondsRemaining: number): string {
  const clamped = Math.max(0, Math.floor(secondsRemaining));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export function generateReferralCode(fullName: string): string {
  const clean = fullName.replace(/[^a-zA-Z]/g, '').toUpperCase();
  const base = (clean.slice(0, 4) || 'USER').padEnd(4, 'X');
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${base}${num}`;
}

export function generateCashbackCode(nameHint?: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let mid = '';
  for (let i = 0; i < 4; i++) {
    mid += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const cleanHint = (nameHint || 'VIP').replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3).padEnd(3, 'X');
  return `CB-${mid}-${cleanHint}`;
}

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
