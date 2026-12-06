import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Globe,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { FollowUpMessage, ScamAssessment } from '../types/scam';
import { HighlightedEvidence } from './HighlightedEvidence';

interface AssessmentReportProps {
  assessment: ScamAssessment;
  originalContent: string;
}

type ReportTab = 'evidence' | 'action' | 'technical' | 'advisor';

const VERDICT_META = {
  likely_scam: {
    label: 'Likely Scam',
    shortAction: 'Do not click links, reply, or send money.',
    icon: AlertOctagon,
    textColor: 'text-red-800',
    surfaceTint: 'bg-[#FDF4F2]',
    barColor: 'bg-red-700',
  },
  suspicious: {
    label: 'Suspicious — Verify First',
    shortAction: 'Pause and verify independently before taking any action.',
    icon: AlertTriangle,
    textColor: 'text-amber-800',
    surfaceTint: 'bg-[#FCF7EB]',
    barColor: 'bg-amber-600',
  },
  likely_safe: {
    label: 'Likely Safe',
    shortAction: 'No major deceptive patterns found, though standard caution always applies.',
    icon: ShieldCheck,
    textColor: 'text-emerald-800',
    surfaceTint: 'bg-[#F2F9F4]',
    barColor: 'bg-emerald-700',
  },
} as const;

const CHANNEL_LABELS: Record<string, string> = {
  email: 'Email',
  sms: 'Text / SMS',
  website: 'Website',
  offer: 'Offer',
  social: 'Social DM',
};

const CATEGORY_LABELS: Record<string, string> = {
  urgency: 'Urgency & Pressure',
  identity: 'Identity & Impersonation',
  technical: 'Link & Technical',
  financial: 'Financial Ask',
  psychology: 'Social Engineering',
  offer: 'Unrealistic Offer',
};

const PRIORITY_LABELS: Record<string, { label: string; color: string }> = {
  immediate: { label: 'Do immediately', color: 'text-red-700' },
  recommended: { label: 'Recommended', color: 'text-amber-700' },
  preventive: { label: 'Preventive', color: 'text-[#6B6860]' },
};

export function AssessmentReport({ assessment, originalContent }: AssessmentReportProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('evidence');
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [expandedScenario, setExpandedScenario] = useState<number>(0);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);

  const [followUps, setFollowUps] = useState<FollowUpMessage[]>([]);
  const [questionInput, setQuestionInput] = useState('');
  const [askingFollowUp, setAskingFollowUp] = useState(false);
  const [followUpError, setFollowUpError] = useState('');

  const meta = VERDICT_META[assessment.verdict];
  const VerdictIcon = meta.icon;

  const toggleStep = (idx: number) => {
    setCompletedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCopySummary = async () => {
    const lines = [
      `Kavach AI Assessment — ${meta.label} (${assessment.riskScore}/100 Risk)`,
      `Category: ${assessment.scamCategory}`,
      assessment.impersonatedEntity && assessment.impersonatedEntity !== 'None detected'
        ? `Impersonated Organization: ${assessment.impersonatedEntity}`
        : '',
      '',
      `Summary: ${assessment.headlineSummary}`,
      '',
      assessment.riskSignals.length > 0
        ? `Key Warning Signs:\n${assessment.riskSignals.map((s) => `- ${s.title}: ${s.explanation}`).join('\n')}`
        : 'No major warning signs detected.',
      '',
      `Recommended Next Steps:\n${assessment.actionPlan.map((a, i) => `${i + 1}. ${a.step}`).join('\n')}`,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyReply = async () => {
    if (!assessment.safeReplyTemplate) return;
    try {
      await navigator.clipboard.writeText(assessment.safeReplyTemplate);
      setCopiedReply(true);
      setTimeout(() => setCopiedReply(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const submitFollowUp = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || askingFollowUp) return;

    setFollowUpError('');
    setAskingFollowUp(true);
    const nextHistory: FollowUpMessage[] = [...followUps, { role: 'user', text: trimmed }];
    setFollowUps(nextHistory);
    setQuestionInput('');

    try {
      const response = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          assessment,
          originalContent,
          history: followUps,
        }),
      });
      const data = (await response.json()) as { answer?: string; error?: string };
      if (!response.ok || !data.answer) {
        throw new Error(data.error || 'Could not get a follow-up answer.');
      }
      setFollowUps([...nextHistory, { role: 'assistant', text: data.answer }]);
    } catch (err) {
      setFollowUpError(err instanceof Error ? err.message : 'Could not get a follow-up answer.');
    } finally {
      setAskingFollowUp(false);
    }
  };

  const starterQuestions =
    assessment.verdict === 'likely_safe'
      ? [
          'What should I double-check before clicking any links in this message?',
          'How can I verify the sender email headers myself?',
          'Could a scammer spoof a message like this?',
        ]
      : [
          'I already clicked the link on my phone—what should I do right now?',
          'How do I officially report this scam and block the sender?',
          'What if someone in my family already replied to a message like this?',
        ];

  const artifactCount =
    assessment.artifacts.urls.length +
    assessment.artifacts.emails.length +
    assessment.artifacts.phones.length +
    assessment.webSources.length;

  return (
    <div className="rounded-2xl border border-[#E6E4DD] bg-white overflow-hidden shadow-[0_1px_4px_rgba(31,30,29,0.03)]">
      {/* Verdict Header */}
      <div className={`p-6 sm:p-7 border-b border-[#E6E4DD] ${meta.surfaceTint}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <VerdictIcon className={`h-5 w-5 shrink-0 ${meta.textColor}`} aria-hidden="true" />
              <h2 className={`text-xl font-semibold tracking-tight ${meta.textColor}`}>
                {meta.label}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B6860]">
              <span className="font-medium text-[#1F1E1D]">{assessment.scamCategory}</span>
              <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
              <span>{CHANNEL_LABELS[assessment.detectedChannel] || assessment.detectedChannel}</span>
              <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
              <span className="capitalize">{assessment.confidence} confidence</span>
              {assessment.impersonatedEntity &&
                assessment.impersonatedEntity.toLowerCase() !== 'none detected' &&
                assessment.impersonatedEntity.toLowerCase() !== 'none' && (
                  <>
                    <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                    <span>Impersonating {assessment.impersonatedEntity}</span>
                  </>
                )}
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#1F1E1D] leading-none">
                {assessment.riskScore}
                <span className="text-sm font-normal text-[#858178]">/100</span>
              </div>
              <div className="text-[11px] text-[#6B6860] mt-1">Risk index</div>
            </div>

            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5C5952] bg-white border border-[#E6E4DD] rounded-full hover:border-[#D97757] hover:text-[#1F1E1D] transition-colors whitespace-nowrap shrink-0"
            >
              {copiedSummary ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#858178]" aria-hidden="true" />
                  Copy Report
                </>
              )}
            </button>
          </div>
        </div>

        {/* Calibrated Risk Meter */}
        <div className="mt-5">
          <div
            className="h-1.5 w-full rounded-full bg-[#E6E4DD] overflow-hidden"
            role="meter"
            aria-label="Scam risk score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={assessment.riskScore}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${meta.barColor}`}
              style={{ width: `${Math.max(4, assessment.riskScore)}%` }}
            />
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#1F1E1D]">{assessment.headlineSummary}</p>

        {assessment.officialChannel && (
          <div className="mt-4 pt-3.5 border-t border-[#E6E4DD]/80 flex items-start gap-2.5 text-xs text-[#5C5952]">
            <ShieldAlert className="h-4 w-4 text-[#C2593B] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-semibold text-[#1F1E1D]">Safe verification path: </span>
              <span>{assessment.officialChannel}</span>
            </div>
          </div>
        )}
      </div>

      {/* Section Tabs */}
      <div className="border-b border-[#E6E4DD] px-6 sm:px-7 bg-white overflow-x-auto">
        <div className="flex items-center gap-7" role="tablist" aria-label="Assessment sections">
          {(
            [
              { id: 'evidence', label: `Why It's Risky (${assessment.riskSignals.length})` },
              { id: 'action', label: `Action Plan (${assessment.actionPlan.length})` },
              { id: 'technical', label: `Links & Check (${artifactCount})` },
              { id: 'advisor', label: 'Ask Advisor' },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#D97757] text-[#1F1E1D] font-semibold'
                    : 'border-transparent text-[#6B6860] hover:text-[#1F1E1D]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panels */}
      <div className="p-6 sm:p-7">
        {activeTab === 'evidence' && (
          <div className="space-y-8">
            {originalContent && (
              <HighlightedEvidence
                content={originalContent}
                segments={assessment.highlightedSegments}
              />
            )}

            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-sm font-semibold text-[#1F1E1D]">Detected Risk Indicators</h3>
                <span className="text-xs font-mono tabular-nums text-[#858178]">
                  {assessment.riskSignals.length}{' '}
                  {assessment.riskSignals.length === 1 ? 'signal' : 'signals'}
                </span>
              </div>

              {assessment.riskSignals.length === 0 ? (
                <p className="text-sm text-[#5C5952] py-3 border-t border-[#EFECE4]">
                  No concrete scam or manipulation indicators were detected in this submission.
                </p>
              ) : (
                <div className="divide-y divide-[#EFECE4] border-t border-b border-[#E6E4DD]">
                  {assessment.riskSignals.map((signal, idx) => (
                    <div key={idx} className="py-4 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#1F1E1D]">{signal.title}</h4>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[#6B6860]">
                            {CATEGORY_LABELS[signal.category] || signal.category}
                          </span>
                          <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                          <span
                            className={`font-medium ${
                              signal.severity === 'high'
                                ? 'text-red-700'
                                : signal.severity === 'medium'
                                  ? 'text-amber-700'
                                  : 'text-[#6B6860]'
                            }`}
                          >
                            {signal.severity === 'high'
                              ? 'High severity'
                              : signal.severity === 'medium'
                                ? 'Medium severity'
                                : 'Low severity'}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-[#5C5952] leading-relaxed">{signal.explanation}</p>
                      {signal.evidence && (
                        <p className="text-xs font-mono text-[#5C5952] bg-[#FAF9F5] border border-[#EFECE4] rounded-lg px-3 py-1.5 break-all">
                          Evidence: {signal.evidence}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {assessment.psychologicalTactics.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#1F1E1D]">Social-Engineering Tactics</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 pt-3 border-t border-[#E6E4DD]">
                  {assessment.psychologicalTactics.map((tactic, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="text-sm font-semibold text-[#1F1E1D]">{tactic.name}</div>
                      <p className="text-xs leading-relaxed text-[#5C5952]">{tactic.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {assessment.reassuringSignals.length > 0 && (
              <div className="space-y-2.5 pt-4 border-t border-[#E6E4DD]">
                <h3 className="text-sm font-semibold text-[#1F1E1D]">Balancing Observations</h3>
                <ul className="space-y-2">
                  {assessment.reassuringSignals.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-[#5C5952] leading-relaxed"
                    >
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-5 border-t border-[#E6E4DD] flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-[#6B6860]">{meta.shortAction}</span>
              <button
                type="button"
                onClick={() => setActiveTab('action')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#C2593B] rounded-full hover:bg-[#AC4C31] transition-colors whitespace-nowrap shrink-0"
              >
                View Action Plan
              </button>
            </div>
          </div>
        )}

        {activeTab === 'action' && (
          <div className="space-y-8">
            <div className="space-y-2 pb-6 border-b border-[#E6E4DD]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1F1E1D]">Should You Reply?</h3>
                <span
                  className={`text-xs font-semibold ${
                    assessment.shouldReply ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {assessment.shouldReply
                    ? 'Cautious verification reply permitted'
                    : 'Do not reply to this sender'}
                </span>
              </div>
              <p className="text-sm text-[#5C5952] leading-relaxed">{assessment.replyGuidance}</p>

              {assessment.safeReplyTemplate && (
                <div className="mt-3 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#5C5952]">
                      Suggested safe response
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyReply}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#C2593B] hover:underline whitespace-nowrap"
                    >
                      {copiedReply ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy text
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-[#1F1E1D] whitespace-pre-wrap">
                    {assessment.safeReplyTemplate}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-sm font-semibold text-[#1F1E1D]">Recommended Next Steps</h3>
                <span className="text-xs font-mono tabular-nums text-[#858178]">
                  {Object.values(completedSteps).filter(Boolean).length} /{' '}
                  {assessment.actionPlan.length} done
                </span>
              </div>

              <div className="divide-y divide-[#EFECE4] border-t border-b border-[#E6E4DD]">
                {assessment.actionPlan.map((item, idx) => {
                  const checked = Boolean(completedSteps[idx]);
                  const priority = PRIORITY_LABELS[item.priority] || PRIORITY_LABELS.recommended;
                  return (
                    <label
                      key={idx}
                      className="flex items-start gap-3 py-4 cursor-pointer group"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStep(idx)}
                        className="mt-1 h-4 w-4 rounded border-[#D4D0C5] accent-[#C2593B] shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-sm font-medium ${
                              checked ? 'line-through text-[#858178]' : 'text-[#1F1E1D]'
                            }`}
                          >
                            {item.step}
                          </span>
                          <span className={`text-xs font-medium ${priority.color}`}>
                            {priority.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B6860] leading-relaxed">{item.rationale}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {assessment.ifAlreadyInteracted.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#1F1E1D]">If You Already Interacted</h3>
                <div className="divide-y divide-[#E6E4DD] border-t border-b border-[#E6E4DD]">
                  {assessment.ifAlreadyInteracted.map((scenario, idx) => {
                    const isOpen = expandedScenario === idx;
                    return (
                      <div key={idx}>
                        <button
                          type="button"
                          onClick={() => setExpandedScenario(isOpen ? -1 : idx)}
                          className="w-full flex items-center justify-between gap-4 py-3.5 text-left hover:text-[#C2593B] transition-colors"
                          aria-expanded={isOpen}
                        >
                          <span className="text-sm font-semibold text-[#1F1E1D]">
                            {scenario.scenario}
                          </span>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 text-[#858178] shrink-0" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-[#858178] shrink-0" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="pb-4 pt-0.5">
                            <ol className="space-y-2 list-decimal list-inside text-sm text-[#5C5952] leading-relaxed">
                              {scenario.actions.map((act, aIdx) => (
                                <li key={aIdx}>{act}</li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'technical' && (
          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-sm font-semibold text-[#1F1E1D]">Link &amp; Domain Forensics</h3>
                <span className="text-xs font-mono tabular-nums text-[#858178]">
                  {assessment.artifacts.urls.length}{' '}
                  {assessment.artifacts.urls.length === 1 ? 'URL' : 'URLs'} inspected
                </span>
              </div>

              {assessment.artifacts.urls.length === 0 ? (
                <p className="text-sm text-[#6B6860] py-3 border-t border-[#E6E4DD]">
                  No clickable links or domain names were extracted from the submitted text.
                </p>
              ) : (
                <div className="divide-y divide-[#E6E4DD] border-t border-b border-[#E6E4DD]">
                  {assessment.artifacts.urls.map((u, idx) => (
                    <div key={idx} className="py-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <code className="text-xs font-mono font-semibold text-[#1F1E1D] break-all">
                          {u.hostname}
                        </code>
                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="text-[#858178] uppercase">{u.protocol}</span>
                          <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                          <span
                            className={
                              u.riskLevel === 'high'
                                ? 'font-semibold text-red-700'
                                : u.riskLevel === 'medium'
                                  ? 'font-semibold text-amber-700'
                                  : 'font-semibold text-emerald-700'
                            }
                          >
                            {u.riskLevel === 'high'
                              ? 'High structural risk'
                              : u.riskLevel === 'medium'
                                ? 'Moderate structural risk'
                                : 'No lexical anomalies'}
                          </span>
                        </div>
                      </div>
                      <div className="text-xs font-mono text-[#6B6860] break-all">{u.raw}</div>
                      {u.flags.length > 0 ? (
                        <ul className="space-y-1 pt-1">
                          {u.flags.map((flag, fIdx) => (
                            <li
                              key={fIdx}
                              className="text-xs text-[#5C5952] flex items-start gap-2"
                            >
                              <AlertTriangle
                                className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{flag}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-[#6B6860]">
                          No punycode, raw IP, shortener, or lookalike hostname anomalies detected.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {(assessment.artifacts.senderFlags.length > 0 ||
              assessment.artifacts.emails.length > 0 ||
              assessment.artifacts.phones.length > 0) && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#1F1E1D]">
                  Sender &amp; Contact Details
                </h3>
                <div className="border-t border-[#E6E4DD] pt-3.5 space-y-3 text-sm">
                  {assessment.artifacts.senderFlags.map((flag, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-red-800 text-xs">
                      <AlertTriangle
                        className="h-4 w-4 text-red-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{flag}</span>
                    </div>
                  ))}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <div className="text-xs text-[#858178] mb-1">Email addresses</div>
                      {assessment.artifacts.emails.length > 0 ? (
                        <div className="space-y-1 font-mono text-xs text-[#1F1E1D]">
                          {assessment.artifacts.emails.map((email) => (
                            <div key={email} className="break-all">
                              {email}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-[#858178]">None found</div>
                      )}
                    </div>

                    <div>
                      <div className="text-xs text-[#858178] mb-1">Phone numbers</div>
                      {assessment.artifacts.phones.length > 0 ? (
                        <div className="space-y-1 font-mono text-xs text-[#1F1E1D] tabular-nums">
                          {assessment.artifacts.phones.map((phone) => (
                            <div key={phone}>{phone}</div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-[#858178]">None found</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#6B6860]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#1F1E1D]">Live Web Verification</h3>
              </div>

              {assessment.webVerificationSummary ? (
                <div className="border-t border-[#E6E4DD] pt-3.5 space-y-4">
                  <div className="text-sm text-[#5C5952] leading-relaxed whitespace-pre-line">
                    {assessment.webVerificationSummary}
                  </div>
                  {assessment.webSources.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#858178]">Referenced sources</div>
                      <ul className="divide-y divide-[#EFECE4] border-t border-[#EFECE4]">
                        {assessment.webSources.map((src, idx) => (
                          <li key={idx} className="py-2">
                            <a
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C2593B] underline decoration-[#EED4C8] underline-offset-4 hover:decoration-[#C2593B] break-all"
                            >
                              <span>{src.title}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#6B6860] py-3 border-t border-[#E6E4DD]">
                  Enable &ldquo;Web check&rdquo; in the composer to cross-reference domains and
                  reported scams against live web search results.
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'advisor' && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-[#1F1E1D]">Ask a Follow-Up Question</h3>
              <p className="text-xs text-[#6B6860]">
                Get specific guidance on verifying this sender or protecting your accounts if you
                already clicked or replied.
              </p>
            </div>

            {followUps.length === 0 && (
              <div className="flex flex-col gap-2">
                {starterQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => submitFollowUp(q)}
                    disabled={askingFollowUp}
                    className="text-left px-4 py-2.5 text-xs font-medium text-[#5C5952] bg-[#FAF9F5] border border-[#E6E4DD] rounded-xl hover:border-[#D97757] hover:text-[#1F1E1D] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {followUps.length > 0 && (
              <div className="space-y-3.5 border-t border-b border-[#E6E4DD] py-4 max-h-80 overflow-y-auto">
                {followUps.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col gap-1 ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <span className="text-[11px] text-[#858178]">
                      {msg.role === 'user' ? 'You' : 'Kavach AI Advisor'}
                    </span>
                    <div
                      className={`max-w-[90%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                        msg.role === 'user'
                          ? 'bg-[#C2593B] text-white'
                          : 'bg-[#FAF9F5] border border-[#E6E4DD] text-[#1F1E1D]'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                {askingFollowUp && (
                  <div className="flex items-center gap-2 text-xs text-[#858178]">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reviewing your question…</span>
                  </div>
                )}
              </div>
            )}

            {followUpError && (
              <p className="text-xs text-red-700 bg-[#FDF2F2] border border-red-200 rounded-xl px-3.5 py-2.5">
                {followUpError}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitFollowUp(questionInput);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder="Ask a question about this message, link, or next steps…"
                className="flex-1 rounded-full border border-[#E6E4DD] bg-white px-4 py-2.5 text-sm text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:outline-none"
                disabled={askingFollowUp}
              />
              <button
                type="submit"
                disabled={askingFollowUp || !questionInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#C2593B] rounded-full hover:bg-[#AC4C31] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Ask
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
