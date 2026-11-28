export interface AppSettings {
  appName: string;
  appSubtitle: string;
  pwaAppName: string;
  pwaShortName: string;
  logoUrl: string;
  officialDomain: string;
  licenseBadgeText: string;
  footerTagline: string;
  trustBadgeText: string;
  heroHeadline: string;
  heroSubtext: string;
  marqueeText: string;
  supportUrl: string;
  communityUrl: string;
  signUpBonus: number;
  dailyClaimAmount: number;
  referralBonus: number;
  cashbackCodePrice: number;
  depositAmount: number;
  noticeModalEnabled: boolean;
  noticeModalTitle: string;
  noticeModalMessage: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  // Sequential Pop-Ups & Scheduler
  popupInitialDelaySec: number;
  popupSequenceGapSec: number;
  popupIntervalSeconds: number;
  installPopupEnabled: boolean;
  installPopupTitle: string;
  installPopupMessage: string;
  installPopupButtonText: string;
  supportPopupEnabled: boolean;
  supportPopupTitle: string;
  supportPopupMessage: string;
  supportPopupButtonText: string;
  supportPopupUrl: string;
}

export type TransactionCategory =
  | 'welcome_bonus'
  | 'daily_claim'
  | 'referral'
  | 'deposit'
  | 'withdrawal'
  | 'spin_win'
  | 'admin_adjustment';

export interface Transaction {
  id: string;
  type: 'credit' | 'debit';
  category: TransactionCategory;
  title: string;
  subtitle: string;
  amount: number;
  status: 'completed' | 'pending' | 'declined';
  createdAt: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: number;
  type: 'success' | 'info' | 'warning';
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  password: string;
  accountNumber: string;
  referralCode: string;
  referredBy?: string;
  balance: number;
  cashbackCode: string | null;
  status: 'active' | 'suspended';
  lastDailyClaimAt: number | null;
  dailySpinsUsed: number;
  lastSpinDate: string | null;
  createdAt: number;
  transactions: Transaction[];
  notifications: NotificationItem[];
}

export interface ReceiptSubmission {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: 'cashback_code' | 'deposit';
  amount: number;
  receiptImage: string;
  status: 'pending' | 'approved' | 'rejected';
  generatedCode?: string;
  createdAt: number;
  reviewedAt?: number;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  amount: number;
  cashbackCodeUsed: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: number;
  reviewedAt?: number;
}

export interface AppDatabase {
  settings: AppSettings;
  users: User[];
  receipts: ReceiptSubmission[];
  withdrawals: WithdrawalRequest[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
