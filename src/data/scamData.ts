import type { ChannelType } from '../types/scam';

export interface SampleCase {
  id: string;
  label: string;
  channel: ChannelType;
  sender: string;
  url: string;
  context: string;
  content: string;
  note: string;
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: 'usps-smishing',
    label: 'Delivery Fee SMS',
    channel: 'sms',
    sender: '+44 7700 900412',
    url: 'https://usps-redelivery-track.top/confirm?id=88412',
    context: 'I did order a package online earlier this week, but I am not sure if this is real.',
    content:
      'USPS Notice: Your package #US9481029 could not be delivered due to an incomplete street number. Confirm your address and pay the $0.30 redelivery fee within 12 hours or your parcel will be returned to sender: https://usps-redelivery-track.top/confirm?id=88412 Reply Y then reopen this message to activate the link.',
    note: 'Classic SMS smishing using a tiny fee to capture credit card numbers.',
  },
  {
    id: 'it-phishing-email',
    label: 'Account Suspension Email',
    channel: 'email',
    sender: 'security-alerts@microsoft-365-verify.support',
    url: 'https://login.microsoftonline.com.session-check.xyz/auth',
    context: 'Received at work Monday morning.',
    content:
      'Subject: FINAL WARNING — Mailbox Deactivation Scheduled Today\n\nDear User,\n\nOur automated security gateway detected unusual sign-in activity on your corporate mailbox. Your account access and pending emails will be permanently suspended in 2 hours unless you re-verify your credentials immediately.\n\nKeep Your Account Active: https://login.microsoftonline.com.session-check.xyz/auth\n\nFailure to complete verification will result in immediate lockout.\n\nIT Helpdesk Administration',
    note: 'Credential-harvesting phishing email with lookalike subdomain spoofing.',
  },
  {
    id: 'fake-storefront',
    label: 'Fraudulent Storefront',
    channel: 'website',
    sender: 'support@nordic-outlet-deals.shop',
    url: 'https://nordic-outlet-deals.shop/clearance/dyson-airwrap-89-off',
    context: 'Saw this advertised in a social media feed with a countdown timer.',
    content:
      'WAREHOUSE LIQUIDATION — 89% OFF TODAY ONLY! Brand new Dyson Airwrap Complete Long for $49.99 (Retail $599). Only 3 units left in stock — offer expires in 04:12 minutes! Checkout accepts Zelle, wire transfer, or debit card. All sales final. No phone support; contact support@nordic-outlet-deals.shop.',
    note: 'Too-good-to-be-true fake retail listing using scarcity timers and non-reversible payment.',
  },
  {
    id: 'fake-job-offer',
    label: 'Fake Remote Job Offer',
    channel: 'offer',
    sender: 'hr.recruiting.desk@gmail.com',
    url: '',
    context: 'They texted me out of nowhere saying they found my resume.',
    content:
      'Congratulations! Based on your online profile, you have been pre-selected for a Remote Data Optimization Assistant role paying $420/day for just 60-90 minutes of flexible work from your phone. No interview required! To activate your merchant task portal and release your $850 welcome bonus, message our onboarding manager on Telegram (@hr_portal_verify) and deposit $100 USDT to unlock Tier-1 commission tasks.',
    note: 'Task-scam / advance-fee fake employment offer moving victims to Telegram and crypto.',
  },
  {
    id: 'ceo-social-eng',
    label: 'Executive Social Engineering',
    channel: 'social',
    sender: 'david.chen.exec88@gmail.com',
    url: '',
    context: 'David Chen is our company CEO, though this came from a Gmail address.',
    content:
      'Hi, are you at your desk? I am stuck in an investor board meeting and cannot take calls right now. I need you to handle a confidential client appreciation task for me urgently. Please pick up 6 Apple Gift Cards ($200 each) and text me clear photos of the redemption codes on the back before 3 PM. Keep this strictly between us until I announce it — Finance will reimburse you first thing tomorrow.',
    note: 'Authority impersonation combining secrecy, urgency, and untraceable gift cards.',
  },
  {
    id: 'legitimate-control',
    label: 'Legitimate Receipt (Control)',
    channel: 'email',
    sender: 'receipts@stripe.com',
    url: 'https://dashboard.stripe.com',
    context: 'Monthly invoice for a design tool I subscribe to.',
    content:
      'Receipt from Figma Inc. — Invoice #INV-2026-0419\n\nAmount paid: $15.00 USD\nDate paid: December 5, 2026\nPayment method: Visa ending in 4821\n\nThank you for your payment. You can view your full billing history anytime by signing in directly to your account at figma.com. If you have questions about this charge, reply to billing@figma.com.',
    note: 'Control sample demonstrating calibrated low-risk assessment for routine mail.',
  },
];

export interface ScamPatternItem {
  id: string;
  title: string;
  channel: string;
  prevalence: string;
  summary: string;
  howItWorks: string;
  redFlags: string[];
  defenseRule: string;
  sampleId: string;
}

export const SCAM_PATTERNS: ScamPatternItem[] = [
  {
    id: 'smishing',
    title: 'Delivery & Toll Fee Smishing',
    channel: 'SMS / Text',
    prevalence: 'Very High',
    summary:
      'Mass text messages pretending to be postal carriers (USPS, FedEx, DHL) or highway toll agencies claiming a package or unpaid toll needs a small fee.',
    howItWorks:
      'Attackers rely on the high likelihood that you are waiting on a delivery. The tiny fee ($0.30–$3.00) lowers skepticism, while the real goal is capturing your full payment card details and billing address.',
    redFlags: [
      'Unfamiliar foreign phone number or email-to-SMS sender instead of an official short code',
      'Non-official domain (.top, .xyz, .vip, .click) containing the carrier name',
      'Instructions to "Reply Y and reopen" to bypass built-in messaging link filters',
      'Threatening to return a parcel or suspend a driver license within hours',
    ],
    defenseRule:
      'Never tap links in delivery or toll texts. Open the carrier or toll website manually in your browser and enter your tracking number directly.',
    sampleId: 'usps-smishing',
  },
  {
    id: 'credential-phishing',
    title: 'Account Lockout & Credential Phishing',
    channel: 'Email',
    prevalence: 'Very High',
    summary:
      'Emails impersonating IT departments, banks, cloud storage, or streaming services warning of unauthorized sign-ins or imminent account deletion.',
    howItWorks:
      'The message triggers fear of losing access to critical files or funds. Clicking the link opens a pixel-perfect replica login page designed to steal both your password and one-time 2FA code in real time.',
    redFlags: [
      'Lookalike domains or nested subdomains (e.g., login.microsoft.com.verify-now.xyz)',
      'Generic greeting ("Dear User") paired with a 1–2 hour countdown deadline',
      'Sender domain does not match the organization named in the signature',
      'Links asking you to enter passwords, recovery codes, or card PINs',
    ],
    defenseRule:
      'Go directly to the service using a saved bookmark or official mobile app to check account notifications. Enable phishing-resistant passkeys or hardware keys where available.',
    sampleId: 'it-phishing-email',
  },
  {
    id: 'fake-storefront',
    title: 'Fraudulent Online Storefronts',
    channel: 'Website / Social Ads',
    prevalence: 'High',
    summary:
      'Slick pop-up e-commerce shops promoted through social media ads offering luxury or high-demand electronics at 70–90% discounts.',
    howItWorks:
      'Scammers clone product photos from legitimate retailers onto newly registered domains. Victims either receive nothing, receive counterfeit items, or have their card details harvested.',
    redFlags: [
      'Discounts dramatically below market price with artificial countdown timers',
      'Newly registered domain with generic naming and no verifiable physical address',
      'Pushing bank transfers, Zelle, crypto, or debit-only checkout without buyer protection',
      'Copied return policies, broken social links, or free webmail support addresses',
    ],
    defenseRule:
      'Search the store domain name alongside words like "scam" or "reviews" before buying, and always pay online merchants with a credit card that supports chargeback disputes.',
    sampleId: 'fake-storefront',
  },
  {
    id: 'task-job-scam',
    title: 'Fake Remote Jobs & Task Scams',
    channel: 'Offers / Messaging',
    prevalence: 'Rising Rapidly',
    summary:
      'Unsolicited high-paying remote job offers requiring no interview, often involving "optimizing apps," "liking products," or depositing crypto to unlock payouts.',
    howItWorks:
      'Victims are moved to Telegram or WhatsApp and shown a fake earnings dashboard. After letting the victim withdraw a small initial sum to build trust, the platform demands increasingly large deposits to unlock "combo tasks."',
    redFlags: [
      'Unsolicited text or email promising $300–$800/day for minimal effort without an interview',
      'Requests to move recruiting conversations immediately to WhatsApp or Telegram',
      'Requiring upfront deposits, cryptocurrency transfers, or "equipment check" mobile deposits',
      'Recruiter communicating from a free Gmail/Outlook address rather than a company domain',
    ],
    defenseRule:
      'A legitimate employer will never require you to pay money, deposit crypto, or cash a check to buy equipment before starting work.',
    sampleId: 'fake-job-offer',
  },
  {
    id: 'social-engineering',
    title: 'Authority & Executive Impersonation',
    channel: 'Email / Messaging',
    prevalence: 'High',
    summary:
      'Messages pretending to be a boss, coworker, family member, or tech-support agent asking for urgent financial favors, wire changes, or gift cards.',
    howItWorks:
      'Attackers research public org charts or social profiles to sound familiar. They invent a reason they cannot answer the phone ("stuck in a meeting," "lost my phone") and demand secrecy to prevent you from verifying.',
    redFlags: [
      'Insistence on secrecy ("keep this between us") and extreme time pressure',
      'Excuses for why they cannot speak on a voice or video call',
      'Requests for gift card redemption codes, wire transfers, or sudden vendor bank changes',
      'Display name matches someone you know, but the email address or phone number is new',
    ],
    defenseRule:
      'Always verify unusual money, gift card, or credential requests out-of-band using a phone number or messaging thread you already know is genuine.',
    sampleId: 'ceo-social-eng',
  },
  {
    id: 'quishing-tech-support',
    title: 'Tech Support Pop-ups & QR Code Phishing',
    channel: 'Browser / Print / Email',
    prevalence: 'Moderate–High',
    summary:
      'Full-screen browser warnings claiming your computer is infected with a toll-free support number, or malicious QR codes embedded in emails and parking meters.',
    howItWorks:
      'Browser pop-ups scare users into calling fake support agents who ask them to install remote-desktop software (AnyDesk, TeamViewer) and log into online banking. QR codes bypass email link scanners by shifting the attack onto a mobile phone.',
    redFlags: [
      'Loud browser alarms or fake "Windows/Apple Security" pop-ups displaying a phone number',
      'Support agents asking you to install remote-control apps or log into your bank while they watch',
      'Emails with no clickable link that insist you scan a QR code on your phone to sign in',
      'Stickers placed over printed QR codes on parking signs or restaurant menus',
    ],
    defenseRule:
      'Close fake security pop-ups by quitting your browser—Microsoft, Apple, and Google never show pop-up phone numbers. Always preview the full domain before opening a scanned QR link.',
    sampleId: 'it-phishing-email',
  },
];

export interface PlaybookScenario {
  id: string;
  title: string;
  urgency: 'Act Immediately' | 'Act Within Hours' | 'Precautionary';
  reassurance: string;
  steps: Array<{
    id: string;
    title: string;
    detail: string;
  }>;
}

export const INCIDENT_PLAYBOOKS: PlaybookScenario[] = [
  {
    id: 'clicked-link',
    title: 'I clicked a suspicious link (but did not type anything)',
    urgency: 'Precautionary',
    reassurance:
      'Simply opening a phishing web page on an updated phone or computer rarely compromises your device on its own—most scams need you to enter information or install a file.',
    steps: [
      {
        id: 'cl-1',
        title: 'Close the tab immediately without interacting further',
        detail: 'Do not tap "Cancel," "Back," or download prompts inside the suspicious page. Close the browser tab or quit the browser app completely.',
      },
      {
        id: 'cl-2',
        title: 'Check your Downloads folder',
        detail: 'Verify that no unexpected files (.apk, .exe, .dmg, .zip, or configuration profiles) were downloaded. If anything was downloaded, delete it without opening it.',
      },
      {
        id: 'cl-3',
        title: 'Clear browser site data and verify updates',
        detail: 'Clear cookies/cache for the suspicious site and confirm your operating system and browser are running the latest security updates.',
      },
      {
        id: 'cl-4',
        title: 'Block and report the sender',
        detail: 'Mark the email as phishing or forward scam SMS messages to 7726 (SPAM) in the US, UK, Canada, and Australia.',
      },
    ],
  },
  {
    id: 'entered-password',
    title: 'I entered my password or 2FA code on a fake site',
    urgency: 'Act Immediately',
    reassurance:
      'Speed matters most here—acting within the first few minutes usually stops attackers before they can lock you out or pivot to other accounts.',
    steps: [
      {
        id: 'ep-1',
        title: 'Change your password on the real website immediately',
        detail: 'Open a new browser tab, type the official domain manually, and set a brand-new, unique password you have never used elsewhere.',
      },
      {
        id: 'ep-2',
        title: 'Sign out of all active sessions and revoke unknown devices',
        detail: 'In Account Security settings, use "Sign out of all devices" and check for unauthorized forwarding rules (in email) or newly added recovery phone numbers.',
      },
      {
        id: 'ep-3',
        title: 'Change the same password anywhere else you reused it',
        detail: 'Attackers routinely test stolen email/password pairs across banking, shopping, and cloud services within minutes.',
      },
      {
        id: 'ep-4',
        title: 'Enable app-based 2FA or a passkey',
        detail: 'Switch from SMS codes to an authenticator app or passkey so phished credentials alone cannot access your account.',
      },
    ],
  },
  {
    id: 'sent-money',
    title: 'I paid by card, bank transfer, gift card, or crypto',
    urgency: 'Act Immediately',
    reassurance:
      'Do not feel embarrassed—these operations are run by organized professionals. Contacting your financial institution quickly gives you the best chance of freezing or recovering funds.',
    steps: [
      {
        id: 'sm-1',
        title: 'Contact your bank or card issuer fraud department now',
        detail: 'Call the official phone number printed on the back of your card. Request a card lock/replacement and file a fraud dispute or wire recall immediately.',
      },
      {
        id: 'sm-2',
        title: 'If you sent gift cards, contact the card brand right away',
        detail: 'Keep the physical card and purchase receipt. Report the card numbers to Apple, Amazon, Google Play, or Target fraud support—unspent balances can sometimes be frozen.',
      },
      {
        id: 'sm-3',
        title: 'Preserve all evidence before deleting anything',
        detail: 'Take screenshots of messages, transaction IDs, wallet addresses, URLs, and phone numbers for bank disputes and law enforcement.',
      },
      {
        id: 'sm-4',
        title: 'Beware of "recovery scammers"',
        detail: 'Anyone messaging you claiming they can hack back lost crypto or recover funds for an upfront fee is running a secondary scam.',
      },
      {
        id: 'sm-5',
        title: 'File an official fraud report',
        detail: 'Report the incident to your local police and national cybercrime center (e.g., reportfraud.ftc.gov and ic3.gov in the US, Action Fraud in the UK).',
      },
    ],
  },
  {
    id: 'shared-id',
    title: 'I shared government ID, SSN, or banking details',
    urgency: 'Act Within Hours',
    reassurance:
      'Freezing your credit files prevents identity thieves from opening new loans or credit cards in your name, and it is free to do.',
    steps: [
      {
        id: 'si-1',
        title: 'Place a credit freeze with all major credit bureaus',
        detail: 'In the US, place free security freezes at Equifax, Experian, and TransUnion. In other countries, contact your national credit reporting agencies.',
      },
      {
        id: 'si-2',
        title: 'Alert your bank to add verbal passphrases or transfer alerts',
        detail: 'Ask your bank to enable real-time transaction notifications and extra verification on wire or account-change requests.',
      },
      {
        id: 'si-3',
        title: 'Protect your mobile number from SIM swapping',
        detail: 'Log into your wireless carrier account and set a port-out PIN / Number Lock so scammers cannot hijack your SMS verification codes.',
      },
      {
        id: 'si-4',
        title: 'Create an identity-theft recovery plan',
        detail: 'Document what was shared and file an identity theft report (e.g., IdentityTheft.gov in the US) to obtain an official affidavit if fraudulent accounts appear later.',
      },
    ],
  },
  {
    id: 'remote-access',
    title: 'I installed remote-access software for "tech support"',
    urgency: 'Act Immediately',
    reassurance:
      'Disconnecting the device from the internet cuts off the attacker instantly so you can safely remove their access.',
    steps: [
      {
        id: 'ra-1',
        title: 'Disconnect from Wi-Fi and unplug Ethernet immediately',
        detail: 'Turn off Wi-Fi or enable Airplane Mode right now to terminate any active remote control session.',
      },
      {
        id: 'ra-2',
        title: 'Uninstall the remote-access software',
        detail: 'Remove tools like AnyDesk, TeamViewer, UltraViewer, ScreenConnect, or Quick Assist extensions that the caller instructed you to install, and check Startup items.',
      },
      {
        id: 'ra-3',
        title: 'From a DIFFERENT clean device, change financial & email passwords',
        detail: 'Assume anything viewed on screen while connected was recorded. Change banking and email passwords from a separate phone or computer.',
      },
      {
        id: 'ra-4',
        title: 'Run a full antivirus scan or reset the device',
        detail: 'Run Windows Security / macOS malware checks. If the caller had extended unattended access, back up personal files and perform an OS reset.',
      },
    ],
  },
];
