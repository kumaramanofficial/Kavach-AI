import { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { INCIDENT_PLAYBOOKS } from '../data/scamData';

export function PlaybookView() {
  const [selectedId, setSelectedId] = useState(INCIDENT_PLAYBOOKS[0].id);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});

  const activePlaybook =
    INCIDENT_PLAYBOOKS.find((p) => p.id === selectedId) || INCIDENT_PLAYBOOKS[0];

  const completedCount = activePlaybook.steps.filter((s) => checkedMap[s.id]).length;

  const toggleStep = (stepId: string) => {
    setCheckedMap((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const resetActive = () => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      for (const s of activePlaybook.steps) {
        delete next[s.id];
      }
      return next;
    });
  };

  return (
    <div className="space-y-10">
      <div className="space-y-2 max-w-2xl border-b border-[#E6E4DD] pb-6">
        <h1 className="text-3xl font-semibold tracking-[-0.025em] text-[#1F1E1D]">
          Recovery Playbook
        </h1>
        <p className="text-sm sm:text-base text-[#5C5952] leading-relaxed">
          Already clicked a link, entered a password, or sent money? Choose what happened below
          and follow the steps in order.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Scenario Selector */}
        <div className="lg:col-span-4 divide-y divide-[#E6E4DD] border-t border-b border-[#E6E4DD]">
          {INCIDENT_PLAYBOOKS.map((playbook) => {
            const isSelected = playbook.id === activePlaybook.id;
            const done = playbook.steps.filter((s) => checkedMap[s.id]).length;
            return (
              <button
                key={playbook.id}
                type="button"
                onClick={() => setSelectedId(playbook.id)}
                className={`w-full text-left py-4 px-3.5 transition-colors ${
                  isSelected
                    ? 'bg-[#1F1E1D] text-white rounded-xl my-1'
                    : 'text-[#1F1E1D] hover:bg-[#EFECE4]/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                  <span
                    className={
                      isSelected
                        ? 'text-[#F3C9B8] font-medium'
                        : playbook.urgency === 'Act Immediately'
                          ? 'text-red-700 font-semibold'
                          : playbook.urgency === 'Act Within Hours'
                            ? 'text-amber-700 font-semibold'
                            : 'text-[#6B6860] font-medium'
                    }
                  >
                    {playbook.urgency}
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      isSelected ? 'text-[#B8B3A8]' : 'text-[#858178]'
                    }`}
                  >
                    {done}/{playbook.steps.length}
                  </span>
                </div>
                <div className="text-sm font-semibold leading-snug">{playbook.title}</div>
              </button>
            );
          })}
        </div>

        {/* Active Checklist */}
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-3 pb-6 border-b border-[#E6E4DD]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={
                      activePlaybook.urgency === 'Act Immediately'
                        ? 'font-semibold text-red-700'
                        : activePlaybook.urgency === 'Act Within Hours'
                          ? 'font-semibold text-amber-700'
                          : 'font-medium text-[#6B6860]'
                    }
                  >
                    {activePlaybook.urgency}
                  </span>
                  <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#858178]">
                    {completedCount} of {activePlaybook.steps.length} completed
                  </span>
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-[#1F1E1D]">
                  {activePlaybook.title}
                </h2>
              </div>

              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={resetActive}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5C5952] bg-white border border-[#E6E4DD] rounded-full hover:border-[#D97757] hover:text-[#1F1E1D] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>

            <p className="text-sm text-[#5C5952] leading-relaxed">{activePlaybook.reassurance}</p>
          </div>

          <div className="divide-y divide-[#E6E4DD] border-b border-[#E6E4DD]">
            {activePlaybook.steps.map((step, idx) => {
              const checked = Boolean(checkedMap[step.id]);
              return (
                <label key={step.id} className="flex items-start gap-4 py-5 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStep(step.id)}
                    className="mt-1 h-4 w-4 rounded border-[#D4D0C5] accent-[#C2593B] shrink-0"
                  />
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs tabular-nums text-[#C2593B]">
                        0{idx + 1}
                      </span>
                      <span
                        className={`text-sm font-semibold ${
                          checked ? 'line-through text-[#858178]' : 'text-[#1F1E1D]'
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                    <p className="text-sm text-[#5C5952] leading-relaxed pl-7">{step.detail}</p>
                  </div>
                </label>
              );
            })}
          </div>

          {completedCount === activePlaybook.steps.length && (
            <div className="rounded-xl bg-[#F2F9F4] border border-emerald-200 px-5 py-4 flex items-center gap-2.5 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                All recovery steps for this scenario are complete. Keep an eye on account alerts
                and statements over the next few weeks.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
