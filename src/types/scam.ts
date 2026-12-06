export type ChannelType = 'auto' | 'email' | 'sms' | 'website' | 'offer' | 'social';

export type VerdictType = 'likely_scam' | 'suspicious' | 'likely_safe';

export type SeverityLevel = 'high' | 'medium' | 'low';

export type SignalCategory =
  | 'urgency'
  | 'identity'
  | 'technical'
  | 'financial'
  | 'psychology'
  | 'offer';

export interface UrlInspection {
  raw: string;
  hostname: string;
  protocol: string;
  flags: string[];
  riskLevel: SeverityLevel;
}

export interface ArtifactSummary {
  urls: UrlInspection[];
  emails: string[];
  phones: string[];
  senderFlags: string[];
}

export interface HighlightedSegment {
  quote: string;
  tactic: string;
  severity: SeverityLevel;
  explanation: string;
}

export interface RiskSignal {
  title: string;
  category: SignalCategory;
  severity: SeverityLevel;
  explanation: string;
  evidence: string;
}

export interface PsychologicalTactic {
  name: string;
  description: string;
}

export interface ActionStep {
  step: string;
  priority: 'immediate' | 'recommended' | 'preventive';
  rationale: string;
}

export interface InteractionScenario {
  scenario: string;
  actions: string[];
}

export interface WebSource {
  title: string;
  uri: string;
}

export interface ScamAssessment {
  verdict: VerdictType;
  riskScore: number;
  confidence: 'high' | 'medium' | 'low';
  detectedChannel: Exclude<ChannelType, 'auto'>;
  scamCategory: string;
  headlineSummary: string;
  impersonatedEntity: string;
  officialChannel: string;
  highlightedSegments: HighlightedSegment[];
  riskSignals: RiskSignal[];
  reassuringSignals: string[];
  psychologicalTactics: PsychologicalTactic[];
  actionPlan: ActionStep[];
  ifAlreadyInteracted: InteractionScenario[];
  shouldReply: boolean;
  replyGuidance: string;
  safeReplyTemplate: string;
  artifacts: ArtifactSummary;
  webVerificationSummary: string;
  webSources: WebSource[];
  analyzedAt: string;
}

export interface AnalysisInput {
  channel: ChannelType;
  content: string;
  url: string;
  sender: string;
  context: string;
  imageBase64?: string;
  imageMimeType?: string;
  imageName?: string;
  useWebVerification: boolean;
}

export interface SavedAssessment {
  id: string;
  title: string;
  input: {
    channel: ChannelType;
    content: string;
    url: string;
    sender: string;
    context: string;
    hasImage: boolean;
  };
  assessment: ScamAssessment;
}

export interface FollowUpMessage {
  role: 'user' | 'assistant';
  text: string;
}
