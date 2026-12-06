export type EditorialMode = "synthesis" | "original";

export type WorkflowStage = "brief" | "strategy" | "outline" | "draft" | "review";

export type EditorialFormatId =
  | "report_digest"
  | "multi_source_synthesis"
  | "debate_digest"
  | "annotated_policy_update"
  | "policy_advisory"
  | "policy_analysis"
  | "issue_explainer"
  | "scenario_analysis"
  | "analytical_oped";

export type SourceTreatment =
  | "full_translation"
  | "selective_translation"
  | "evidence_extraction";

export type CitationStyle =
  | "vcci_numeric"
  | "apa7"
  | "harvard"
  | "chicago_author_date"
  | "chicago-author-date"
  | "ieee"
  | "vancouver"
  | "footnote";

export type EditorialFormatOption = {
  id: EditorialFormatId;
  name: string;
  englishName: string;
  summary: string;
  bestFor: string;
  wordRange: [number, number];
  fit: number;
  requirements: string[];
};

export type EditorialPlanStep = {
  id: string;
  agent: string;
  title: string;
  description: string;
  deliverable: string;
  required: boolean;
  approval: boolean;
  estimatedTokens: number;
};

export type EditorialPlan = {
  id: string;
  mode: EditorialMode;
  provider: "mock" | "live";
  workingTitles: string[];
  selectedTitle: string;
  recommendedFormatId: EditorialFormatId;
  selectedFormatId: EditorialFormatId;
  alternativeFormatId: EditorialFormatId;
  formatOptions: EditorialFormatOption[];
  rationale: string[];
  missingInputs: string[];
  sourceTreatment?: SourceTreatment;
  intensity: number;
  intensityLabel: string;
  selectedAspects: string[];
  availableAspects: string[];
  editorialPrinciples: string[];
  steps: EditorialPlanStep[];
  estimatedTotalTokens: number;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    estimated: boolean;
  };
};

export type SourceInput = {
  id: string;
  label: string;
  kind: "url" | "text";
  content: string;
  origin?: "manual" | "discovery";
  scope?: "vietnam" | "international";
  publisher?: string;
  sourceType?: SourceCandidateType;
  snippet?: string;
  reliabilityScore?: number;
};

export type SourceCandidateType =
  | "official"
  | "international_org"
  | "research"
  | "law_firm"
  | "news"
  | "unknown";

export type SourceDiscoveryRequest = {
  query: string;
  angle?: string;
  audience?: string;
  vietnamCount: number;
  internationalCount: number;
  freshness: "year" | "three_years" | "any";
  existingUrls: string[];
};

export type DiscoveredSource = {
  id: string;
  scope: "vietnam" | "international";
  title: string;
  publisher: string;
  url: string;
  domain: string;
  publishedAt: string | null;
  language: "vi" | "en" | "other";
  snippet: string;
  relevance: string;
  role: string;
  sourceType: SourceCandidateType;
  reliabilityScore: number;
  reliabilityReasons: string[];
};

export type SourceDiscoveryResponse = {
  provider: "live";
  sources: DiscoveredSource[];
  queries: string[];
  warnings: string[];
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    estimated: boolean;
  };
};

export type TrendCitation = {
  id: string;
  title: string;
  publisher: string;
  url: string;
  domain: string;
};

export const TREND_WINDOW_HOURS = [12, 168, 504] as const;
export type TrendWindowHours = typeof TREND_WINDOW_HOURS[number];

export function isTrendWindowHours(value: unknown): value is TrendWindowHours {
  return typeof value === "number" && TREND_WINDOW_HOURS.includes(value as TrendWindowHours);
}

export type TrendingTopic = {
  id: string;
  rank: number;
  title: string;
  category: string;
  regions: string[];
  summary: string;
  whyItMatters: string;
  vietnamAngle: string;
  latestPublishedAt: string;
  heatScore: number;
  confidence: "high" | "medium";
  citations: TrendCitation[];
};

export type TrendScanResponse = {
  provider: "live";
  window: { asOf: string; cutoffAt: string; hours: TrendWindowHours };
  topics: TrendingTopic[];
  scannedCitationCount: number;
  warnings: string[];
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    estimated: boolean;
  };
};

export type SynthesisRequest = {
  mode: "synthesis";
  sources: SourceInput[];
  workingTitle: string;
  audience: string;
  angle: string;
  fidelity: "strict" | "balanced" | "adaptive";
  commentaryRatio: number;
  commentaryAspects: string[];
  sourceTreatment: SourceTreatment;
  citationStyle: CitationStyle;
  targetLength: number;
  approvedPlan?: EditorialPlan;
};

export type OriginalRequest = {
  mode: "original";
  workingTitle: string;
  topic: string;
  thesis: string;
  audience: string;
  geography: string;
  period: string;
  articleType: string;
  lenses: string[];
  evidenceNotes: string;
  citationStyle: CitationStyle;
  autoResearch: true;
  targetLength: number;
  approvedPlan?: EditorialPlan;
};

export type GenerateRequest = SynthesisRequest | OriginalRequest;

export type ArticleSection = {
  heading: string;
  body: string;
};

export type Citation = {
  id: string;
  label: string;
  note: string;
  url?: string;
  publisher?: string;
  publishedAt?: string | null;
  formatted?: string;
  sourceType?: SourceCandidateType | "user_document";
};

export type GenerateResponse = {
  id: string;
  mode: EditorialMode;
  provider: "mock" | "live";
  citationStyle: CitationStyle;
  title: string;
  dek: string;
  outline: string[];
  sections: ArticleSection[];
  citations: Citation[];
  warnings: string[];
  citationAudit?: {
    status: "passed" | "warning" | "failed";
    checkedSentences: number;
    severeUncitedClaims: string[];
    possibleUncitedClaims: string[];
  };
  policyAudit?: {
    status: "passed" | "warning" | "failed";
    checks: {
      title: boolean;
      noForbiddenFormality: boolean;
      executiveSummary: boolean;
      eventAnalysis: boolean;
      scenarioAndTimeline: boolean;
      coordinationAndLongTermPolicy: boolean;
    };
    errors: string[];
    warnings: string[];
  };
  analysisFramework?: {
    purpose: "senior_policy_advisory";
    libraryVersion: string;
    theories: Array<{
      id: string;
      name: string;
      role: "primary" | "complementary" | "counter";
      canonicalAttribution: string;
      canonicalReferences: string[];
    }>;
  };
  review: {
    status: "passed" | "skipped" | "failed";
    model: string;
    issuesFixed: string[];
    note?: string;
  };
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    estimated: boolean;
  };
};

export interface AiProvider {
  plan(request: GenerateRequest): Promise<EditorialPlan>;
  generate(request: GenerateRequest): Promise<GenerateResponse>;
}
