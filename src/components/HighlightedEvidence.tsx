import { useMemo, useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import type { HighlightedSegment } from '../types/scam';

interface HighlightedEvidenceProps {
  content: string;
  segments: HighlightedSegment[];
}

interface TextChunk {
  text: string;
  segment?: HighlightedSegment;
  index: number;
}

export function HighlightedEvidence({ content, segments }: HighlightedEvidenceProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(segments.length > 0 ? 0 : null);

  const chunks = useMemo<TextChunk[]>(() => {
    if (!content || segments.length === 0) {
      return [{ text: content, index: -1 }];
    }

    const lowerContent = content.toLowerCase();
    const matches: Array<{ start: number; end: number; segment: HighlightedSegment; segIdx: number }> = [];

    segments.forEach((segment, segIdx) => {
      const needle = segment.quote.trim().toLowerCase();
      if (!needle) return;
      const start = lowerContent.indexOf(needle);
      if (start !== -1) {
        matches.push({
          start,
          end: start + needle.length,
          segment,
          segIdx,
        });
      }
    });

    matches.sort((a, b) => a.start - b.start || b.end - a.end);

    const nonOverlapping: typeof matches = [];
    let cursor = 0;
    for (const m of matches) {
      if (m.start >= cursor) {
        nonOverlapping.push(m);
        cursor = m.end;
      }
    }

    if (nonOverlapping.length === 0) {
      return [{ text: content, index: -1 }];
    }

    const result: TextChunk[] = [];
    let pos = 0;
    for (const m of nonOverlapping) {
      if (m.start > pos) {
        result.push({ text: content.slice(pos, m.start), index: -1 });
      }
      result.push({
        text: content.slice(m.start, m.end),
        segment: m.segment,
        index: m.segIdx,
      });
      pos = m.end;
    }
    if (pos < content.length) {
      result.push({ text: content.slice(pos), index: -1 });
    }
    return result;
  }, [content, segments]);

  const activeSegment =
    activeIndex !== null && segments[activeIndex] ? segments[activeIndex] : null;

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-sm font-semibold text-[#1F1E1D]">Annotated Message</h3>
        <span className="text-xs text-[#6B6860]">
          {segments.length > 0
            ? `Select a highlighted phrase (${segments.length} flagged)`
            : 'No deceptive phrases flagged in message text'}
        </span>
      </div>

      <div className="rounded-xl bg-[#FAF9F5] border border-[#E6E4DD] p-4 text-sm leading-7 text-[#1F1E1D] whitespace-pre-wrap break-words font-sans">
        {chunks.map((chunk, i) => {
          if (!chunk.segment) {
            return <span key={i}>{chunk.text}</span>;
          }
          const isSelected = activeIndex === chunk.index;
          const isHigh = chunk.segment.severity === 'high';
          return (
            <button
              key={i}
              type="button"
              onClick={() => setActiveIndex(chunk.index)}
              className={`inline text-left rounded px-1 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#C2593B] ${
                isHigh
                  ? isSelected
                    ? 'bg-red-100 text-red-950 underline decoration-red-600 decoration-2 underline-offset-2'
                    : 'bg-red-50 text-red-900 underline decoration-red-400 decoration-2 underline-offset-2 hover:bg-red-100'
                  : isSelected
                    ? 'bg-amber-100 text-amber-950 underline decoration-amber-600 decoration-2 underline-offset-2'
                    : 'bg-amber-50 text-amber-900 underline decoration-amber-400 decoration-2 underline-offset-2 hover:bg-amber-100'
              }`}
            >
              {chunk.text}
            </button>
          );
        })}
      </div>

      {activeSegment && (
        <div className="pt-1 flex items-start gap-3">
          {activeSegment.severity === 'high' ? (
            <AlertTriangle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#1F1E1D]">{activeSegment.tactic}</span>
              <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
              <span
                className={
                  activeSegment.severity === 'high'
                    ? 'font-medium text-red-700'
                    : 'font-medium text-amber-700'
                }
              >
                {activeSegment.severity === 'high' ? 'High risk indicator' : 'Moderate risk indicator'}
              </span>
            </div>
            <p className="text-sm text-[#5C5952] leading-relaxed">{activeSegment.explanation}</p>
          </div>
        </div>
      )}
    </div>
  );
}
