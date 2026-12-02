export type EditorialMode = "synthesis" | "original";

export type SourceInput = {
  id: string;
  label: string;
  kind: "url" | "text";
  content: string;
};

export type SynthesisRequest = {
  mode: "synthesis";
  sources: SourceInput[];
  audience: string;
  angle: string;
  fidelity: "strict" | "balanced" | "adaptive";
  commentaryRatio: number;
  targetLength: number;
};

export type OriginalRequest = {
  mode: "original";
  topic: string;
  thesis: string;
  audience: string;
  geography: string;
  period: string;
  articleType: string;
  lenses: string[];
  evidenceNotes: string;
  targetLength: number;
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
};

export type GenerateResponse = {
  id: string;
  mode: EditorialMode;
  provider: "mock" | "live";
  title: string;
  dek: string;
  outline: string[];
  sections: ArticleSection[];
  citations: Citation[];
  warnings: string[];
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    estimated: boolean;
  };
};

export interface AiProvider {
  generate(request: GenerateRequest): Promise<GenerateResponse>;
}
