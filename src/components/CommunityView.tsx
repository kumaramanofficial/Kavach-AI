import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Flag, Plus, Search, ThumbsUp, X } from 'lucide-react';
import type { AnalysisInput, ChannelType } from '../types/scam';
import { INITIAL_COMMUNITY_SCAMS } from '../data/communityAndProtection';
import type { CommunityScamReport } from '../data/communityAndProtection';

interface CommunityViewProps {
  onInspectScam: (nextInput: AnalysisInput) => void;
}

const REPORTS_STORAGE_KEY = 'safesignal_community_reports_v1';
const LEGACY_REPORTS_KEY = 'verity_community_reports_v1';
const VOTES_STORAGE_KEY = 'safesignal_community_votes_v1';
const LEGACY_VOTES_KEY = 'verity_community_votes_v1';

const CHANNEL_LABELS: Record<Exclude<ChannelType, 'auto'>, string> = {
  email: 'Email',
  sms: 'Text / SMS',
  website: 'Website',
  offer: 'Offer',
  social: 'Social DM',
};

const CHANNEL_FILTERS: Array<{ id: 'all' | Exclude<ChannelType, 'auto'>; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'sms', label: 'Text / SMS' },
  { id: 'email', label: 'Email' },
  { id: 'website', label: 'Website' },
  { id: 'offer', label: 'Offer' },
  { id: 'social', label: 'Social DM' },
];

function loadCustomReports(): CommunityScamReport[] {
  try {
    const raw =
      localStorage.getItem(REPORTS_STORAGE_KEY) || localStorage.getItem(LEGACY_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CommunityScamReport[]) : [];
  } catch {
    return [];
  }
}

function loadUserVotes(): Record<string, boolean> {
  try {
    const raw =
      localStorage.getItem(VOTES_STORAGE_KEY) || localStorage.getItem(LEGACY_VOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function CommunityView({ onInspectScam }: CommunityViewProps) {
  const [customReports, setCustomReports] = useState<CommunityScamReport[]>(() =>
    loadCustomReports()
  );
  const [votes, setVotes] = useState<Record<string, boolean>>(() => loadUserVotes());

  const [query, setQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | Exclude<ChannelType, 'auto'>>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'recent'>('popular');

  const [showReportForm, setShowReportForm] = useState(false);
  const [reportTitle, setReportTitle] = useState('');
  const [reportChannel, setReportChannel] = useState<Exclude<ChannelType, 'auto'>>('sms');
  const [reportBrand, setReportBrand] = useState('');
  const [reportSnippet, setReportSnippet] = useState('');
  const [reportUrl, setReportUrl] = useState('');
  const [reportRedFlag, setReportRedFlag] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(customReports));
    } catch {
      // Ignore quota errors
    }
  }, [customReports]);

  useEffect(() => {
    try {
      localStorage.setItem(VOTES_STORAGE_KEY, JSON.stringify(votes));
    } catch {
      // Ignore quota errors
    }
  }, [votes]);

  const allReports = useMemo(() => {
    return [...customReports, ...INITIAL_COMMUNITY_SCAMS].map((item) => ({
      ...item,
      effectiveCount: item.reportedCount + (votes[item.id] ? 1 : 0),
    }));
  }, [customReports, votes]);

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allReports.filter((item) => {
      if (channelFilter !== 'all' && item.channel !== channelFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.impersonatedEntity.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.sampleMessage.toLowerCase().includes(q) ||
        item.redFlags.some((f) => f.toLowerCase().includes(q))
      );
    });

    if (sortBy === 'popular') {
      return [...list].sort((a, b) => b.effectiveCount - a.effectiveCount);
    }
    return [...list].sort((a, b) => b.createdAt - a.createdAt);
  }, [allReports, channelFilter, query, sortBy]);

  const totalSightings = useMemo(
    () => allReports.reduce((sum, item) => sum + item.effectiveCount, 0),
    [allReports]
  );

  const toggleVote = (id: string) => {
    setVotes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!reportTitle.trim() || !reportSnippet.trim()) {
      setFormError('Please provide both a short title and a redacted example of the scam.');
      return;
    }

    const newReport: CommunityScamReport = {
      id: `user-${Date.now()}`,
      title: reportTitle.trim(),
      channel: reportChannel,
      impersonatedEntity: reportBrand.trim() || 'Unverified Sender',
      trendStatus: 'High Activity',
      reportedCount: 1,
      updatedLabel: 'Reported just now',
      createdAt: Date.now(),
      summary:
        reportRedFlag.trim() ||
        'Community-submitted sighting shared to help others recognize this tactic.',
      sampleMessage: reportSnippet.trim(),
      sampleUrl: reportUrl.trim(),
      sampleSender: '',
      redFlags: reportRedFlag.trim()
        ? [reportRedFlag.trim()]
        : ['Unsolicited outreach matching community-reported fraud indicators'],
      userSubmitted: true,
    };

    setCustomReports((prev) => [newReport, ...prev]);
    setVotes((prev) => ({ ...prev, [newReport.id]: true }));
    setReportTitle('');
    setReportBrand('');
    setReportSnippet('');
    setReportUrl('');
    setReportRedFlag('');
    setShowReportForm(false);
    setSortBy('recent');
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#E6E4DD] pb-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-[-0.025em] text-[#1F1E1D]">
            Popular Scams in the Community
          </h1>
          <p className="text-sm sm:text-base text-[#5C5952] leading-relaxed">
            Active phishing messages, fake storefronts, and social-engineering tactics people are
            encountering right now. Confirm sightings you have seen or inspect any example live.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6860] font-mono tabular-nums pt-1">
            <span>{allReports.length} tracked campaigns</span>
            <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
            <span>{totalSightings.toLocaleString()} community sightings</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowReportForm((open) => !open)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2593B] rounded-full hover:bg-[#AC4C31] transition-colors whitespace-nowrap shrink-0"
        >
          {showReportForm ? (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Report a Scam
            </>
          )}
        </button>
      </div>

      {/* Inline Community Report Form */}
      {showReportForm && (
        <form
          onSubmit={handleReportSubmit}
          className="rounded-2xl border border-[#E6E4DD] bg-white p-6 sm:p-7 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="text-base font-semibold tracking-tight text-[#1F1E1D]">
              Share a Scam Sighting
            </h2>
            <p className="text-xs text-[#6B6860]">
              Remove personal names, phone numbers, or account numbers before submitting. Your
              report appears immediately in the community feed.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="report-title" className="block text-xs font-medium text-[#5C5952]">
                Scam headline
              </label>
              <input
                id="report-title"
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder='e.g. "Fake customs fee text claiming to be DHL"'
                className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2 text-sm text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-channel" className="block text-xs font-medium text-[#5C5952]">
                Channel
              </label>
              <select
                id="report-channel"
                value={reportChannel}
                onChange={(e) =>
                  setReportChannel(e.target.value as Exclude<ChannelType, 'auto'>)
                }
                className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-2 text-sm text-[#1F1E1D] focus:border-[#D97757] focus:bg-white focus:outline-none"
              >
                <option value="sms">Text / SMS</option>
                <option value="email">Email</option>
                <option value="website">Website</option>
                <option value="offer">Offer</option>
                <option value="social">Social DM</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="report-brand" className="block text-xs font-medium text-[#5C5952]">
                Impersonated brand or role <span className="text-[#858178]">(optional)</span>
              </label>
              <input
                id="report-brand"
                type="text"
                value={reportBrand}
                onChange={(e) => setReportBrand(e.target.value)}
                placeholder="e.g. DHL, Bank Support, HR Recruiter"
                className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2 text-xs text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-url" className="block text-xs font-medium text-[#5C5952]">
                Suspicious link <span className="text-[#858178]">(optional)</span>
              </label>
              <input
                id="report-url"
                type="text"
                value={reportUrl}
                onChange={(e) => setReportUrl(e.target.value)}
                placeholder="https://example-fake-link.top/..."
                className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2 text-xs font-mono text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-snippet" className="block text-xs font-medium text-[#5C5952]">
              Redacted message or offer wording
            </label>
            <textarea
              id="report-snippet"
              rows={3}
              value={reportSnippet}
              onChange={(e) => setReportSnippet(e.target.value)}
              placeholder="Paste the suspicious wording (with any personal info removed)…"
              className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-sm text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:bg-white focus:outline-none resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-flag" className="block text-xs font-medium text-[#5C5952]">
              Main warning sign you noticed <span className="text-[#858178]">(optional)</span>
            </label>
            <input
              id="report-flag"
              type="text"
              value={reportRedFlag}
              onChange={(e) => setReportRedFlag(e.target.value)}
              placeholder="e.g. Asked for a small redelivery fee from an unfamiliar overseas number"
              className="w-full rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2 text-xs text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:bg-white focus:outline-none"
            />
          </div>

          {formError && <p className="text-xs text-red-700">{formError}</p>}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowReportForm(false)}
              className="px-4 py-2 text-xs font-medium text-[#5C5952] hover:text-[#1F1E1D] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#C2593B] rounded-full hover:bg-[#AC4C31] transition-colors"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Publish Sighting
            </button>
          </div>
        </form>
      )}

      {/* Search, Channel Filter & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search
            className="h-4 w-4 text-[#858178] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search popular scams or brands…"
            className="w-full rounded-full border border-[#E6E4DD] bg-white pl-10 pr-4 py-2 text-xs text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 overflow-x-auto">
            {CHANNEL_FILTERS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChannelFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
                  channelFilter === tab.id
                    ? 'bg-[#1F1E1D] text-white'
                    : 'text-[#6B6860] hover:text-[#1F1E1D] hover:bg-[#EFECE4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="hidden sm:inline text-[#DEDBD2]" aria-hidden="true">
            |
          </span>

          <div className="flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setSortBy('popular')}
              className={`px-2.5 py-1 rounded-full transition-colors whitespace-nowrap ${
                sortBy === 'popular'
                  ? 'font-semibold text-[#1F1E1D] underline decoration-[#D97757] decoration-2 underline-offset-4'
                  : 'text-[#6B6860] hover:text-[#1F1E1D]'
              }`}
            >
              Most Reported
            </button>
            <button
              type="button"
              onClick={() => setSortBy('recent')}
              className={`px-2.5 py-1 rounded-full transition-colors whitespace-nowrap ${
                sortBy === 'recent'
                  ? 'font-semibold text-[#1F1E1D] underline decoration-[#D97757] decoration-2 underline-offset-4'
                  : 'text-[#6B6860] hover:text-[#1F1E1D]'
              }`}
            >
              Latest
            </button>
          </div>
        </div>
      </div>

      {/* Popular Scams Editorial List */}
      {filteredReports.length === 0 ? (
        <div className="py-14 text-center text-sm text-[#6B6860] border-t border-[#E6E4DD]">
          No community scam reports matched your search.
        </div>
      ) : (
        <div className="divide-y divide-[#E6E4DD] border-t border-b border-[#E6E4DD]">
          {filteredReports.map((scam, idx) => {
            const hasVoted = Boolean(votes[scam.id]);
            return (
              <article key={scam.id} className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B6860]">
                    <span className="font-mono tabular-nums text-[#C2593B]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                    <span className="font-medium text-[#1F1E1D]">
                      {CHANNEL_LABELS[scam.channel]}
                    </span>
                    <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                    <span>{scam.impersonatedEntity}</span>
                    <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                    <span
                      className={
                        scam.trendStatus === 'Surging'
                          ? 'font-semibold text-red-700'
                          : scam.trendStatus === 'High Activity'
                            ? 'font-semibold text-amber-700'
                            : 'text-[#6B6860]'
                      }
                    >
                      {scam.trendStatus}
                    </span>
                    <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                    <span>{scam.updatedLabel}</span>
                    {scam.userSubmitted && (
                      <>
                        <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                        <span className="text-[#C2593B] font-medium">Your report</span>
                      </>
                    )}
                  </div>

                  <h2 className="text-xl font-semibold tracking-tight text-[#1F1E1D]">
                    {scam.title}
                  </h2>
                  <p className="text-sm text-[#5C5952] leading-relaxed">{scam.summary}</p>

                  <ul className="space-y-1.5 text-xs text-[#5C5952] leading-relaxed list-disc pl-4 pt-1">
                    {scam.redFlags.map((flag, fIdx) => (
                      <li key={fIdx}>{flag}</li>
                    ))}
                  </ul>

                  <div className="pt-3 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => toggleVote(scam.id)}
                      aria-pressed={hasVoted}
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap ${
                        hasVoted
                          ? 'border-[#C2593B] bg-[#C2593B] text-white'
                          : 'border-[#E6E4DD] bg-white text-[#5C5952] hover:border-[#D97757] hover:text-[#1F1E1D]'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{hasVoted ? 'Confirmed sighting' : 'I saw this too'}</span>
                      <span className="font-mono tabular-nums opacity-85">
                        {scam.effectiveCount.toLocaleString()}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onInspectScam({
                          channel: scam.channel,
                          content: scam.sampleMessage,
                          url: scam.sampleUrl,
                          sender: scam.sampleSender,
                          context: `Saw a message matching the community report: ${scam.title}`,
                          useWebVerification: false,
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2593B] hover:text-[#AC4C31] transition-colors whitespace-nowrap"
                    >
                      Test in AI Inspector
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="rounded-xl bg-white border border-[#E6E4DD] p-4 space-y-2.5 h-full flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#858178]">
                        <span className="font-medium text-[#6B6860]">Typical scam wording</span>
                        {scam.sampleSender && (
                          <span className="font-mono truncate max-w-[180px]">
                            {scam.sampleSender}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-mono leading-relaxed text-[#5C5952] whitespace-pre-wrap break-words">
                        &ldquo;{scam.sampleMessage}&rdquo;
                      </p>
                    </div>
                    {scam.sampleUrl && (
                      <div className="pt-2 border-t border-[#EFECE4] text-[11px] font-mono text-[#6B6860] break-all">
                        Example link: {scam.sampleUrl}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
