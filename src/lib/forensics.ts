import type { ArtifactSummary, SeverityLevel, UrlInspection } from '../types/scam.ts';

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'ow.ly',
  'is.gd',
  'rb.gy',
  'cutt.ly',
  'buff.ly',
  'shorturl.at',
  'tiny.cc',
  'rebrand.ly',
  'lnkd.in',
  's.id',
  'linktr.ee',
]);

const HIGH_ABUSE_TLDS = new Set([
  'xyz',
  'top',
  'vip',
  'icu',
  'click',
  'work',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'buzz',
  'monster',
  'rest',
  'fit',
  'loan',
  'support',
  'shop',
  'info',
  'cc',
  'pw',
]);

const COMMON_IMPERSONATED_BRANDS = [
  { name: 'paypal', official: 'paypal.com' },
  { name: 'apple', official: 'apple.com' },
  { name: 'icloud', official: 'icloud.com' },
  { name: 'amazon', official: 'amazon.com' },
  { name: 'microsoft', official: 'microsoft.com' },
  { name: 'office365', official: 'microsoft.com' },
  { name: 'outlook', official: 'outlook.com' },
  { name: 'google', official: 'google.com' },
  { name: 'usps', official: 'usps.com' },
  { name: 'fedex', official: 'fedex.com' },
  { name: 'ups', official: 'ups.com' },
  { name: 'dhl', official: 'dhl.com' },
  { name: 'chase', official: 'chase.com' },
  { name: 'wellsfargo', official: 'wellsfargo.com' },
  { name: 'bankofamerica', official: 'bankofamerica.com' },
  { name: 'citibank', official: 'citi.com' },
  { name: 'netflix', official: 'netflix.com' },
  { name: 'coinbase', official: 'coinbase.com' },
  { name: 'binance', official: 'binance.com' },
  { name: 'irs', official: 'irs.gov' },
  { name: 'docusign', official: 'docusign.com' },
  { name: 'dropbox', official: 'dropbox.com' },
  { name: 'whatsapp', official: 'whatsapp.com' },
  { name: 'meta', official: 'meta.com' },
  { name: 'instagram', official: 'instagram.com' },
];

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'aol.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'mail.com',
  'yandex.com',
  'gmx.com',
]);

function normalizeCandidateUrl(raw: string): string {
  const cleaned = raw.trim().replace(/[),.;!?]+$/, '');
  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  return `https://${cleaned}`;
}

function getBaseDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return hostname.toLowerCase();
  const secondLevelCountry = new Set(['co', 'com', 'org', 'gov', 'ac', 'net']);
  if (
    parts.length >= 3 &&
    parts[parts.length - 1].length === 2 &&
    secondLevelCountry.has(parts[parts.length - 2])
  ) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function inspectSingleUrl(raw: string): UrlInspection | null {
  try {
    const normalized = normalizeCandidateUrl(raw);
    const parsed = new URL(normalized);
    const hostname = parsed.hostname.toLowerCase();
    const baseDomain = getBaseDomain(hostname);
    const tld = hostname.split('.').pop() || '';
    const flags: string[] = [];
    let severityScore = 0;

    if (parsed.protocol === 'http:') {
      flags.push('Uses unencrypted HTTP instead of HTTPS');
      severityScore += 1;
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(':')) {
      flags.push('Uses a raw IP address instead of a registered domain name');
      severityScore += 3;
    }

    if (hostname.includes('xn--')) {
      flags.push('Contains Punycode (xn--) characters often used in lookalike domain spoofing');
      severityScore += 3;
    }

    if (raw.includes('@')) {
      flags.push('Contains "@" symbol in URL, a technique used to obscure the true destination host');
      severityScore += 3;
    }

    if (URL_SHORTENERS.has(hostname) || URL_SHORTENERS.has(baseDomain)) {
      flags.push('Uses a link shortener that hides the true destination website');
      severityScore += 2;
    }

    if (HIGH_ABUSE_TLDS.has(tld)) {
      flags.push(`Uses top-level domain .${tld}, which is frequently abused in phishing campaigns`);
      severityScore += 1;
    }

    const subdomainCount = hostname.split('.').length - baseDomain.split('.').length;
    if (subdomainCount >= 2) {
      flags.push(`Uses ${subdomainCount} nested subdomains (${hostname}), which can mask the real root domain (${baseDomain})`);
      severityScore += 2;
    }

    const hyphenCount = (hostname.match(/-/g) || []).length;
    if (hyphenCount >= 2) {
      flags.push('Hostname contains multiple hyphens typical of lookalike or disposable scam domains');
      severityScore += 1;
    }

    const fullLower = `${hostname}${parsed.pathname}`.toLowerCase();
    for (const brand of COMMON_IMPERSONATED_BRANDS) {
      const mentionsBrandInHost = hostname.includes(brand.name);
      const isOfficial = baseDomain === brand.official || hostname.endsWith(`.${brand.official}`);
      if (mentionsBrandInHost && !isOfficial) {
        flags.push(
          `References "${brand.name}" in hostname, but the actual root domain is "${baseDomain}" rather than "${brand.official}"`
        );
        severityScore += 3;
        break;
      }
    }

    if (
      /(verify|secure|update|login|signin|account|suspend|wallet|refund|claim|billing|confirm|unlock)/i.test(
        hostname
      ) &&
      !COMMON_IMPERSONATED_BRANDS.some(
        (b) => baseDomain === b.official || hostname.endsWith(`.${b.official}`)
      )
    ) {
      flags.push('Domain name includes urgency or account-verification keywords commonly used in phishing URLs');
      severityScore += 2;
    }

    if (
      fullLower.includes('.exe') ||
      fullLower.includes('.apk') ||
      fullLower.includes('.zip') ||
      fullLower.includes('.dmg')
    ) {
      flags.push('Link appears to point directly to a downloadable executable or archive');
      severityScore += 2;
    }

    const riskLevel: SeverityLevel =
      severityScore >= 3 ? 'high' : severityScore >= 1 ? 'medium' : 'low';

    return {
      raw,
      hostname,
      protocol: parsed.protocol.replace(':', ''),
      flags,
      riskLevel,
    };
  } catch {
    return null;
  }
}

export function inspectArtifacts(content: string, explicitUrl: string, sender: string): ArtifactSummary {
  const combinedText = [explicitUrl, content, sender].filter(Boolean).join('\n');

  const urlRegex =
    /(?:https?:\/\/[^\s<>"'`]+)|(?:\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|gov|edu|io|co|xyz|top|vip|icu|click|work|support|info|shop|tk|ml|ga|cf|gq|ly|me|cc|tv|us|uk|ca|au|de|fr|in|app|dev|site|online|store|live|link|page)(?:\/[^\s<>"'`]*)?)/gi;

  const emailRegex = /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi;
  const phoneRegex = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g;

  const emails = Array.from(
    new Set((combinedText.match(emailRegex) || []).map((e) => e.toLowerCase()))
  );

  const emailDomains = new Set(emails.map((e) => e.split('@')[1]));

  const rawUrls = new Set<string>();
  if (explicitUrl.trim()) {
    rawUrls.add(explicitUrl.trim());
  }
  const matchedUrls = combinedText.match(urlRegex) || [];
  for (const match of matchedUrls) {
    const cleaned = match.replace(/[),.;!?]+$/, '');
    // Skip bare email domain matches
    if (emailDomains.has(cleaned.toLowerCase()) && !/^https?:\/\//i.test(cleaned)) {
      continue;
    }
    rawUrls.add(cleaned);
  }

  const urls: UrlInspection[] = [];
  const seenHostsAndPaths = new Set<string>();
  for (const raw of rawUrls) {
    const inspected = inspectSingleUrl(raw);
    if (inspected) {
      const dedupeKey = `${inspected.hostname}|${inspected.raw.toLowerCase()}`;
      if (!seenHostsAndPaths.has(dedupeKey)) {
        seenHostsAndPaths.add(dedupeKey);
        urls.push(inspected);
      }
    }
  }

  const phones = Array.from(new Set((combinedText.match(phoneRegex) || []).map((p) => p.trim())));

  const senderFlags: string[] = [];
  const senderLower = sender.trim().toLowerCase();
  const contentLower = content.toLowerCase();

  if (senderLower) {
    const senderEmailMatch = senderLower.match(/[a-z0-9._%+-]+@([a-z0-9.-]+\.[a-z]{2,})/);
    if (senderEmailMatch) {
      const senderDomain = senderEmailMatch[1];
      const baseSenderDomain = getBaseDomain(senderDomain);

      if (FREE_WEBMAIL_DOMAINS.has(baseSenderDomain)) {
        const claimsOrg = COMMON_IMPERSONATED_BRANDS.find(
          (b) => contentLower.includes(b.name) || senderLower.includes(b.name)
        );
        if (claimsOrg && baseSenderDomain !== claimsOrg.official) {
          senderFlags.push(
            `Sender uses a free webmail address (${baseSenderDomain}) while referencing "${claimsOrg.name}" (official domain: ${claimsOrg.official})`
          );
        }
      }

      for (const brand of COMMON_IMPERSONATED_BRANDS) {
        if (
          (senderLower.includes(brand.name) || contentLower.includes(brand.name)) &&
          baseSenderDomain !== brand.official &&
          !FREE_WEBMAIL_DOMAINS.has(baseSenderDomain)
        ) {
          senderFlags.push(
            `Sender domain "${baseSenderDomain}" does not match the official "${brand.name}" domain (${brand.official})`
          );
          break;
        }
      }

      const senderTld = senderDomain.split('.').pop() || '';
      if (HIGH_ABUSE_TLDS.has(senderTld)) {
        senderFlags.push(`Sender domain uses .${senderTld}, a top-level domain frequently seen in unsolicited campaigns`);
      }
    }
  }

  return {
    urls: urls.slice(0, 8),
    emails: emails.slice(0, 8),
    phones: phones.slice(0, 6),
    senderFlags,
  };
}
