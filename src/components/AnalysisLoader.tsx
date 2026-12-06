import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import type { AnalysisInput } from '../types/scam';

interface AnalysisLoaderProps {
  input: AnalysisInput;
}

interface ScanStage {
  id: string;
  label: string;
  detail: string;
}

export function AnalysisLoader({ input }: AnalysisLoaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeStage, setActiveStage] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);

  const stages = useMemo<ScanStage[]>(() => {
    return [
      {
        id: 'parse',
        label: 'Reading message & sender structure',
        detail: input.sender
          ? `Checking ${input.sender}`
          : 'Extracting claims, requests, and contact details',
      },
      {
        id: 'links',
        label: input.imageBase64
          ? 'Inspecting screenshot & embedded links'
          : 'Auditing URLs & domain authenticity',
        detail: input.url
          ? `Evaluating ${input.url.replace(/^https?:\/\//i, '').slice(0, 42)}`
          : 'Checking for lookalike domains, redirects, and spoofing cues',
      },
      {
        id: 'tactics',
        label: 'Detecting social-engineering tactics',
        detail: 'Identifying urgency pressure, secrecy, and impersonation levers',
      },
      {
        id: 'verdict',
        label: input.useWebVerification
          ? 'Cross-checking web sources & building guidance'
          : 'Calibrating risk verdict & action plan',
        detail: 'Preparing plain-English explanation and safe next steps',
      },
    ];
  }, [input.imageBase64, input.sender, input.url, input.useWebVerification]);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setElapsedMs(elapsed);

      if (elapsed < 1100) {
        setActiveStage(0);
      } else if (elapsed < 2400) {
        setActiveStage(1);
      } else if (elapsed < 4000) {
        setActiveStage(2);
      } else {
        setActiveStage(3);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, []);

  const previewLines = useMemo(() => {
    const raw = [input.sender ? `From: ${input.sender}` : '', input.url || '', input.content || '']
      .filter(Boolean)
      .join('\n')
      .trim();

    if (!raw) {
      return [
        'Inspecting uploaded screenshot image',
        'Reading visible sender details, links, and layout cues',
        'Checking for impersonation and deceptive prompts',
      ];
    }

    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 5)
      .map((line) => (line.length > 96 ? `${line.slice(0, 96)}…` : line));
  }, [input.content, input.sender, input.url]);

  const elapsedSeconds = (elapsedMs / 1000).toFixed(1);

  return (
    <div
      className="rounded-2xl border border-[#E6E4DD] bg-white overflow-hidden"
      role="status"
      aria-live="polite"
      aria-label="Analyzing submission for scam risk"
    >
      {/* Top Terracotta Hairline Progress Sweep */}
      <div className="h-[2px] w-full bg-[#EFECE4] overflow-hidden relative">
        {prefersReducedMotion ? (
          <div className="h-full w-2/3 bg-[#D97757]" />
        ) : (
          <motion.div
            className="h-full w-1/3 bg-[#D97757]"
            initial={{ x: '-100%' }}
            animate={{ x: '350%' }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              ease: [0.4, 0, 0.2, 1],
            }}
          />
        )}
      </div>

      {/* Header Row */}
      <div className="px-6 sm:px-7 pt-6 pb-5 flex items-center justify-between gap-4 border-b border-[#EFECE4]">
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Concentric Terracotta Optical Scanner */}
          <div className="relative h-9 w-9 shrink-0 flex items-center justify-center">
            <svg
              viewBox="0 0 36 36"
              className="h-9 w-9 text-[#E6E4DD]"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="18" cy="18" r="16" stroke="currentColor" strokeWidth="1.25" />
              <circle
                cx="18"
                cy="18"
                r="10"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
            </svg>
            {!prefersReducedMotion && (
              <motion.svg
                viewBox="0 0 36 36"
                className="h-9 w-9 absolute inset-0 text-[#D97757]"
                fill="none"
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
              >
                <path
                  d="M18 2 A16 16 0 0 1 34 18"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </motion.svg>
            )}
            <div className="h-2 w-2 rounded-full bg-[#C2593B] absolute" />
          </div>

          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-[#1F1E1D]">
              Inspecting for scam signals
            </h2>
            <p className="text-xs text-[#6B6860] truncate">{stages[activeStage]?.label}</p>
          </div>
        </div>

        <span className="font-mono text-xs tabular-nums text-[#858178] shrink-0">
          {elapsedSeconds}s
        </span>
      </div>

      {/* Optical Document Scan Stage */}
      <div className="p-6 sm:p-7 border-b border-[#EFECE4]">
        <div className="relative rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-5 overflow-hidden">
          {/* Corner Viewfinder Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-2.5 h-3 w-3 border-t border-l border-[#D97757]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 right-2.5 h-3 w-3 border-t border-r border-[#D97757]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b border-l border-[#D97757]/70"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b border-r border-[#D97757]/70"
          />

          <div className="relative z-10 flex items-start gap-4">
            {input.imageBase64 && input.imageMimeType && (
              <div className="relative h-20 w-20 rounded-lg overflow-hidden border border-[#E6E4DD] shrink-0 bg-white">
                <img
                  src={`data:${input.imageMimeType};base64,${input.imageBase64}`}
                  alt="Screenshot currently being scanned"
                  className="h-full w-full object-cover opacity-85"
                />
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-2">
              {previewLines.map((line, idx) => {
                const isFocusedLine =
                  !prefersReducedMotion && activeStage % previewLines.length === idx;
                return (
                  <motion.div
                    key={idx}
                    animate={{
                      opacity: isFocusedLine ? 1 : 0.45,
                    }}
                    transition={{ duration: 0.35 }}
                    className={`text-xs font-mono leading-relaxed truncate px-2 py-0.5 rounded transition-colors ${
                      isFocusedLine
                        ? 'bg-[#FBF1EC] text-[#1F1E1D]'
                        : 'text-[#5C5952]'
                    }`}
                  >
                    {line}
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Gliding Clay Terracotta Optical Scan Beam */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-20"
              initial={{ y: -24, opacity: 0 }}
              animate={{
                y: [-16, 150, -16],
                opacity: [0.25, 1, 0.25],
              }}
              transition={{
                duration: 2.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            >
              <div className="h-10 w-full bg-gradient-to-b from-transparent via-[#D97757]/10 to-[#D97757]/20" />
              <div className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#D97757] to-transparent" />
            </motion.div>
          )}
        </div>
      </div>

      {/* Stepped Forensic Pipeline List */}
      <div className="px-6 sm:px-7 py-5 divide-y divide-[#EFECE4]">
        {stages.map((stage, idx) => {
          const isCompleted = idx < activeStage;
          const isCurrent = idx === activeStage;
          return (
            <div key={stage.id} className="py-3 first:pt-1 last:pb-1 flex items-start gap-3.5">
              <div className="mt-0.5 h-5 w-5 shrink-0 flex items-center justify-center">
                {isCompleted ? (
                  <motion.span
                    initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="h-4 w-4 rounded-full bg-[#C2593B] text-white flex items-center justify-center"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={2.75} aria-hidden="true" />
                  </motion.span>
                ) : isCurrent ? (
                  <span className="relative h-4 w-4 flex items-center justify-center">
                    {!prefersReducedMotion && (
                      <motion.span
                        className="absolute inset-0 rounded-full border border-[#D97757]"
                        initial={{ scale: 0.7, opacity: 0.85 }}
                        animate={{ scale: 1.55, opacity: 0 }}
                        transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }}
                      />
                    )}
                    <span className="h-2 w-2 rounded-full bg-[#D97757]" />
                  </span>
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D4D0C5]" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div
                  className={`text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'text-[#1F1E1D]'
                      : isCompleted
                        ? 'text-[#5C5952]'
                        : 'text-[#858178]'
                  }`}
                >
                  {stage.label}
                </div>
                <div
                  className={`text-[11px] leading-relaxed mt-0.5 transition-colors ${
                    isCurrent ? 'text-[#5C5952]' : 'text-[#858178]'
                  }`}
                >
                  {stage.detail}
                </div>
              </div>

              <span className="font-mono text-[11px] tabular-nums text-[#858178] shrink-0">
                0{idx + 1}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
