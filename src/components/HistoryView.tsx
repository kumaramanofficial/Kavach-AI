import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { SavedAssessment, VerdictType } from '../types/scam';

interface HistoryViewProps {
  items: SavedAssessment[];
  onOpen: (item: SavedAssessment) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onStartNew: () => void;
}

const VERDICT_DISPLAY: Record<
  VerdictType,
  { label: string; color: string; icon: typeof AlertOctagon }
> = {
  likely_scam: { label: 'Likely Scam', color: 'text-red-700', icon: AlertOctagon },
  suspicious: { label: 'Suspicious', color: 'text-amber-700', icon: AlertTriangle },
  likely_safe: { label: 'Likely Safe', color: 'text-emerald-700', icon: ShieldCheck },
};

const CHANNEL_LABELS: Record<string, string> = {
  email: 'Email',
  sms: 'Text / SMS',
  website: 'Website',
  offer: 'Offer',
  social: 'Social DM',
};

function formatTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  } catch {
    return iso;
  }
}

export function HistoryView({
  items,
  onOpen,
  onDelete,
  onClearAll,
  onStartNew,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<'all' | VerdictType>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (verdictFilter !== 'all' && item.assessment.verdict !== verdictFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.assessment.scamCategory.toLowerCase().includes(q) ||
        item.assessment.impersonatedEntity.toLowerCase().includes(q) ||
        item.input.content.toLowerCase().includes(q) ||
        item.input.url.toLowerCase().includes(q) ||
        item.input.sender.toLowerCase().includes(q)
      );
    });
  }, [items, query, verdictFilter]);

  const counts = useMemo(() => {
    return {
      total: items.length,
      scam: items.filter((i) => i.assessment.verdict === 'likely_scam').length,
      suspicious: items.filter((i) => i.assessment.verdict === 'suspicious').length,
      safe: items.filter((i) => i.assessment.verdict === 'likely_safe').length,
    };
  }, [items]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6E4DD] pb-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-[-0.025em] text-[#1F1E1D]">
            Assessment History
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6860] font-mono tabular-nums">
            <span>{counts.total} saved</span>
            <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
            <span className="text-red-700">{counts.scam} likely scams</span>
            <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
            <span className="text-amber-700">{counts.suspicious} suspicious</span>
            <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
            <span className="text-emerald-700">{counts.safe} likely safe</span>
          </div>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-[#858178] hover:text-red-700 transition-colors"
          >
            Clear local history
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-16 text-center space-y-4">
          <h2 className="text-lg font-semibold text-[#1F1E1D]">No saved assessments yet</h2>
          <p className="text-sm text-[#5C5952] max-w-md mx-auto leading-relaxed">
            Every email, text message, link, or screenshot you analyze is saved locally in your
            browser so you can revisit the findings anytime.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onStartNew}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#C2593B] rounded-full hover:bg-[#AC4C31] transition-colors"
            >
              Run First Check
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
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
                placeholder="Search domain, sender, or message…"
                className="w-full rounded-full border border-[#E6E4DD] bg-white pl-10 pr-4 py-2 text-xs text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'likely_scam', label: 'Likely Scam' },
                  { id: 'suspicious', label: 'Suspicious' },
                  { id: 'likely_safe', label: 'Likely Safe' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setVerdictFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    verdictFilter === tab.id
                      ? 'bg-[#1F1E1D] text-white'
                      : 'text-[#6B6860] hover:text-[#1F1E1D] hover:bg-[#EFECE4]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6B6860] border-t border-[#E6E4DD]">
              No assessments match your current search or filter.
            </div>
          ) : (
            <div className="overflow-x-auto border-t border-b border-[#E6E4DD]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6E4DD] text-[11px] font-medium text-[#858178]">
                    <th className="py-3 pr-4">Assessment</th>
                    <th className="py-3 px-4">Verdict</th>
                    <th className="py-3 px-4">Channel</th>
                    <th className="py-3 px-4 text-right">Risk Score</th>
                    <th className="py-3 px-4 text-right">Analyzed</th>
                    <th className="py-3 pl-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-sm">
                  {filtered.map((item) => {
                    const verdict = VERDICT_DISPLAY[item.assessment.verdict];
                    const VerdictIcon = verdict.icon;
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-white/80 transition-colors group"
                      >
                        <td className="py-4 pr-4 max-w-sm">
                          <button
                            type="button"
                            onClick={() => onOpen(item)}
                            className="text-left block w-full"
                          >
                            <div className="font-semibold text-[#1F1E1D] group-hover:text-[#C2593B] transition-colors truncate">
                              {item.title}
                            </div>
                            <div className="text-xs text-[#6B6860] truncate mt-0.5">
                              {item.assessment.scamCategory}
                              {item.input.sender ? ` · ${item.input.sender}` : ''}
                            </div>
                          </button>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${verdict.color}`}
                          >
                            <VerdictIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {verdict.label}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs text-[#6B6860] whitespace-nowrap">
                          {CHANNEL_LABELS[item.assessment.detectedChannel] ||
                            item.assessment.detectedChannel}
                        </td>
                        <td className="py-4 px-4 text-right font-mono text-xs font-semibold tabular-nums text-[#1F1E1D] whitespace-nowrap">
                          {item.assessment.riskScore}/100
                        </td>
                        <td className="py-4 px-4 text-right font-mono text-xs tabular-nums text-[#858178] whitespace-nowrap">
                          {formatTimestamp(item.assessment.analyzedAt)}
                        </td>
                        <td className="py-4 pl-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpen(item)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#5C5952] bg-white border border-[#E6E4DD] rounded-full hover:border-[#D97757] hover:text-[#1F1E1D] transition-colors"
                            >
                              Open
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(item.id)}
                              aria-label={`Delete assessment ${item.title}`}
                              className="p-1.5 text-[#858178] hover:text-red-700 rounded-full hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
