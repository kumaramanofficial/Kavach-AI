import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { SCAM_PATTERNS } from '../data/scamData';

interface ScamLibraryViewProps {
  onLoadSample: (sampleId: string) => void;
  embedded?: boolean;
}

export function ScamLibraryView({ onLoadSample, embedded = false }: ScamLibraryViewProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SCAM_PATTERNS;
    return SCAM_PATTERNS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.channel.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.redFlags.some((flag) => flag.toLowerCase().includes(q))
    );
  }, [query]);

  return (
    <div className="space-y-8">
      <div
        className={`flex flex-wrap items-end justify-between gap-6 ${
          embedded ? '' : 'border-b border-[#E6E4DD] pb-6'
        }`}
      >
        {embedded ? (
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-xl font-semibold tracking-tight text-[#1F1E1D]">
              Anatomy of Common Digital Scams
            </h2>
            <p className="text-sm text-[#5C5952]">
              Review how major fraud schemes operate and load a realistic example into the
              Inspector.
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-[-0.025em] text-[#1F1E1D]">
              Scam Patterns
            </h1>
            <p className="text-sm sm:text-base text-[#5C5952] leading-relaxed">
              How modern phishing, fake storefronts, and social-engineering attempts work—plus a
              live example you can inspect for each tactic.
            </p>
          </div>
        )}

        <div className="relative w-full sm:w-72">
          <Search
            className="h-4 w-4 text-[#858178] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter patterns or warning signs…"
            className="w-full rounded-full border border-[#E6E4DD] bg-white pl-10 pr-4 py-2 text-xs text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-14 text-center text-sm text-[#6B6860]">
          No scam patterns matched &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-12">
          {filtered.map((pattern, idx) => (
            <article
              key={pattern.id}
              className="flex flex-col justify-between pb-10 border-b border-[#E6E4DD] space-y-5"
            >
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-[#858178]">
                    <span className="font-mono tabular-nums text-[#C2593B]">0{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#1F1E1D] font-medium">{pattern.channel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Prevalence: {pattern.prevalence}</span>
                  </div>
                  <h2 className="text-xl font-semibold tracking-tight text-[#1F1E1D]">
                    {pattern.title}
                  </h2>
                  <p className="text-sm text-[#5C5952] leading-relaxed">{pattern.summary}</p>
                </div>

                <p className="text-xs text-[#6B6860] leading-relaxed">{pattern.howItWorks}</p>

                <div className="space-y-2 pt-1">
                  <h3 className="text-xs font-semibold text-[#1F1E1D]">Key warning signs</h3>
                  <ul className="space-y-1.5 text-xs text-[#5C5952] leading-relaxed list-disc pl-4">
                    {pattern.redFlags.map((flag, fIdx) => (
                      <li key={fIdx}>{flag}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-[#EFECE4] space-y-3">
                <p className="text-xs text-[#5C5952] leading-relaxed">
                  <span className="font-semibold text-[#1F1E1D]">Rule of thumb: </span>
                  {pattern.defenseRule}
                </p>
                <button
                  type="button"
                  onClick={() => onLoadSample(pattern.sampleId)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2593B] hover:text-[#AC4C31] transition-colors whitespace-nowrap"
                >
                  Inspect realistic example
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
