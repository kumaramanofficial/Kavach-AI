import { useRef, useState } from 'react';
import type { ClipboardEvent, DragEvent, ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Globe,
  ImagePlus,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AnalysisInput, ChannelType, ScamAssessment } from '../types/scam';
import { SAMPLE_CASES } from '../data/scamData';
import type { SampleCase } from '../data/scamData';
import { AssessmentReport } from './AssessmentReport';
import { AnalysisLoader } from './AnalysisLoader';

interface ScamInspectorProps {
  input: AnalysisInput;
  onChangeInput: (next: AnalysisInput) => void;
  assessment: ScamAssessment | null;
  loading: boolean;
  error: string;
  onAnalyze: (overrideInput?: AnalysisInput) => void;
  onReset: () => void;
}

const CHANNEL_OPTIONS: Array<{ id: ChannelType; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'email', label: 'Email' },
  { id: 'sms', label: 'Text / SMS' },
  { id: 'website', label: 'Website' },
  { id: 'offer', label: 'Offer' },
  { id: 'social', label: 'Social DM' },
];

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export function ScamInspector({
  input,
  onChangeInput,
  assessment,
  loading,
  error,
  onAnalyze,
  onReset,
}: ScamInspectorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [imageError, setImageError] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  const hasExtraDetails = Boolean(input.url || input.sender || input.context);
  const detailsExpanded = showDetails || hasExtraDetails;
  const isSplitMode = Boolean(assessment || loading || error);

  const handleImageFile = (file: File) => {
    setImageError('');
    if (!file.type.startsWith('image/')) {
      setImageError('Please upload a PNG, JPG, or WebP screenshot.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Screenshot must be smaller than 8 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        setImageError('Could not read the uploaded image.');
        return;
      }
      const base64 = result.slice(commaIdx + 1);
      onChangeInput({
        ...input,
        imageBase64: base64,
        imageMimeType: file.type,
        imageName: file.name || 'pasted-screenshot.png',
      });
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(file);
          return;
        }
      }
    }
  };

  const handleDrop = (e: DragEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageFile(file);
  };

  const loadSample = (sample: SampleCase, runImmediately = false) => {
    setImageError('');
    const nextInput: AnalysisInput = {
      channel: sample.channel,
      content: sample.content,
      url: sample.url,
      sender: sample.sender,
      context: sample.context,
      useWebVerification: input.useWebVerification,
    };
    onChangeInput(nextInput);
    if (runImmediately) {
      onAnalyze(nextInput);
    }
  };

  const canSubmit = Boolean(input.content.trim() || input.url.trim() || input.imageBase64);

  const composer = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit && !loading) onAnalyze();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      className={`rounded-2xl border bg-white transition-colors overflow-hidden shadow-[0_1px_4px_rgba(31,30,29,0.04)] ${
        dragActive
          ? 'border-[#D97757] bg-[#FBF1EC]/40'
          : 'border-[#E6E4DD] focus-within:border-[#D97757]'
      }`}
    >
      {/* Subtle Channel Row */}
      <div className="px-4 sm:px-5 py-3 border-b border-[#EFECE4] flex items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-1">
          {CHANNEL_OPTIONS.map((opt) => {
            const active = input.channel === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeInput({ ...input, channel: opt.id })}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1F1E1D] text-white'
                    : 'text-[#6B6860] hover:text-[#1F1E1D] hover:bg-[#F4F3EC]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {(input.content || input.url || input.sender || input.imageBase64 || assessment) && (
          <button
            type="button"
            onClick={onReset}
            disabled={loading}
            className="inline-flex items-center gap-1 text-xs text-[#858178] hover:text-[#1F1E1D] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Clear
          </button>
        )}
      </div>

      {/* Main Textarea */}
      <div className="px-4 sm:px-5 pt-4 pb-3">
        <label htmlFor="scam-content" className="sr-only">
          Suspicious message, email, link, or offer text
        </label>
        <textarea
          id="scam-content"
          rows={isSplitMode ? 7 : 5}
          value={input.content}
          onChange={(e) => onChangeInput({ ...input, content: e.target.value })}
          onPaste={handlePaste}
          placeholder="Paste a suspicious email, text message, website link, offer, or drop a screenshot here…"
          className="w-full bg-transparent text-[15px] leading-relaxed text-[#1F1E1D] placeholder:text-[#9A958B] focus:outline-none resize-y"
        />

        {/* Attached Screenshot Preview */}
        {input.imageBase64 && input.imageMimeType && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-2">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={`data:${input.imageMimeType};base64,${input.imageBase64}`}
                alt="Uploaded screenshot preview"
                className="h-10 w-10 rounded-lg object-cover border border-[#E6E4DD] shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#1F1E1D] truncate">
                  {input.imageName || 'Screenshot attached'}
                </div>
                <div className="text-[11px] text-[#6B6860]">Included in visual inspection</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onChangeInput({
                  ...input,
                  imageBase64: undefined,
                  imageMimeType: undefined,
                  imageName: undefined,
                })
              }
              aria-label="Remove screenshot"
              className="p-1.5 text-[#858178] hover:text-[#1F1E1D] rounded-lg transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {imageError && <p className="mt-2 text-xs text-red-700">{imageError}</p>}
      </div>

      {/* Expandable Optional URL, Sender & Context */}
      {detailsExpanded && (
        <div className="px-4 sm:px-5 py-4 border-t border-[#EFECE4] bg-[#FAF9F5]/80 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="scam-url" className="block text-[11px] font-medium text-[#6B6860]">
                Website or link
              </label>
              <input
                id="scam-url"
                type="text"
                value={input.url}
                onChange={(e) => onChangeInput({ ...input, url: e.target.value })}
                placeholder="https://example-verify.top/..."
                className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-mono text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="scam-sender" className="block text-[11px] font-medium text-[#6B6860]">
                Sender email, phone, or handle
              </label>
              <input
                id="scam-sender"
                type="text"
                value={input.sender}
                onChange={(e) => onChangeInput({ ...input, sender: e.target.value })}
                placeholder="alerts@domain.com or +1..."
                className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-mono text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="scam-context" className="block text-[11px] font-medium text-[#6B6860]">
              Additional context
            </label>
            <input
              id="scam-context"
              type="text"
              value={input.context}
              onChange={(e) => onChangeInput({ ...input, context: e.target.value })}
              placeholder='e.g. "I was not expecting a package" or "They asked to move to WhatsApp"'
              className="w-full rounded-lg border border-[#E6E4DD] bg-white px-3 py-2 text-xs text-[#1F1E1D] placeholder:text-[#9A958B] focus:border-[#D97757] focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Minimal Bottom Action Bar */}
      <div className="px-4 sm:px-5 py-3 border-t border-[#EFECE4] bg-[#FAF9F5]/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5952] hover:text-[#1F1E1D] transition-colors whitespace-nowrap"
          >
            <ImagePlus className="h-3.5 w-3.5 text-[#858178]" aria-hidden="true" />
            Screenshot
          </button>

          <span className="text-[#DEDBD2]" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5952] hover:text-[#1F1E1D] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#858178]" aria-hidden="true" />
            Link &amp; sender
            {detailsExpanded ? (
              <ChevronUp className="h-3 w-3 text-[#858178]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3 w-3 text-[#858178]" aria-hidden="true" />
            )}
          </button>

          <span className="text-[#DEDBD2]" aria-hidden="true">·</span>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5952] hover:text-[#1F1E1D] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={input.useWebVerification}
              onChange={(e) =>
                onChangeInput({ ...input, useWebVerification: e.target.checked })
              }
              className="h-3.5 w-3.5 rounded border-[#D4D0C5] accent-[#C2593B]"
            />
            <Globe className="h-3.5 w-3.5 text-[#858178]" aria-hidden="true" />
            Web check
          </label>
        </div>

        <button
          type="submit"
          disabled={!canSubmit || loading}
          className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#C2593B] rounded-full hover:bg-[#AC4C31] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Analyzing…
            </>
          ) : (
            <>
              Assess Risk
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  );

  if (!isSplitMode) {
    return (
      <div className="space-y-16">
        {/* Hero & Centered Composer */}
        <section className="max-w-3xl mx-auto pt-4 sm:pt-8 space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-[clamp(2.25rem,4.2vw,3.4rem)] font-semibold tracking-[-0.025em] leading-[1.1] text-[#1F1E1D]">
              Know if a message is safe before you act.
            </h1>
            <p className="text-base sm:text-lg text-[#5C5952] leading-relaxed max-w-xl mx-auto">
              Paste a suspicious email, text, link, offer, or screenshot. Kavach AI highlights
              hidden manipulation tactics and shows what to do next.
            </p>
          </div>

          <div className="space-y-4">
            {composer}

            {/* Clean Typographic Sample Row */}
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs text-[#6B6860] pt-1">
              <span className="text-[#858178]">Try a sample:</span>
              {SAMPLE_CASES.map((sample, idx) => (
                <span key={sample.id} className="inline-flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => loadSample(sample, false)}
                    className="text-[#5C5952] hover:text-[#C2593B] underline decoration-[#DEDBD2] underline-offset-4 hover:decoration-[#D97757] transition-colors whitespace-nowrap"
                    title={sample.note}
                  >
                    {sample.label}
                  </button>
                  {idx < SAMPLE_CASES.length - 1 && (
                    <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Minimal Editorial Capability Strip */}
        <section className="border-t border-[#E6E4DD] pt-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
            <div className="space-y-2.5">
              <div className="text-xs font-mono tabular-nums text-[#C2593B]">01</div>
              <h2 className="text-base font-semibold tracking-tight text-[#1F1E1D]">
                Phrase-level evidence
              </h2>
              <p className="text-sm text-[#5C5952] leading-relaxed">
                Selects exact sentences using artificial urgency, secrecy, impersonation, or
                unusual payment requests so you can see why something feels off.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-mono tabular-nums text-[#C2593B]">02</div>
              <h2 className="text-base font-semibold tracking-tight text-[#1F1E1D]">
                Link &amp; sender inspection
              </h2>
              <p className="text-sm text-[#5C5952] leading-relaxed">
                Audits lookalike domains, nested subdomains, shortened URLs, free-webmail sender
                mismatches, and attached screenshots or QR codes.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-mono tabular-nums text-[#C2593B]">03</div>
              <h2 className="text-base font-semibold tracking-tight text-[#1F1E1D]">
                Calm, actionable next steps
              </h2>
              <p className="text-sm text-[#5C5952] leading-relaxed">
                Gives calibrated risk ratings, official verification channels, tailored damage
                control if you already clicked, and a follow-up safety advisor.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-[#1F1E1D]">Submitted Content</h1>
          <p className="text-xs text-[#6B6860]">
            Edit any details below and re-run to update your assessment.
          </p>
        </div>

        {composer}

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#6B6860]">
          <span className="text-[#858178]">Samples:</span>
          {SAMPLE_CASES.map((sample, idx) => (
            <span key={sample.id} className="inline-flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => loadSample(sample, false)}
                disabled={loading}
                className="text-[#5C5952] hover:text-[#C2593B] underline decoration-[#DEDBD2] underline-offset-4 hover:decoration-[#D97757] transition-colors whitespace-nowrap"
              >
                {sample.label}
              </button>
              {idx < SAMPLE_CASES.length - 1 && (
                <span className="text-[#D4D0C5]" aria-hidden="true">·</span>
              )}
            </span>
          ))}
        </div>
      </div>

      <div className="lg:col-span-7">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-red-200 bg-[#FDF2F2] p-6 flex items-start gap-3.5"
          >
            <AlertCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-2.5 flex-1">
              <h2 className="text-sm font-semibold text-red-950">Assessment could not complete</h2>
              <p className="text-xs text-red-800 leading-relaxed">{error}</p>
              <button
                type="button"
                onClick={() => onAnalyze()}
                className="px-4 py-1.5 text-xs font-medium text-red-950 bg-white border border-red-200 rounded-full hover:bg-red-50 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="analysis-loader"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <AnalysisLoader input={input} />
            </motion.div>
          )}

          {!loading && assessment && (
            <motion.div
              key={`report-${assessment.analyzedAt}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <AssessmentReport
                key={assessment.analyzedAt}
                assessment={assessment}
                originalContent={input.content}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
