import { AppDatabase, AppSettings } from '../types/app';

export const NIGERIAN_BANKS: string[] = [
  'Access Bank',
  'GTBank (Guaranty Trust Bank)',
  'Zenith Bank',
  'First Bank of Nigeria',
  'UBA (United Bank for Africa)',
  'OPay Digital Services',
  'PalmPay',
  'Moniepoint MFB',
  'Kuda Microfinance Bank',
  'Fidelity Bank',
  'Union Bank of Nigeria',
  'Wema Bank (ALAT)',
  'Stanbic IBTC Bank',
  'Sterling Bank',
  'Polaris Bank',
];

export const DEFAULT_SETTINGS: AppSettings = {
  appName: 'NairaPulse',
  appSubtitle: 'Rewards & Cashback',
  pwaAppName: 'NairaPulse — Rewards & Cashback',
  pwaShortName: 'NairaPulse',
  logoUrl: '',
  officialDomain: 'www.nairapulse.com',
  licenseBadgeText: 'Verified & Licensed by CBN',
  footerTagline: 'Your trusted partner for daily rewards & cashback',
  trustBadgeText: 'Trusted by 10,000+ users across Nigeria',
  heroHeadline: 'Earn cashback on every transaction',
  heroSubtext:
    'Open your cashback wallet in seconds, unlock an instant welcome reward, claim daily bonuses, and withdraw directly to any local bank account.',
  marqueeText:
    'Instant Cashback Active: Claim ₦150,000 Welcome Bonus on Sign-Up • Daily Bonus Drop ₦5,500 Every 24 Hours • Verified Instant Payouts Across All Major Banks • Invite Friends & Earn ₦2,500 Per Referral',
  supportUrl: 'https://t.me/nairapulse_support',
  communityUrl: 'https://t.me/nairapulse_community',
  signUpBonus: 150000,
  dailyClaimAmount: 5500,
  referralBonus: 2500,
  cashbackCodePrice: 8500,
  depositAmount: 10000,
  noticeModalEnabled: true,
  noticeModalTitle: 'Important Payment Notice',
  noticeModalMessage:
    'Please transfer the exact amount displayed on the next screen using your personal bank app. Do not include crypto or restricted keywords in the transfer narration. Upload a clear screenshot of your transfer receipt immediately after paying so our verification desk can approve your request within minutes.',
  bankName: 'Moniepoint Microfinance Bank',
  accountName: 'NairaPulse Merchant Services',
  accountNumber: '8149203847',
  popupInitialDelaySec: 3,
  popupSequenceGapSec: 2,
  popupIntervalSeconds: 60,
  installPopupEnabled: true,
  installPopupTitle: 'Install Official Cashback App',
  installPopupMessage:
    'Add our official app to your home screen for one-tap access, instant bonus alerts, and a smooth full-screen wallet experience.',
  installPopupButtonText: 'Install App Now',
  supportPopupEnabled: true,
  supportPopupTitle: 'Join Our Official Support Platform',
  supportPopupMessage:
    'Connect with our verified support channel for real-time payout updates, fast receipt verification, and daily cashback announcements.',
  supportPopupButtonText: 'Join Official Support',
  supportPopupUrl: 'https://t.me/nairapulse_support',
};

export function createSampleReceiptSvgDataUrl(params: {
  senderName: string;
  amount: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  reference: string;
  dateStr: string;
}): string {
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="820" viewBox="0 0 600 820">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0E1513"/>
      <stop offset="100%" stop-color="#090D0C"/>
    </linearGradient>
  </defs>
  <rect width="600" height="820" rx="24" fill="url(#bg)"/>
  <rect x="24" y="24" width="552" height="772" rx="18" fill="#111715" stroke="#1F2925" stroke-width="2"/>
  <circle cx="300" cy="112" r="38" fill="#00D084" fill-opacity="0.14" stroke="#00D084" stroke-width="2"/>
  <path d="M284 112 L296 124 L318 100" fill="none" stroke="#00D084" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="300" y="182" text-anchor="middle" fill="#00D084" font-family="sans-serif" font-size="16" font-weight="700" letter-spacing="2">TRANSFER SUCCESSFUL</text>
  <text x="300" y="236" text-anchor="middle" fill="#F59E0B" font-family="monospace" font-size="44" font-weight="700">${params.amount}</text>
  <text x="300" y="268" text-anchor="middle" fill="#8C9C95" font-family="sans-serif" font-size="14">${params.dateStr}</text>
  <line x1="56" y1="304" x2="544" y2="304" stroke="#1F2925" stroke-width="1.5" stroke-dasharray="6 6"/>

  <text x="56" y="346" fill="#7D8F87" font-family="sans-serif" font-size="14">Sender</text>
  <text x="544" y="346" text-anchor="end" fill="#F1F5F3" font-family="sans-serif" font-size="15" font-weight="600">${params.senderName}</text>

  <text x="56" y="396" fill="#7D8F87" font-family="sans-serif" font-size="14">Beneficiary Bank</text>
  <text x="544" y="396" text-anchor="end" fill="#F1F5F3" font-family="sans-serif" font-size="15" font-weight="600">${params.bankName}</text>

  <text x="56" y="446" fill="#7D8F87" font-family="sans-serif" font-size="14">Beneficiary Name</text>
  <text x="544" y="446" text-anchor="end" fill="#F1F5F3" font-family="sans-serif" font-size="15" font-weight="600">${params.accountName}</text>

  <text x="56" y="496" fill="#7D8F87" font-family="sans-serif" font-size="14">Account Number</text>
  <text x="544" y="496" text-anchor="end" fill="#00D084" font-family="monospace" font-size="17" font-weight="700">${params.accountNumber}</text>

  <text x="56" y="546" fill="#7D8F87" font-family="sans-serif" font-size="14">Payment Channel</text>
  <text x="544" y="546" text-anchor="end" fill="#F1F5F3" font-family="sans-serif" font-size="15" font-weight="600">NIP Instant Transfer</text>

  <text x="56" y="596" fill="#7D8F87" font-family="sans-serif" font-size="14">Session Reference</text>
  <text x="544" y="596" text-anchor="end" fill="#C2CEC8" font-family="monospace" font-size="13">${params.reference}</text>

  <line x1="56" y1="644" x2="544" y2="644" stroke="#1F2925" stroke-width="1.5"/>
  <rect x="56" y="674" width="488" height="72" rx="12" fill="#0C1311" stroke="#1F2925"/>
  <text x="300" y="706" text-anchor="middle" fill="#A5B5AE" font-family="sans-serif" font-size="13">Electronic Bank Transfer Confirmation</text>
  <text x="300" y="728" text-anchor="middle" fill="#64756E" font-family="monospace" font-size="12">VERIFIED NIP SETTLEMENT · STATUS: COMPLETED</text>
</svg>`.trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createInitialDatabase(): AppDatabase {
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;

  const sampleReceiptImg = createSampleReceiptSvgDataUrl({
    senderName: 'Chinedu Okafor',
    amount: '₦8,500.00',
    bankName: DEFAULT_SETTINGS.bankName,
    accountName: DEFAULT_SETTINGS.accountName,
    accountNumber: DEFAULT_SETTINGS.accountNumber,
    reference: '0904052611270849102837461',
    dateStr: new Date(now - 2 * hour).toLocaleString('en-NG', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
  });

  return {
    settings: { ...DEFAULT_SETTINGS },
    users: [
      {
        id: 'usr-chinedu-01',
        fullName: 'Chinedu Okafor',
        email: 'chinedu.okafor@mail.com',
        password: 'password123',
        accountNumber: '0128493021',
        referralCode: 'CHIN4821',
        balance: 155500,
        cashbackCode: null,
        status: 'active',
        lastDailyClaimAt: now - 5 * hour,
        dailySpinsUsed: 0,
        lastSpinDate: null,
        createdAt: now - 2 * day,
        transactions: [
          {
            id: 'tx-ch-2',
            type: 'credit',
            category: 'daily_claim',
            title: 'Daily Claim Bonus',
            subtitle: '24-hour cashback reward',
            amount: 5500,
            status: 'completed',
            createdAt: now - 5 * hour,
          },
          {
            id: 'tx-ch-1',
            type: 'credit',
            category: 'welcome_bonus',
            title: 'Welcome Bonus',
            subtitle: 'New account cashback credit',
            amount: 150000,
            status: 'completed',
            createdAt: now - 2 * day,
          },
        ],
        notifications: [
          {
            id: 'notif-ch-2',
            title: 'Receipt Submitted',
            message: 'Your ₦8,500 CashBack Code receipt is under review by our verification desk.',
            read: false,
            createdAt: now - 2 * hour,
            type: 'info',
          },
          {
            id: 'notif-ch-1',
            title: 'Welcome Bonus Credited',
            message: '₦150,000 has been added to your cashback balance.',
            read: true,
            createdAt: now - 2 * day,
            type: 'success',
          },
        ],
      },
      {
        id: 'usr-amina-02',
        fullName: 'Amina Bello',
        email: 'amina.bello@mail.com',
        password: 'password123',
        accountNumber: '2094817263',
        referralCode: 'AMIN9034',
        balance: 127000,
        cashbackCode: 'CB-8842-AMN',
        status: 'active',
        lastDailyClaimAt: now - 26 * hour,
        dailySpinsUsed: 0,
        lastSpinDate: null,
        createdAt: now - 5 * day,
        transactions: [
          {
            id: 'tx-am-4',
            type: 'debit',
            category: 'withdrawal',
            title: 'Bank Withdrawal',
            subtitle: 'GTBank ••••7263 (Pending)',
            amount: 45000,
            status: 'pending',
            createdAt: now - 3 * hour,
          },
          {
            id: 'tx-am-3',
            type: 'credit',
            category: 'referral',
            title: 'Referral Reward',
            subtitle: 'Invited Tunde Adeyemi',
            amount: 2500,
            status: 'completed',
            createdAt: now - 1 * day,
          },
          {
            id: 'tx-am-2',
            type: 'credit',
            category: 'daily_claim',
            title: 'Daily Claim Bonus',
            subtitle: '24-hour cashback reward',
            amount: 19500,
            status: 'completed',
            createdAt: now - 2 * day,
          },
          {
            id: 'tx-am-1',
            type: 'credit',
            category: 'welcome_bonus',
            title: 'Welcome Bonus',
            subtitle: 'New account cashback credit',
            amount: 150000,
            status: 'completed',
            createdAt: now - 5 * day,
          },
        ],
        notifications: [
          {
            id: 'notif-am-2',
            title: 'CashBack Code Activated',
            message: 'Your personal CashBack Code CB-8842-AMN is now active for withdrawals.',
            read: false,
            createdAt: now - 1 * day,
            type: 'success',
          },
          {
            id: 'notif-am-1',
            title: 'Withdrawal Submitted',
            message: 'Your ₦45,000 withdrawal to GTBank is awaiting processing.',
            read: false,
            createdAt: now - 3 * hour,
            type: 'info',
          },
        ],
      },
      {
        id: 'usr-tunde-03',
        fullName: 'Tunde Adeyemi',
        email: 'tunde.adeyemi@mail.com',
        password: 'password123',
        accountNumber: '3081927450',
        referralCode: 'TUND3107',
        referredBy: 'AMIN9034',
        balance: 150000,
        cashbackCode: null,
        status: 'active',
        lastDailyClaimAt: null,
        dailySpinsUsed: 0,
        lastSpinDate: null,
        createdAt: now - 1 * day,
        transactions: [
          {
            id: 'tx-tu-1',
            type: 'credit',
            category: 'welcome_bonus',
            title: 'Welcome Bonus',
            subtitle: 'New account cashback credit',
            amount: 150000,
            status: 'completed',
            createdAt: now - 1 * day,
          },
        ],
        notifications: [
          {
            id: 'notif-tu-1',
            title: 'Welcome to NairaPulse',
            message: '₦150,000 sign-up bonus credited. Claim your daily reward anytime!',
            read: false,
            createdAt: now - 1 * day,
            type: 'success',
          },
        ],
      },
    ],
    receipts: [
      {
        id: 'rcp-seed-01',
        userId: 'usr-chinedu-01',
        userName: 'Chinedu Okafor',
        userEmail: 'chinedu.okafor@mail.com',
        type: 'cashback_code',
        amount: 8500,
        receiptImage: sampleReceiptImg,
        status: 'pending',
        createdAt: now - 2 * hour,
      },
    ],
    withdrawals: [
      {
        id: 'wd-seed-01',
        userId: 'usr-amina-02',
        userName: 'Amina Bello',
        userEmail: 'amina.bello@mail.com',
        bankName: 'GTBank (Guaranty Trust Bank)',
        accountNumber: '2094817263',
        accountHolderName: 'Amina Bello',
        amount: 45000,
        cashbackCodeUsed: 'CB-8842-AMN',
        status: 'pending',
        createdAt: now - 3 * hour,
      },
    ],
  };
}
