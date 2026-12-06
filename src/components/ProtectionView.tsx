import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  CHANNEL_PROTECTION_GUIDES,
  GOLDEN_PROTECTION_RULES,
  PROTECTION_CHECKLIST,
} from '../data/communityAndProtection';
import { ScamLibraryView } from './ScamLibraryView';

interface ProtectionViewProps {
  onLoadSample: (sampleId: string) => void;
}

type ProtectionTab = 'guide' | 'checklist' | 'patterns';

const CHECKLIST_STORAGE_KEY = 'safesignal_protection_checklist_v1';
const LEGACY_CHECKLIST_KEY = 'verity_protection_checklist_v1';

function loadChecklistState(): Record<string, boolean> {
  try {
    const raw =
      localStorage.getItem(CHECKLIST_STORAGE_KEY) || localStorage.getItem(LEGACY_CHECKLIST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function ProtectionView({ onLoadSample }: ProtectionViewProps) {
  const [activeTab, setActiveTab] = useState<ProtectionTab>('guide');
  const [selectedChannel, setSelectedChannel] = useState(CHANNEL_PROTECTION_GUIDES[0].id);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    loadChecklistState()
  );

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedMap]);

  const activeGuide =
    CHANNEL_PROTECTION_GUIDES.find((g) => g.id === selectedChannel) ||
    CHANNEL_PROTECTION_GUIDES[0];

  const completedCount = useMemo(
    () => PROTECTION_CHECKLIST.filter((item) => checkedMap[item.id]).length,
    [checkedMap]
  );

  const completionPct = Math.round((completedCount / PROTECTION_CHECKLIST.length) * 100);

  const groupedChecklist = useMemo(() => {
    const groups: Array<'Account Defense' | 'Device & Network' | 'Financial Safeguards'> = [
      'Account Defense',
      'Device & Network',
      'Financial Safeguards',
    ];
    return groups.map((group) => ({
      group,
      items: PROTECTION_CHECKLIST.filter((i) => i.group === group),
    }));
  }, []);

  const toggleItem = (id: string) => {
    setCheckedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-10">
      {/* Header + Sub-tabs */}
      <div className="space-y-6 border-b border-[#E6E4DD] pb-0">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-[-0.025em] text-[#1F1E1D]">
            Scam Protection
          </h1>
          <p className="text-sm sm:text-base text-[#5C5952] leading-relaxed">
            Clear everyday habits, channel-specific defenses, and a personal security checklist to
            stop scams before they reach your accounts or finances.
          </p>
        </div>

        <div className="flex items-center gap-7 overflow-x-auto" role="tablist">
          {(
            [
              { id: 'guide', label: 'Tips & Defense Guide' },
              {
                id: 'checklist',
                label: `Safety Checklist (${completedCount}/${PROTECTION_CHECKLIST.length})`,
              },
              { id: 'patterns', label: 'Scam Anatomy' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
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

      {/* Tab 1: Tips & Defense Guide */}
      {activeTab === 'guide' && (
        <div className="space-y-16">
          <section className="space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold tracking-tight text-[#1F1E1D]">
                Five habits that stop most digital scams
              </h2>
              <p className="text-sm text-[#5C5952]">
                You do not need deep technical knowledge—these five checks defeat the vast majority
                of phishing and social-engineering attempts.
              </p>
            </div>

            <div className="divide-y divide-[#E6E4DD] border-t border-b border-[#E6E4DD]">
              {GOLDEN_PROTECTION_RULES.map((rule) => (
                <div
                  key={rule.number}
                  className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 items-baseline"
                >
                  <div className="md:col-span-5 flex items-baseline gap-3">
                    <span className="font-mono text-xs tabular-nums text-[#C2593B]">
                      {rule.number}
                    </span>
                    <h3 className="text-sm font-semibold text-[#1F1E1D]">{rule.title}</h3>
                  </div>
                  <p className="md:col-span-7 text-sm text-[#5C5952] leading-relaxed">
                    {rule.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-xl font-semibold tracking-tight text-[#1F1E1D]">
                  Protection by channel
                </h2>
                <p className="text-sm text-[#5C5952]">
                  Choose where you spend time online to see the exact tactics attackers use and how
                  to counter them.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {CHANNEL_PROTECTION_GUIDES.map((guide) => {
                  const active = guide.id === activeGuide.id;
                  return (
                    <button
                      key={guide.id}
                      type="button"
                      onClick={() => setSelectedChannel(guide.id)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#1F1E1D] text-white'
                          : 'text-[#5C5952] bg-[#EFECE4] hover:bg-[#E6E4DD] hover:text-[#1F1E1D]'
                      }`}
                    >
                      {guide.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 sm:p-8 space-y-6">
              <div className="space-y-2 pb-5 border-b border-[#EFECE4]">
                <h3 className="text-lg font-semibold tracking-tight text-[#1F1E1D]">
                  {activeGuide.headline}
                </h3>
                <p className="text-sm text-[#5C5952] leading-relaxed max-w-3xl">
                  <span className="font-medium text-[#1F1E1D]">What scammers exploit: </span>
                  {activeGuide.scammerAngle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-4">
                {activeGuide.protections.map((tip, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <ShieldCheck
                      className="h-4 w-4 text-[#C2593B] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-sm text-[#5C5952] leading-relaxed">{tip}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="border-t border-[#E6E4DD] pt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#1F1E1D]">
                Normalize asking for a second opinion
              </h3>
              <p className="text-xs text-[#5C5952] leading-relaxed">
                Scammers thrive on embarrassment and isolation. Encourage parents, relatives, and
                teammates to forward anything urgent for a quick sanity check before paying or
                clicking.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#1F1E1D]">
                Set a family verification safe word
              </h3>
              <p className="text-xs text-[#5C5952] leading-relaxed">
                Agree on one private word only your household knows. If a distressed call or text
                claims someone is in trouble and needs money, ask for the safe word first.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#1F1E1D]">
                Harden your accounts in 10 minutes
              </h3>
              <p className="text-xs text-[#5C5952] leading-relaxed">
                Use the interactive Safety Checklist tab above to walk through high-impact steps
                like passkeys, SIM locks, and free credit freezes at your own pace.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* Tab 2: Interactive Personal Safety Checklist */}
      {activeTab === 'checklist' && (
        <div className="space-y-8">
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1 min-w-[240px]">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-base font-semibold tracking-tight text-[#1F1E1D]">
                  Personal Security Readiness
                </h2>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#C2593B]">
                  {completionPct}%
                </span>
              </div>
              <div
                className="h-1.5 w-full rounded-full bg-[#EFECE4] overflow-hidden"
                role="progressbar"
                aria-valuenow={completionPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-[#C2593B] transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <p className="text-xs text-[#6B6860]">
                {completedCount} of {PROTECTION_CHECKLIST.length} core protections enabled — saved
                locally in your browser.
              </p>
            </div>

            {completedCount > 0 && (
              <button
                type="button"
                onClick={() => setCheckedMap({})}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5C5952] bg-[#FAF9F5] border border-[#E6E4DD] rounded-full hover:border-[#D97757] hover:text-[#1F1E1D] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>

          <div className="space-y-10">
            {groupedChecklist.map((section) => (
              <div key={section.group} className="space-y-3">
                <h3 className="text-sm font-semibold text-[#1F1E1D]">{section.group}</h3>
                <div className="divide-y divide-[#E6E4DD] border-t border-b border-[#E6E4DD]">
                  {section.items.map((item) => {
                    const checked = Boolean(checkedMap[item.id]);
                    return (
                      <label
                        key={item.id}
                        className="flex items-start gap-4 py-4 cursor-pointer group"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(item.id)}
                          className="mt-1 h-4 w-4 rounded border-[#D4D0C5] accent-[#C2593B] shrink-0"
                        />
                        <div className="space-y-1 flex-1 min-w-0">
                          <div
                            className={`text-sm font-semibold ${
                              checked ? 'line-through text-[#858178]' : 'text-[#1F1E1D]'
                            }`}
                          >
                            {item.title}
                          </div>
                          <p className="text-xs text-[#5C5952] leading-relaxed">{item.detail}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {completedCount === PROTECTION_CHECKLIST.length && (
            <div className="rounded-xl bg-[#F2F9F4] border border-emerald-200 px-5 py-4 flex items-center gap-2.5 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                All 10 core protections are checked off. Review your settings every few months and
                whenever you change phones or banks.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Scam Anatomy Reference */}
      {activeTab === 'patterns' && <ScamLibraryView onLoadSample={onLoadSample} embedded />}
    </div>
  );
}
