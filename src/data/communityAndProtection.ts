import type { ChannelType } from '../types/scam';

export interface CommunityScamReport {
  id: string;
  title: string;
  channel: Exclude<ChannelType, 'auto'>;
  impersonatedEntity: string;
  trendStatus: 'Surging' | 'High Activity' | 'Persistent';
  reportedCount: number;
  updatedLabel: string;
  createdAt: number;
  summary: string;
  sampleMessage: string;
  sampleUrl: string;
  sampleSender: string;
  redFlags: string[];
  userSubmitted?: boolean;
}

export const INITIAL_COMMUNITY_SCAMS: CommunityScamReport[] = [
  {
    id: 'toll-smishing',
    title: 'Unpaid Highway Toll Fee Text (E-ZPass / SunPass / FasTrak)',
    channel: 'sms',
    impersonatedEntity: 'State Toll Agencies',
    trendStatus: 'Surging',
    reportedCount: 1842,
    updatedLabel: 'Updated 2h ago',
    createdAt: Date.now() - 2 * 60 * 60 * 1000,
    summary:
      'Mass SMS campaign claiming you have an overdue $6.99 toll balance and threatening driver license suspension or late fees unless you pay today.',
    sampleMessage:
      'Final Notice from Toll Services: You have an unpaid highway toll balance of $6.99 due today. To avoid a $50 late penalty and registration hold, settle immediately at https://ezpass-toll-settle.top/pay Reply Y then reopen this message to activate the link.',
    sampleUrl: 'https://ezpass-toll-settle.top/pay',
    sampleSender: '+63 917 555 0148',
    redFlags: [
      'Sent from an international mobile number or random iMessage email',
      'Asks you to "Reply Y" to bypass your phone messaging link protection',
      'Links to a disposable .top or .xyz domain instead of your state agency site',
    ],
  },
  {
    id: 'task-job-whatsapp',
    title: 'High-Pay Remote "App Optimization" Task Scam',
    channel: 'offer',
    impersonatedEntity: 'Recruiting & Tech Staffing Firms',
    trendStatus: 'Surging',
    reportedCount: 1396,
    updatedLabel: 'Updated 5h ago',
    createdAt: Date.now() - 5 * 60 * 60 * 1000,
    summary:
      'Unsolicited text or email offering $300–$500/day for simple phone tasks, moving victims to WhatsApp or Telegram before demanding crypto deposits to unlock payouts.',
    sampleMessage:
      'Hello! I am Emma from Apex Talent Recruiting. We saw your profile and have a flexible remote role reviewing partner apps for 45 mins/day paying $350-$600 daily. No experience needed. Message our trainer on WhatsApp to start today and unlock your $120 starter bonus.',
    sampleUrl: '',
    sampleSender: 'talent.desk.onboarding@gmail.com',
    redFlags: [
      'Unsolicited job offer requiring zero interview for unusually high daily pay',
      'Moves immediately to WhatsApp or Telegram for "onboarding"',
      'Later requires depositing cryptocurrency to reset "combo tasks"',
    ],
  },
  {
    id: 'bank-fraud-2fa',
    title: 'Spoofed Bank Fraud Alert & Verification Code Theft',
    channel: 'sms',
    impersonatedEntity: 'Major Retail Banks',
    trendStatus: 'High Activity',
    reportedCount: 1124,
    updatedLabel: 'Updated 8h ago',
    createdAt: Date.now() - 8 * 60 * 60 * 1000,
    summary:
      'Text asking if you authorized a large Zelle transfer followed by a spoofed phone call from a fake "fraud specialist" asking you to read back a 6-digit security code.',
    sampleMessage:
      'Chase Fraud Alert: Did you attempt a $1,450.00 Zelle transfer to ALEX MERCER? Reply YES or NO. If you reply NO, a security specialist will call you immediately to reverse the pending charge and verify your 6-digit cancellation code.',
    sampleUrl: '',
    sampleSender: '+1 (888) 555-0194',
    redFlags: [
      'A real bank will never ask you to read back a one-time verification code',
      'Caller ID is easily spoofed to match the bank number on your card',
      'Creates panic over a fake pending transfer to rush you past security warnings',
    ],
  },
  {
    id: 'clearance-storefront',
    title: 'Social Media 85% Off "Warehouse Closing" Storefronts',
    channel: 'website',
    impersonatedEntity: 'Premium Electronics & Fashion Brands',
    trendStatus: 'High Activity',
    reportedCount: 948,
    updatedLabel: 'Updated 1d ago',
    createdAt: Date.now() - 24 * 60 * 60 * 1000,
    summary:
      'Sponsored social ads linking to newly created lookalike stores advertising flagship headphones, kitchen mixers, or jackets at 80–90% off with countdown timers.',
    sampleMessage:
      'STORE CLOSING LIQUIDATION — 85% OFF EVERYTHING! Brand new KitchenAid Artisan Mixer for $39.99 (Retail $449). Countdown ends in 06:40! Pay via debit or instant transfer. All sales final.',
    sampleUrl: 'https://artisan-warehouse-outlet.shop/closing-sale',
    sampleSender: 'orders@artisan-warehouse-outlet.shop',
    redFlags: [
      'Prices drastically below any authorized retailer with fake countdown pressure',
      'Newly registered .shop or .store domain with copied policies and no real address',
      'Pushes debit or bank transfers where buyer chargeback protection is weak',
    ],
  },
  {
    id: 'docusign-invoice',
    title: 'Fake Shared Document & Invoice PDF Credential Phish',
    channel: 'email',
    impersonatedEntity: 'DocuSign / Microsoft 365 / Adobe',
    trendStatus: 'Persistent',
    reportedCount: 815,
    updatedLabel: 'Updated 1d ago',
    createdAt: Date.now() - 30 * 60 * 60 * 1000,
    summary:
      'Business email claiming an urgent remittance, HR update, or contract is waiting for signature, leading to a fake Microsoft or Google login page.',
    sampleMessage:
      'You have received an updated Q4 Vendor Remittance Agreement for immediate electronic signature. Open the secure document portal within 24 hours and sign in with your work email password to view: https://docs-viewer-secure.click/sign/49201',
    sampleUrl: 'https://docs-viewer-secure.click/sign/49201',
    sampleSender: 'notifications@docusign-vault-portal.info',
    redFlags: [
      'Sender domain does not belong to docusign.com or the supposed vendor',
      'Demands your email password just to view a routine document or PDF',
      'Uses generic wording without naming your specific project or company',
    ],
  },
  {
    id: 'wrong-number-crypto',
    title: 'Friendly "Wrong Number" Text Leading to Crypto Platform',
    channel: 'social',
    impersonatedEntity: 'Acquaintance / Investment Mentor',
    trendStatus: 'Persistent',
    reportedCount: 731,
    updatedLabel: 'Updated 2d ago',
    createdAt: Date.now() - 48 * 60 * 60 * 1000,
    summary:
      'Casual message like "Hi, are we still on for coffee tomorrow?" designed to spark polite conversation over days or weeks before introducing a fraudulent trading app.',
    sampleMessage:
      'Hi David, is this still your number? We met at the conference last month. Oh sorry, I must have mistyped a digit—you seem very kind though! Do you live in California too? Let us stay connected on WhatsApp, I also share short-term gold/crypto signals my uncle taught me.',
    sampleUrl: '',
    sampleSender: '+1 (415) 555-0173',
    redFlags: [
      'Starts with an innocent wrong-number greeting and quickly gets overly warm',
      'Pushes the chat onto encrypted apps like WhatsApp or Telegram',
      'Gradually introduces "guaranteed" crypto, forex, or gold trading returns',
    ],
  },
];

export interface GoldenRule {
  number: string;
  title: string;
  description: string;
}

export const GOLDEN_PROTECTION_RULES: GoldenRule[] = [
  {
    number: '01',
    title: 'Slow down whenever a message creates urgency',
    description:
      'Scammers rely on panic—account suspension in 2 hours, unpaid tolls, or a boss stuck in a meeting—because urgency stops you from checking details. Legitimate institutions always give you time to verify.',
  },
  {
    number: '02',
    title: 'Verify independently, never via links inside the message',
    description:
      'Close the suspicious email or text and reach the organization yourself by typing the official website address, opening the saved app, or calling the phone number printed on the back of your card.',
  },
  {
    number: '03',
    title: 'Never share one-time verification codes with anyone',
    description:
      'A 6-digit SMS or authenticator code is a key to your account or bank transfer. No legitimate bank agent, support technician, or marketplace buyer will ever ask you to read it back.',
  },
  {
    number: '04',
    title: 'Inspect the payment method before paying',
    description:
      'Requests for gift cards, cryptocurrency, wire transfers, or instant bank apps (Zelle, Cash App) to strangers are major red flags because those payments are almost impossible to reverse.',
  },
  {
    number: '05',
    title: 'Confirm unusual personal or work requests out-of-band',
    description:
      'If a coworker, executive, or family member sends an unexpected financial request—especially asking for secrecy—call or message them on a contact thread you already know is genuine.',
  },
];

export interface ChannelProtectionGuide {
  id: string;
  label: string;
  headline: string;
  scammerAngle: string;
  protections: string[];
}

export const CHANNEL_PROTECTION_GUIDES: ChannelProtectionGuide[] = [
  {
    id: 'email',
    label: 'Email',
    headline: 'Spot spoofed senders and fake sign-in portals',
    scammerAngle:
      'Display names can be set to anything ("IT Helpdesk", "PayPal Security"), while the real email address and hidden link destination belong to an attacker.',
    protections: [
      'Tap or expand the sender header to inspect the exact domain after the "@" sign—not just the display name.',
      'Hover over links (or press-and-hold on mobile) and read the root domain right before the first single "/" (for example, in login.apple.com.verify-id.xyz, the real owner is verify-id.xyz).',
      'Be skeptical of PDF or HTML attachments asking you to sign in with your email password to view a document.',
      'Use a password manager: it automatically refuses to autofill your password on lookalike phishing domains.',
    ],
  },
  {
    id: 'sms-calls',
    label: 'Texts & Calls',
    headline: 'Defend against smishing texts and spoofed caller ID',
    scammerAngle:
      'Attackers spoof official bank or government phone numbers on Caller ID and blast delivery or toll texts hoping you are expecting a parcel.',
    protections: [
      'Never reply "Y" or "STOP" to obvious scam texts—replying confirms your number is active and can unlock disabled links in messaging apps.',
      'If someone calls claiming to be your bank fraud desk, hang up and dial the number on the back of your physical card yourself.',
      'Forward suspicious SMS messages to 7726 (SPAM) in the US, UK, Canada, and Australia to help carriers block the sender.',
      'Enable your wireless carrier port-out lock / SIM PIN so scammers cannot hijack your mobile number.',
    ],
  },
  {
    id: 'shopping',
    label: 'Online Shopping',
    headline: 'Verify unfamiliar stores and social-media deals',
    scammerAngle:
      'Fraudulent pop-up shops run slick social ads offering 70–90% off trending products to harvest card details or ship nothing.',
    protections: [
      'Search the store domain alongside words like "reviews" or "scam" before entering payment information.',
      'Check for a verifiable street address, working customer-service phone number, and independent reviews outside the store itself.',
      'Pay unfamiliar online merchants with a credit card (or virtual single-use card) rather than a debit card, bank transfer, or crypto so you retain dispute protection.',
      'Treat countdown timers and "only 2 left at 85% off" banners on unfamiliar sites as manipulation tactics.',
    ],
  },
  {
    id: 'banking',
    label: 'Banking & Crypto',
    headline: 'Lock down financial accounts against takeover',
    scammerAngle:
      'Once scammers steal a password or persuade you to install remote-access software, they drain accounts through instant transfers or wire changes.',
    protections: [
      'Turn on real-time push or SMS alerts for every card charge, transfer, and new payee added to your bank account.',
      'Use an authenticator app or hardware passkey instead of SMS 2FA wherever your bank or brokerage supports it.',
      'Keep your credit files frozen at Equifax, Experian, and TransUnion—freezing is free and takes minutes to temporarily lift when you apply for credit.',
      'Never install remote-desktop tools (AnyDesk, TeamViewer) for someone who contacted you unexpectedly about a refund or security alert.',
    ],
  },
  {
    id: 'social-jobs',
    label: 'Social & Jobs',
    headline: 'Stay safe on messaging apps, marketplaces, and job boards',
    scammerAngle:
      'Scammers move victims off protected platforms onto WhatsApp or Telegram where platform escrow, moderation, and buyer protection disappear.',
    protections: [
      'Keep marketplace chats and payments strictly inside the official platform—never accept "overpayment checks" or move to off-platform apps.',
      'Remember that legitimate employers never ask you to pay an upfront fee, deposit crypto, or cash a check to buy home-office equipment.',
      'Ignore friendly "wrong number" texts from strangers that pivot into investment advice or long-term online romance.',
      'Set a private family verbal passphrase so loved ones can instantly verify emergency calls—even against AI voice cloning.',
    ],
  },
];

export interface ProtectionChecklistItem {
  id: string;
  group: 'Account Defense' | 'Device & Network' | 'Financial Safeguards';
  title: string;
  detail: string;
}

export const PROTECTION_CHECKLIST: ProtectionChecklistItem[] = [
  {
    id: 'chk-email-2fa',
    group: 'Account Defense',
    title: 'Protect your primary email with app-based 2FA or a passkey',
    detail:
      'Your email resets passwords for almost every other account—securing it first blocks most account-takeover chains.',
  },
  {
    id: 'chk-pw-manager',
    group: 'Account Defense',
    title: 'Use unique passwords via a password manager',
    detail:
      'Prevents one breached site from exposing your banking accounts, and stops autofill on lookalike phishing sites.',
  },
  {
    id: 'chk-sim-lock',
    group: 'Account Defense',
    title: 'Enable a Number Lock / port-out PIN with your mobile carrier',
    detail:
      'Stops attackers from transferring your phone number to their SIM card to intercept SMS codes.',
  },
  {
    id: 'chk-updates',
    group: 'Device & Network',
    title: 'Turn on automatic security updates for phone and browser',
    detail:
      'Keeps built-in phishing link filters and browser protections current against active threats.',
  },
  {
    id: 'chk-safe-browsing',
    group: 'Device & Network',
    title: 'Verify browser phishing protection is enabled',
    detail:
      'Enhanced Safe Browsing / SmartScreen blocks thousands of newly created fraudulent sites before they load.',
  },
  {
    id: 'chk-privacy',
    group: 'Device & Network',
    title: 'Limit public personal details on social profiles',
    detail:
      'Hiding birthdates, phone numbers, and friend lists makes targeted impersonation much harder.',
  },
  {
    id: 'chk-bank-alerts',
    group: 'Financial Safeguards',
    title: 'Turn on real-time alerts for all bank and card transactions',
    detail:
      'Instant notifications let you catch unauthorized micro-charges or transfers within seconds.',
  },
  {
    id: 'chk-credit-freeze',
    group: 'Financial Safeguards',
    title: 'Place free security freezes on your credit bureau files',
    detail:
      'Blocks identity thieves from opening fraudulent loans or credit cards even if your personal details leak.',
  },
  {
    id: 'chk-virtual-cards',
    group: 'Financial Safeguards',
    title: 'Use a credit card or virtual card for unfamiliar online merchants',
    detail:
      'Avoids exposing your primary checking balance and preserves strong chargeback rights.',
  },
  {
    id: 'chk-family-phrase',
    group: 'Financial Safeguards',
    title: 'Agree on a private family verification passphrase',
    detail:
      'A simple shared word defeats emergency impersonation texts and AI voice-cloning scams immediately.',
  },
];
