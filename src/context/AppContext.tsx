import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialDatabase, DEFAULT_SETTINGS } from '../data/seedData';
import {
  AppDatabase,
  AppSettings,
  ReceiptSubmission,
  ToastMessage,
  User,
  WithdrawalRequest,
} from '../types/app';
import {
  formatCurrency,
  generateCashbackCode,
  generateId,
  generateReferralCode,
  getTodayKey,
} from '../utils/format';

const DB_STORAGE_KEY = 'nairapulse_db_v1';
const SESSION_USER_KEY = 'nairapulse_current_user_id_v1';
const ADMIN_AUTH_KEY = 'nairapulse_admin_auth_v1';

export type AppRoute = 'user' | 'admin';

interface RegisterPayload {
  fullName: string;
  accountNumber: string;
  referralCode?: string;
  email: string;
  password: string;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AppContextValue {
  db: AppDatabase;
  route: AppRoute;
  navigateTo: (route: AppRoute) => void;
  currentUser: User | null;
  showWelcomeBonus: boolean;
  completeWelcomeBonus: () => void;
  isAdminAuthenticated: boolean;
  toasts: ToastMessage[];
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  registerUser: (payload: RegisterPayload) => ActionResult;
  loginUser: (email: string, password: string) => ActionResult;
  logoutUser: () => void;
  claimDailyBonus: () => ActionResult;
  submitReceipt: (type: 'cashback_code' | 'deposit', amount: number, receiptImage: string) => ActionResult;
  submitWithdrawal: (payload: {
    bankName: string;
    accountNumber: string;
    accountHolderName: string;
    amount: number;
    cashbackCode: string;
  }) => ActionResult;
  recordSpinReward: (prizeAmount: number) => ActionResult;
  markAllNotificationsRead: () => void;
  // Admin methods
  adminLogin: (email: string, password: string) => ActionResult;
  adminLogout: () => void;
  updateSettings: (next: Partial<AppSettings>) => void;
  approveReceipt: (receiptId: string) => void;
  rejectReceipt: (receiptId: string) => void;
  adjustUserBalance: (userId: string, delta: number, reason: string) => void;
  assignCashbackCode: (userId: string, customCode?: string) => string | null;
  revokeCashbackCode: (userId: string) => void;
  toggleUserStatus: (userId: string) => void;
  approveWithdrawal: (withdrawalId: string) => void;
  declineWithdrawal: (withdrawalId: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDatabase();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppDatabase>;
    if (!parsed || !Array.isArray(parsed.users) || !parsed.settings) {
      const initial = createInitialDatabase();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return {
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
      users: parsed.users,
      receipts: Array.isArray(parsed.receipts) ? parsed.receipts : [],
      withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
    };
  } catch {
    return createInitialDatabase();
  }
}

function detectInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'user';
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  if (hash.startsWith('#/admin') || path.startsWith('/admin')) {
    return 'admin';
  }
  return 'user';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [route, setRoute] = useState<AppRoute>(() => detectInitialRoute());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_USER_KEY);
    } catch {
      return null;
    }
  });
  const [showWelcomeBonus, setShowWelcomeBonus] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ADMIN_AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist DB to localStorage
  const commitDb = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors gracefully
      }
      return next;
    });
  }, []);

  // Cross-tab sync
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DB_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as AppDatabase;
          if (parsed && parsed.settings && Array.isArray(parsed.users)) {
            setDb(parsed);
          }
        } catch {
          // ignore
        }
      }
      if (e.key === SESSION_USER_KEY) {
        setCurrentUserId(e.newValue);
      }
      if (e.key === ADMIN_AUTH_KEY) {
        setIsAdminAuthenticated(e.newValue === 'true');
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Hash & popstate route sync
  useEffect(() => {
    const syncRoute = () => setRoute(detectInitialRoute());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Keep document title, favicon, iOS meta tags, and dynamic PWA Web App Manifest synchronized
  useEffect(() => {
    const appName = db.settings.appName || 'NairaPulse';
    const appSubtitle = db.settings.appSubtitle || 'Rewards & Cashback';
    const pwaFullName = db.settings.pwaAppName?.trim() || `${appName} — ${appSubtitle}`;
    const pwaShortName = (db.settings.pwaShortName?.trim() || appName).slice(0, 12);

    document.title =
      route === 'admin'
        ? `${appName} — Admin Control Panel`
        : `${appName} — ${appSubtitle}`;

    // Sync iOS & general web app title meta tags
    const setMetaContent = (name: string, content: string) => {
      let meta = document.querySelector<HTMLMetaElement>(`meta[name='${name}']`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = name;
        document.head.appendChild(meta);
      }
      meta.content = content;
    };
    setMetaContent('apple-mobile-web-app-title', pwaShortName);
    setMetaContent('application-name', pwaShortName);

    // Sync favicon & apple-touch-icon (or restore defaults when cleared)
    let iconLink = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    iconLink.href = db.settings.logoUrl || '/icon.svg';

    let appleLink = document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
    if (!appleLink) {
      appleLink = document.createElement('link');
      appleLink.rel = 'apple-touch-icon';
      document.head.appendChild(appleLink);
    }
    appleLink.href = db.settings.logoUrl || '/apple-touch-icon.png';

    // Dynamically update <link rel="manifest"> when PWA name or logo is customized from defaults
    const isCustomized =
      pwaFullName !== DEFAULT_SETTINGS.pwaAppName ||
      pwaShortName !== DEFAULT_SETTINGS.pwaShortName ||
      Boolean(db.settings.logoUrl);

    if (!isCustomized) {
      const existingManifest = document.querySelector<HTMLLinkElement>("link[rel='manifest']");
      if (existingManifest && existingManifest.href.startsWith('blob:')) {
        existingManifest.crossOrigin = 'use-credentials';
        existingManifest.href = '/manifest.webmanifest';
      }
      return;
    }

    const origin = window.location.origin;
    const customIcons = db.settings.logoUrl
      ? [
          {
            src: db.settings.logoUrl.startsWith('http') || db.settings.logoUrl.startsWith('data:')
              ? db.settings.logoUrl
              : `${origin}${db.settings.logoUrl.startsWith('/') ? '' : '/'}${db.settings.logoUrl}`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${origin}/pwa-192x192.png`,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${origin}/pwa-maskable-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ]
      : [
          {
            src: `${origin}/pwa-192x192.png`,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${origin}/pwa-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${origin}/pwa-maskable-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ];

    const dynamicManifest = {
      id: `${origin}/`,
      name: pwaFullName,
      short_name: pwaShortName,
      description: db.settings.heroSubtext || 'Rewards & Cashback Wallet',
      start_url: `${origin}/`,
      scope: `${origin}/`,
      display: 'standalone',
      orientation: 'portrait-primary',
      theme_color: '#090D0C',
      background_color: '#090D0C',
      icons: customIcons,
    };

    const blob = new Blob([JSON.stringify(dynamicManifest)], {
      type: 'application/manifest+json',
    });
    const manifestBlobUrl = URL.createObjectURL(blob);

    let manifestLink = document.querySelector<HTMLLinkElement>("link[rel='manifest']");
    if (!manifestLink) {
      manifestLink = document.createElement('link');
      manifestLink.rel = 'manifest';
      document.head.appendChild(manifestLink);
    }
    manifestLink.href = manifestBlobUrl;

    return () => {
      URL.revokeObjectURL(manifestBlobUrl);
    };
  }, [
    db.settings.appName,
    db.settings.appSubtitle,
    db.settings.pwaAppName,
    db.settings.pwaShortName,
    db.settings.heroSubtext,
    db.settings.logoUrl,
    route,
  ]);

  const navigateTo = useCallback((next: AppRoute) => {
    setRoute(next);
    if (next === 'admin') {
      window.location.hash = '#/admin';
    } else {
      window.location.hash = '#/';
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    return db.users.find((u) => u.id === currentUserId) || null;
  }, [db.users, currentUserId]);

  const registerUser = useCallback(
    (payload: RegisterPayload): ActionResult => {
      const cleanEmail = payload.email.trim().toLowerCase();
      const cleanName = payload.fullName.trim();
      const cleanAcct = payload.accountNumber.replace(/\D/g, '');
      const cleanRef = (payload.referralCode || '').trim().toUpperCase();

      if (cleanName.length < 2) return { ok: false, error: 'Please enter your full name.' };
      if (cleanAcct.length !== 10) {
        return { ok: false, error: 'Account number must be exactly 10 digits.' };
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (payload.password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' };
      }

      const exists = db.users.some((u) => u.email.toLowerCase() === cleanEmail);
      if (exists) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const now = Date.now();
      const newUserId = generateId('usr');
      const bonus = db.settings.signUpBonus;
      const refBonus = db.settings.referralBonus;

      const newUser: User = {
        id: newUserId,
        fullName: cleanName,
        email: cleanEmail,
        password: payload.password,
        accountNumber: cleanAcct,
        referralCode: generateReferralCode(cleanName),
        referredBy: cleanRef || undefined,
        balance: bonus,
        cashbackCode: null,
        status: 'active',
        lastDailyClaimAt: null,
        dailySpinsUsed: 0,
        lastSpinDate: null,
        createdAt: now,
        transactions: [
          {
            id: generateId('tx'),
            type: 'credit',
            category: 'welcome_bonus',
            title: 'Welcome Bonus',
            subtitle: 'New account cashback credit',
            amount: bonus,
            status: 'completed',
            createdAt: now,
          },
        ],
        notifications: [
          {
            id: generateId('ntf'),
            title: 'Welcome Bonus Credited',
            message: `${formatCurrency(bonus)} has been credited to your ${db.settings.appName} wallet.`,
            read: false,
            createdAt: now,
            type: 'success',
          },
        ],
      };

      commitDb((prev) => {
        const updatedUsers = prev.users.map((u) => {
          if (cleanRef && u.referralCode.toUpperCase() === cleanRef) {
            return {
              ...u,
              balance: u.balance + refBonus,
              transactions: [
                {
                  id: generateId('tx'),
                  type: 'credit' as const,
                  category: 'referral' as const,
                  title: 'Referral Reward',
                  subtitle: `Invited ${cleanName}`,
                  amount: refBonus,
                  status: 'completed' as const,
                  createdAt: now,
                },
                ...u.transactions,
              ],
              notifications: [
                {
                  id: generateId('ntf'),
                  title: 'Referral Bonus Earned',
                  message: `You earned ${formatCurrency(refBonus)} because ${cleanName} joined with your code!`,
                  read: false,
                  createdAt: now,
                  type: 'success' as const,
                },
                ...u.notifications,
              ],
            };
          }
          return u;
        });

        return {
          ...prev,
          users: [newUser, ...updatedUsers],
        };
      });

      setCurrentUserId(newUserId);
      try {
        localStorage.setItem(SESSION_USER_KEY, newUserId);
      } catch {
        // ignore
      }
      setShowWelcomeBonus(true);
      return { ok: true };
    },
    [db.users, db.settings.signUpBonus, db.settings.referralBonus, db.settings.appName, commitDb]
  );

  const loginUser = useCallback(
    (email: string, password: string): ActionResult => {
      const cleanEmail = email.trim().toLowerCase();
      const found = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
      if (!found || found.password !== password) {
        return { ok: false, error: 'Invalid email or password.' };
      }
      if (found.status === 'suspended') {
        return {
          ok: false,
          error: 'This account has been suspended. Please contact support.',
        };
      }
      setCurrentUserId(found.id);
      try {
        localStorage.setItem(SESSION_USER_KEY, found.id);
      } catch {
        // ignore
      }
      setShowWelcomeBonus(false);
      showToast({
        type: 'success',
        title: `Welcome back, ${found.fullName.split(' ')[0]}`,
        description: 'Your wallet balance is synced and ready.',
      });
      return { ok: true };
    },
    [db.users, showToast]
  );

  const logoutUser = useCallback(() => {
    setCurrentUserId(null);
    setShowWelcomeBonus(false);
    try {
      localStorage.removeItem(SESSION_USER_KEY);
    } catch {
      // ignore
    }
    showToast({ type: 'info', title: 'Signed out', description: 'You have been securely logged out.' });
  }, [showToast]);

  const completeWelcomeBonus = useCallback(() => {
    setShowWelcomeBonus(false);
  }, []);

  const claimDailyBonus = useCallback((): ActionResult => {
    if (!currentUser) return { ok: false, error: 'Not signed in.' };
    if (currentUser.status === 'suspended') {
      return { ok: false, error: 'Account suspended.' };
    }
    const now = Date.now();
    const cooldownMs = 24 * 3600 * 1000;
    if (currentUser.lastDailyClaimAt && now - currentUser.lastDailyClaimAt < cooldownMs) {
      return { ok: false, error: 'Daily bonus already claimed. Wait for the countdown.' };
    }

    const claimAmt = db.settings.dailyClaimAmount;
    commitDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              balance: u.balance + claimAmt,
              lastDailyClaimAt: now,
              transactions: [
                {
                  id: generateId('tx'),
                  type: 'credit',
                  category: 'daily_claim',
                  title: 'Daily Claim',
                  subtitle: '24-hour cashback reward',
                  amount: claimAmt,
                  status: 'completed',
                  createdAt: now,
                },
                ...u.transactions,
              ],
              notifications: [
                {
                  id: generateId('ntf'),
                  title: 'Daily Reward Claimed',
                  message: `${formatCurrency(claimAmt)} has been added to your total balance.`,
                  read: false,
                  createdAt: now,
                  type: 'success',
                },
                ...u.notifications,
              ],
            }
          : u
      ),
    }));

    showToast({
      type: 'success',
      title: `+${formatCurrency(claimAmt)} Claimed!`,
      description: 'Your daily cashback bonus has been credited immediately.',
    });
    return { ok: true };
  }, [currentUser, db.settings.dailyClaimAmount, commitDb, showToast]);

  const submitReceipt = useCallback(
    (type: 'cashback_code' | 'deposit', amount: number, receiptImage: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      if (!receiptImage) {
        return {
          ok: false,
          error: 'Upload Required: Please upload your payment receipt before confirming',
        };
      }
      const now = Date.now();
      const submission: ReceiptSubmission = {
        id: generateId('rcp'),
        userId: currentUser.id,
        userName: currentUser.fullName,
        userEmail: currentUser.email,
        type,
        amount,
        receiptImage,
        status: 'pending',
        createdAt: now,
      };

      commitDb((prev) => ({
        ...prev,
        receipts: [submission, ...prev.receipts],
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                notifications: [
                  {
                    id: generateId('ntf'),
                    title: type === 'cashback_code' ? 'CashBack Code Payment Submitted' : 'Deposit Receipt Submitted',
                    message: `We received your ${formatCurrency(amount)} receipt. Verification usually completes shortly.`,
                    read: false,
                    createdAt: now,
                    type: 'info',
                  },
                  ...u.notifications,
                ],
              }
            : u
        ),
      }));

      showToast({
        type: 'success',
        title: 'Receipt Sent for Verification',
        description: 'Our verification team will review your receipt shortly.',
      });
      return { ok: true };
    },
    [currentUser, commitDb, showToast]
  );

  const submitWithdrawal = useCallback(
    (payload: {
      bankName: string;
      accountNumber: string;
      accountHolderName: string;
      amount: number;
      cashbackCode: string;
    }): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      if (currentUser.status === 'suspended') {
        return { ok: false, error: 'Account suspended. Contact support.' };
      }
      const cleanAcct = payload.accountNumber.replace(/\D/g, '');
      if (!payload.bankName) return { ok: false, error: 'Please select a bank.' };
      if (cleanAcct.length !== 10) return { ok: false, error: 'Account number must be 10 digits.' };
      if (payload.accountHolderName.trim().length < 2) {
        return { ok: false, error: 'Enter the account holder name.' };
      }
      if (!Number.isFinite(payload.amount) || payload.amount < 1000) {
        return { ok: false, error: 'Minimum withdrawal amount is ₦1,000.' };
      }
      if (payload.amount > currentUser.balance) {
        return { ok: false, error: 'Insufficient wallet balance.' };
      }
      const enteredCode = payload.cashbackCode.trim().toUpperCase();
      if (!currentUser.cashbackCode) {
        return {
          ok: false,
          error: 'An active CashBack Code is required to withdraw. Purchase one first.',
        };
      }
      if (enteredCode !== currentUser.cashbackCode.toUpperCase()) {
        return {
          ok: false,
          error: 'Invalid CashBack Code. Please enter the code assigned to your account.',
        };
      }

      const now = Date.now();
      const request: WithdrawalRequest = {
        id: generateId('wd'),
        userId: currentUser.id,
        userName: currentUser.fullName,
        userEmail: currentUser.email,
        bankName: payload.bankName,
        accountNumber: cleanAcct,
        accountHolderName: payload.accountHolderName.trim(),
        amount: payload.amount,
        cashbackCodeUsed: enteredCode,
        status: 'pending',
        createdAt: now,
      };

      commitDb((prev) => ({
        ...prev,
        withdrawals: [request, ...prev.withdrawals],
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                balance: u.balance - payload.amount,
                transactions: [
                  {
                    id: generateId('tx'),
                    type: 'debit',
                    category: 'withdrawal',
                    title: 'Bank Withdrawal',
                    subtitle: `${payload.bankName} ••••${cleanAcct.slice(-4)} (Pending)`,
                    amount: payload.amount,
                    status: 'pending',
                    createdAt: now,
                  },
                  ...u.transactions,
                ],
                notifications: [
                  {
                    id: generateId('ntf'),
                    title: 'Withdrawal Requested',
                    message: `${formatCurrency(payload.amount)} withdrawal to ${payload.bankName} is pending approval.`,
                    read: false,
                    createdAt: now,
                    type: 'info',
                  },
                  ...u.notifications,
                ],
              }
            : u
        ),
      }));

      showToast({
        type: 'success',
        title: 'Withdrawal Request Submitted',
        description: `${formatCurrency(payload.amount)} queued for payout to ${payload.bankName}.`,
      });
      return { ok: true };
    },
    [currentUser, commitDb, showToast]
  );

  const recordSpinReward = useCallback(
    (prizeAmount: number): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const today = getTodayKey();
      const usedToday = currentUser.lastSpinDate === today ? currentUser.dailySpinsUsed : 0;
      if (usedToday >= 3) {
        return { ok: false, error: 'You have used all 3 daily spins. Come back tomorrow!' };
      }
      const now = Date.now();
      commitDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.id !== currentUser.id) return u;
          const nextTransactions =
            prizeAmount > 0
              ? [
                  {
                    id: generateId('tx'),
                    type: 'credit' as const,
                    category: 'spin_win' as const,
                    title: 'Spin & Win Reward',
                    subtitle: 'Lucky wheel bonus payout',
                    amount: prizeAmount,
                    status: 'completed' as const,
                    createdAt: now,
                  },
                  ...u.transactions,
                ]
              : u.transactions;
          return {
            ...u,
            balance: u.balance + prizeAmount,
            dailySpinsUsed: usedToday + 1,
            lastSpinDate: today,
            transactions: nextTransactions,
          };
        }),
      }));
      return { ok: true };
    },
    [currentUser, commitDb]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    commitDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              notifications: u.notifications.map((n) => ({ ...n, read: true })),
            }
          : u
      ),
    }));
  }, [currentUser, commitDb]);

  // Admin methods
  const adminLogin = useCallback(
    (email: string, password: string): ActionResult => {
      if (email.trim().toLowerCase() === 'admin@app.com' && password === 'admin123') {
        setIsAdminAuthenticated(true);
        try {
          localStorage.setItem(ADMIN_AUTH_KEY, 'true');
        } catch {
          // ignore
        }
        showToast({ type: 'success', title: 'Admin Session Active', description: 'Welcome to the Admin Control Panel.' });
        return { ok: true };
      }
      return { ok: false, error: 'Invalid admin credentials. Use admin@app.com / admin123.' };
    },
    [showToast]
  );

  const adminLogout = useCallback(() => {
    setIsAdminAuthenticated(false);
    try {
      localStorage.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // ignore
    }
    showToast({ type: 'info', title: 'Admin Signed Out' });
  }, [showToast]);

  const updateSettings = useCallback(
    (next: Partial<AppSettings>) => {
      commitDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...next },
      }));
      showToast({
        type: 'success',
        title: 'Settings Saved Live',
        description: 'Changes are now active across the user application.',
      });
    },
    [commitDb, showToast]
  );

  const approveReceipt = useCallback(
    (receiptId: string) => {
      const target = db.receipts.find((r) => r.id === receiptId);
      if (!target || target.status !== 'pending') return;

      const now = Date.now();
      const generatedCode =
        target.type === 'cashback_code' ? generateCashbackCode(target.userName) : undefined;

      commitDb((prev) => ({
        ...prev,
        receipts: prev.receipts.map((r) =>
          r.id === receiptId
            ? { ...r, status: 'approved', generatedCode, reviewedAt: now }
            : r
        ),
        users: prev.users.map((u) => {
          if (u.id !== target.userId) return u;
          if (target.type === 'cashback_code' && generatedCode) {
            return {
              ...u,
              cashbackCode: generatedCode,
              notifications: [
                {
                  id: generateId('ntf'),
                  title: 'CashBack Code Approved!',
                  message: `Your payment was verified. Your unique CashBack Code is ${generatedCode}.`,
                  read: false,
                  createdAt: now,
                  type: 'success',
                },
                ...u.notifications,
              ],
            };
          }
          // Deposit approval
          return {
            ...u,
            balance: u.balance + target.amount,
            transactions: [
              {
                id: generateId('tx'),
                type: 'credit',
                category: 'deposit',
                title: 'Wallet Deposit',
                subtitle: 'Verified bank transfer deposit',
                amount: target.amount,
                status: 'completed',
                createdAt: now,
              },
              ...u.transactions,
            ],
            notifications: [
              {
                id: generateId('ntf'),
                title: 'Deposit Approved',
                message: `${formatCurrency(target.amount)} has been credited to your wallet balance.`,
                read: false,
                createdAt: now,
                type: 'success',
              },
              ...u.notifications,
            ],
          };
        }),
      }));

      showToast({
        type: 'success',
        title: target.type === 'cashback_code' ? 'CashBack Code Issued' : 'Deposit Approved',
        description:
          target.type === 'cashback_code'
            ? `Assigned ${generatedCode} to ${target.userName}.`
            : `Credited ${formatCurrency(target.amount)} to ${target.userName}.`,
      });
    },
    [db.receipts, commitDb, showToast]
  );

  const rejectReceipt = useCallback(
    (receiptId: string) => {
      const target = db.receipts.find((r) => r.id === receiptId);
      if (!target || target.status !== 'pending') return;
      const now = Date.now();

      commitDb((prev) => ({
        ...prev,
        receipts: prev.receipts.map((r) =>
          r.id === receiptId ? { ...r, status: 'rejected', reviewedAt: now } : r
        ),
        users: prev.users.map((u) =>
          u.id === target.userId
            ? {
                ...u,
                notifications: [
                  {
                    id: generateId('ntf'),
                    title: 'Payment Receipt Rejected',
                    message: `Your ${formatCurrency(target.amount)} receipt could not be verified. Please contact support or resubmit.`,
                    read: false,
                    createdAt: now,
                    type: 'warning',
                  },
                  ...u.notifications,
                ],
              }
            : u
        ),
      }));

      showToast({
        type: 'warning',
        title: 'Receipt Rejected',
        description: `Marked ${target.userName}'s submission as rejected.`,
      });
    },
    [db.receipts, commitDb, showToast]
  );

  const adjustUserBalance = useCallback(
    (userId: string, delta: number, reason: string) => {
      if (!Number.isFinite(delta) || delta === 0) return;
      const now = Date.now();
      const isCredit = delta > 0;
      const absAmount = Math.abs(delta);

      commitDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.id !== userId) return u;
          const nextBalance = Math.max(0, u.balance + delta);
          return {
            ...u,
            balance: nextBalance,
            transactions: [
              {
                id: generateId('tx'),
                type: isCredit ? 'credit' : 'debit',
                category: 'admin_adjustment',
                title: isCredit ? 'Wallet Credit' : 'Wallet Debit',
                subtitle: reason.trim() || 'Admin balance adjustment',
                amount: absAmount,
                status: 'completed',
                createdAt: now,
              },
              ...u.transactions,
            ],
            notifications: [
              {
                id: generateId('ntf'),
                title: isCredit ? 'Balance Credited' : 'Balance Debited',
                message: `${isCredit ? '+' : '-'}${formatCurrency(absAmount)} (${reason.trim() || 'Account adjustment'}).`,
                read: false,
                createdAt: now,
                type: isCredit ? 'success' : 'warning',
              },
              ...u.notifications,
            ],
          };
        }),
      }));

      showToast({
        type: 'success',
        title: isCredit ? 'Balance Credited' : 'Balance Debited',
        description: `Updated balance by ${isCredit ? '+' : '-'}${formatCurrency(absAmount)}.`,
      });
    },
    [commitDb, showToast]
  );

  const assignCashbackCode = useCallback(
    (userId: string, customCode?: string): string | null => {
      const target = db.users.find((u) => u.id === userId);
      if (!target) return null;
      const code = (customCode && customCode.trim().toUpperCase()) || generateCashbackCode(target.fullName);
      const now = Date.now();

      commitDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? {
                ...u,
                cashbackCode: code,
                notifications: [
                  {
                    id: generateId('ntf'),
                    title: 'CashBack Code Assigned',
                    message: `Your CashBack Code ${code} is now active for withdrawals.`,
                    read: false,
                    createdAt: now,
                    type: 'success',
                  },
                  ...u.notifications,
                ],
              }
            : u
        ),
      }));

      showToast({
        type: 'success',
        title: 'CashBack Code Assigned',
        description: `Code ${code} assigned to ${target.fullName}.`,
      });
      return code;
    },
    [db.users, commitDb, showToast]
  );

  const revokeCashbackCode = useCallback(
    (userId: string) => {
      const target = db.users.find((u) => u.id === userId);
      if (!target) return;
      const now = Date.now();

      commitDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? {
                ...u,
                cashbackCode: null,
                notifications: [
                  {
                    id: generateId('ntf'),
                    title: 'CashBack Code Revoked',
                    message: 'Your active CashBack Code was revoked by an administrator.',
                    read: false,
                    createdAt: now,
                    type: 'warning',
                  },
                  ...u.notifications,
                ],
              }
            : u
        ),
      }));

      showToast({
        type: 'warning',
        title: 'CashBack Code Revoked',
        description: `Removed code from ${target.fullName}.`,
      });
    },
    [db.users, commitDb, showToast]
  );

  const toggleUserStatus = useCallback(
    (userId: string) => {
      const target = db.users.find((u) => u.id === userId);
      if (!target) return;
      const nextStatus = target.status === 'active' ? 'suspended' : 'active';

      commitDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)),
      }));

      showToast({
        type: nextStatus === 'active' ? 'success' : 'warning',
        title: nextStatus === 'active' ? 'Account Activated' : 'Account Suspended',
        description: `${target.fullName} is now ${nextStatus}.`,
      });
    },
    [db.users, commitDb, showToast]
  );

  const approveWithdrawal = useCallback(
    (withdrawalId: string) => {
      const target = db.withdrawals.find((w) => w.id === withdrawalId);
      if (!target || target.status !== 'pending') return;
      const now = Date.now();

      commitDb((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === withdrawalId ? { ...w, status: 'approved', reviewedAt: now } : w
        ),
        users: prev.users.map((u) => {
          if (u.id !== target.userId) return u;
          let updatedTx = false;
          const nextTransactions = u.transactions.map((tx) => {
            if (
              !updatedTx &&
              tx.category === 'withdrawal' &&
              tx.status === 'pending' &&
              tx.amount === target.amount
            ) {
              updatedTx = true;
              return {
                ...tx,
                status: 'completed' as const,
                subtitle: `${target.bankName} ••••${target.accountNumber.slice(-4)} (Paid)`,
              };
            }
            return tx;
          });
          return {
            ...u,
            transactions: nextTransactions,
            notifications: [
              {
                id: generateId('ntf'),
                title: 'Withdrawal Paid!',
                message: `${formatCurrency(target.amount)} has been dispatched to your ${target.bankName} account.`,
                read: false,
                createdAt: now,
                type: 'success',
              },
              ...u.notifications,
            ],
          };
        }),
      }));

      showToast({
        type: 'success',
        title: 'Withdrawal Marked Paid',
        description: `${formatCurrency(target.amount)} paid to ${target.userName}.`,
      });
    },
    [db.withdrawals, commitDb, showToast]
  );

  const declineWithdrawal = useCallback(
    (withdrawalId: string) => {
      const target = db.withdrawals.find((w) => w.id === withdrawalId);
      if (!target || target.status !== 'pending') return;
      const now = Date.now();

      commitDb((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === withdrawalId ? { ...w, status: 'declined', reviewedAt: now } : w
        ),
        users: prev.users.map((u) => {
          if (u.id !== target.userId) return u;
          let updatedTx = false;
          const nextTransactions = u.transactions.map((tx) => {
            if (
              !updatedTx &&
              tx.category === 'withdrawal' &&
              tx.status === 'pending' &&
              tx.amount === target.amount
            ) {
              updatedTx = true;
              return {
                ...tx,
                status: 'declined' as const,
                subtitle: `${target.bankName} ••••${target.accountNumber.slice(-4)} (Refunded)`,
              };
            }
            return tx;
          });
          return {
            ...u,
            balance: u.balance + target.amount,
            transactions: nextTransactions,
            notifications: [
              {
                id: generateId('ntf'),
                title: 'Withdrawal Declined & Refunded',
                message: `Your ${formatCurrency(target.amount)} withdrawal was declined and refunded to your wallet.`,
                read: false,
                createdAt: now,
                type: 'warning',
              },
              ...u.notifications,
            ],
          };
        }),
      }));

      showToast({
        type: 'warning',
        title: 'Withdrawal Declined',
        description: `Refunded ${formatCurrency(target.amount)} back to ${target.userName}.`,
      });
    },
    [db.withdrawals, commitDb, showToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDatabase();
    setDb(fresh);
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(fresh));
      localStorage.removeItem(SESSION_USER_KEY);
    } catch {
      // ignore
    }
    setCurrentUserId(null);
    showToast({ type: 'info', title: 'Demo Data Reset', description: 'Restored sample users, receipts, and defaults.' });
  }, [showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      db,
      route,
      navigateTo,
      currentUser,
      showWelcomeBonus,
      completeWelcomeBonus,
      isAdminAuthenticated,
      toasts,
      showToast,
      dismissToast,
      registerUser,
      loginUser,
      logoutUser,
      claimDailyBonus,
      submitReceipt,
      submitWithdrawal,
      recordSpinReward,
      markAllNotificationsRead,
      adminLogin,
      adminLogout,
      updateSettings,
      approveReceipt,
      rejectReceipt,
      adjustUserBalance,
      assignCashbackCode,
      revokeCashbackCode,
      toggleUserStatus,
      approveWithdrawal,
      declineWithdrawal,
      resetDemoData,
    }),
    [
      db,
      route,
      navigateTo,
      currentUser,
      showWelcomeBonus,
      completeWelcomeBonus,
      isAdminAuthenticated,
      toasts,
      showToast,
      dismissToast,
      registerUser,
      loginUser,
      logoutUser,
      claimDailyBonus,
      submitReceipt,
      submitWithdrawal,
      recordSpinReward,
      markAllNotificationsRead,
      adminLogin,
      adminLogout,
      updateSettings,
      approveReceipt,
      rejectReceipt,
      adjustUserBalance,
      assignCashbackCode,
      revokeCashbackCode,
      toggleUserStatus,
      approveWithdrawal,
      declineWithdrawal,
      resetDemoData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
