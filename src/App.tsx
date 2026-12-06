import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AnalysisInput, SavedAssessment, ScamAssessment } from './types/scam';
import { SAMPLE_CASES } from './data/scamData';
import { ScamInspector } from './components/ScamInspector';
import { CommunityView } from './components/CommunityView';
import { ProtectionView } from './components/ProtectionView';
import { HistoryView } from './components/HistoryView';
import { PlaybookView } from './components/PlaybookView';
import { KavachLogo } from './components/KavachLogo';

type ActiveView = 'inspector' | 'community' | 'protection' | 'playbook' | 'history';

const STORAGE_KEY = 'safesignal_history_v1';
const LEGACY_KEYS = ['verity_history_v1', 'clearcheck_history_v1'];

const EMPTY_INPUT: AnalysisInput = {
  channel: 'auto',
  content: '',
  url: '',
  sender: '',
  context: '',
  useWebVerification: false,
};

function deriveAssessmentTitle(input: AnalysisInput, assessment: ScamAssessment): string {
  if (
    assessment.impersonatedEntity &&
    assessment.impersonatedEntity.toLowerCase() !== 'none detected' &&
    assessment.impersonatedEntity.toLowerCase() !== 'none'
  ) {
    return `${assessment.impersonatedEntity} — ${assessment.scamCategory}`;
  }
  if (input.url) {
    return input.url.replace(/^https?:\/\//i, '').slice(0, 64);
  }
  if (input.content) {
    const firstLine = input.content.split('\n')[0].trim();
    return firstLine.length > 64 ? `${firstLine.slice(0, 64)}…` : firstLine;
  }
  return assessment.scamCategory || 'Screenshot Assessment';
}

function loadSavedHistory(): SavedAssessment[] {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedAssessment[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('inspector');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [input, setInput] = useState<AnalysisInput>(EMPTY_INPUT);
  const [assessment, setAssessment] = useState<ScamAssessment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<SavedAssessment[]>(() => loadSavedHistory());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 40)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const handleAnalyze = async (overrideInput?: AnalysisInput) => {
    const payload = overrideInput ?? input;
    if (!payload.content.trim() && !payload.url.trim() && !payload.imageBase64) {
      return;
    }

    setLoading(true);
    setError('');
    setActiveView('inspector');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as {
        assessment?: ScamAssessment;
        error?: string;
      };

      if (!response.ok || !data.assessment) {
        throw new Error(data.error || 'Could not analyze the submitted content.');
      }

      setAssessment(data.assessment);

      const savedItem: SavedAssessment = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title: deriveAssessmentTitle(payload, data.assessment),
        input: {
          channel: payload.channel,
          content: payload.content,
          url: payload.url,
          sender: payload.sender,
          context: payload.context,
          hasImage: Boolean(payload.imageBase64),
        },
        assessment: data.assessment,
      };
      setHistory((prev) => [savedItem, ...prev.slice(0, 39)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach the analysis service.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setInput(EMPTY_INPUT);
    setAssessment(null);
    setError('');
    setActiveView('inspector');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenHistoryItem = (item: SavedAssessment) => {
    setInput({
      channel: item.input.channel,
      content: item.input.content,
      url: item.input.url,
      sender: item.input.sender,
      context: item.input.context,
      useWebVerification: false,
    });
    setAssessment(item.assessment);
    setError('');
    setActiveView('inspector');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleLoadSampleFromLibrary = (sampleId: string) => {
    const sample = SAMPLE_CASES.find((s) => s.id === sampleId);
    if (!sample) return;
    const nextInput: AnalysisInput = {
      channel: sample.channel,
      content: sample.content,
      url: sample.url,
      sender: sample.sender,
      context: sample.context,
      useWebVerification: false,
    };
    setInput(nextInput);
    setAssessment(null);
    setError('');
    setActiveView('inspector');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInspectFromCommunity = (nextInput: AnalysisInput) => {
    setInput(nextInput);
    setAssessment(null);
    setError('');
    setActiveView('inspector');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    handleAnalyze(nextInput);
  };

  const navItems: Array<{ id: ActiveView; label: string }> = [
    { id: 'inspector', label: 'Inspector' },
    { id: 'community', label: 'Community' },
    { id: 'protection', label: 'Protection' },
    { id: 'playbook', label: 'Recovery' },
    { id: 'history', label: history.length > 0 ? `History (${history.length})` : 'History' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1F1E1D] flex flex-col">
      {/* Warm Minimal 3-Zone Top Bar with Menu Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E6E4DD] bg-[#FAF9F5]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Editorial Brand Logo & Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('inspector')}
            className="inline-flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight text-[#1F1E1D] whitespace-nowrap shrink-0"
          >
            <KavachLogo size={28} />
            <span>Kavach AI</span>
          </button>

          {/* Zone 2: Minimal Menu Bar */}
          <nav
            className="hidden sm:flex items-center gap-1 p-1 rounded-full bg-[#F4F3EC] border border-[#E6E4DD]"
            aria-label="Main menu bar"
          >
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 py-1.5 text-xs rounded-full transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white font-semibold text-[#1F1E1D] shadow-[0_1px_2px_rgba(31,30,29,0.06)]'
                      : 'font-medium text-[#5C5952] hover:text-[#1F1E1D]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action + compact mobile menu trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#C2593B] rounded-full hover:bg-[#AC4C31] transition-colors whitespace-nowrap shrink-0"
            >
              New Check
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="sm:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1F1E1D] bg-[#F4F3EC] border border-[#E6E4DD] rounded-full hover:border-[#D97757] transition-colors whitespace-nowrap shrink-0"
            >
              {mobileMenuOpen ? (
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Menu className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {/* Mobile Menu Bar Drawer */}
        {mobileMenuOpen && (
          <nav
            className="sm:hidden border-t border-[#E6E4DD] bg-[#FAF9F5] px-5 py-3 flex flex-col gap-1"
            aria-label="Mobile menu"
          >
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-[#F4F3EC] font-semibold text-[#C2593B]'
                      : 'text-[#5C5952] hover:bg-[#F4F3EC]/60 hover:text-[#1F1E1D]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
        {activeView === 'inspector' && (
          <ScamInspector
            input={input}
            onChangeInput={setInput}
            assessment={assessment}
            loading={loading}
            error={error}
            onAnalyze={handleAnalyze}
            onReset={handleReset}
          />
        )}

        {activeView === 'community' && (
          <CommunityView onInspectScam={handleInspectFromCommunity} />
        )}

        {activeView === 'protection' && (
          <ProtectionView onLoadSample={handleLoadSampleFromLibrary} />
        )}

        {activeView === 'history' && (
          <HistoryView
            items={history}
            onOpen={handleOpenHistoryItem}
            onDelete={handleDeleteHistoryItem}
            onClearAll={() => setHistory([])}
            onStartNew={handleReset}
          />
        )}

        {activeView === 'playbook' && <PlaybookView />}
      </main>

      {/* Quiet Warm Footer with Centered Content & Copyright */}
      <footer className="border-t border-[#E6E4DD] bg-[#F4F3EC]/45 mt-auto">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-9 flex flex-col items-center text-center gap-4">
          <div className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#1F1E1D]">
            <KavachLogo size={22} />
            <span>Kavach AI</span>
          </div>

          <nav
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#5C5952]"
            aria-label="Footer navigation"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#1F1E1D] transition-colors whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <p className="text-xs text-[#6B6860] max-w-lg leading-relaxed">
            Avoid entering passwords or full card numbers. Saved history stays in your browser.
          </p>

          <div className="w-full pt-4 border-t border-[#E6E4DD]/80 flex flex-col items-center gap-1 text-xs text-[#858178]">
            <p>&copy; {new Date().getFullYear()} Kavach AI. All rights reserved.</p>
            <p>AI-assisted digital scam awareness &amp; safety guidance.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
