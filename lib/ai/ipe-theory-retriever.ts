import type { OriginalRequest } from "./types";
import { IPE_LIBRARY_VERSION, IPE_THEORY_LIBRARY, type IpeTheoryCard, type IpeTheoryId } from "./ipe-theory-library";

export type RetrievedIpeTheory = {
  role: "primary" | "complementary" | "counter";
  score: number;
  matchedTerms: string[];
  card: IpeTheoryCard;
};

export type IpeTheoryContext = {
  version: string;
  purpose: "senior_policy_advisory";
  evidenceBoundary: string;
  selected: RetrievedIpeTheory[];
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/đ/g, "d");
}

function retrievalText(request: OriginalRequest) {
  return normalize([
    request.topic,
    request.thesis,
    request.geography,
    request.articleType,
    ...request.lenses,
    ...(request.approvedPlan?.selectedAspects || []),
  ].join(" "));
}

function scoreCard(card: IpeTheoryCard, text: string) {
  const matchedTerms: string[] = [];
  let score = 0;
  for (const rawTerm of card.triggerTerms) {
    const term = normalize(rawTerm);
    if (text.includes(term)) {
      matchedTerms.push(rawTerm);
      score += term.includes(" ") ? 6 : 3;
    }
  }
  const lensText = normalize(card.vietnamTransmissionChannels.join(" "));
  for (const token of text.split(/[^a-z0-9]+/).filter((item) => item.length >= 5)) {
    if (lensText.includes(token)) score += 1;
  }
  return { score, matchedTerms };
}

function cardById(id: IpeTheoryId) {
  return IPE_THEORY_LIBRARY.find((card) => card.id === id);
}

export function retrieveIpeTheories(request: OriginalRequest): IpeTheoryContext {
  const text = retrievalText(request);
  const ranked = IPE_THEORY_LIBRARY
    .map((card) => ({ card, ...scoreCard(card, text) }))
    .sort((left, right) => right.score - left.score || left.card.nameVi.localeCompare(right.card.nameVi, "vi"));
  const primaries: RetrievedIpeTheory[] = [];
  for (const item of ranked) {
    if (item.score <= 0) continue;
    if (primaries.some((selected) => selected.card.family === item.card.family)) continue;
    primaries.push({ role: primaries.length ? "complementary" : "primary", ...item });
    if (primaries.length === 2) break;
  }
  const fallbackIds: IpeTheoryId[] = ["complex-interdependence", "institutional-political-economy"];
  for (const id of fallbackIds) {
    if (primaries.length >= 2 || primaries.some((item) => item.card.id === id)) continue;
    const card = cardById(id);
    if (!card || primaries.some((item) => item.card.family === card.family)) continue;
    primaries.push({ role: primaries.length ? "complementary" : "primary", score: 0, matchedTerms: [], card });
  }
  const selectedIds = new Set(primaries.map((item) => item.card.id));
  const counterId = primaries.flatMap((item) => item.card.counterFrames).find((id) => !selectedIds.has(id));
  const counterCard = counterId ? cardById(counterId) : undefined;
  const selected = counterCard
    ? [...primaries, { role: "counter" as const, score: 0, matchedTerms: [], card: counterCard }]
    : primaries;
  return {
    version: IPE_LIBRARY_VERSION,
    purpose: "senior_policy_advisory",
    evidenceBoundary: "Khung IPE chỉ dùng để giải thích cơ chế. Mọi sự kiện, số liệu, chính sách hiện hành và nhận định thực chứng về Việt Nam phải được xác nhận bằng nguồn R.",
    selected,
  };
}

export function compactIpeContext(context: IpeTheoryContext) {
  return {
    version: context.version,
    purpose: context.purpose,
    evidenceBoundary: context.evidenceBoundary,
    frameworks: context.selected.map(({ role, score, matchedTerms, card }) => ({
      id: card.id,
      role,
      score,
      matchedTerms,
      nameVi: card.nameVi,
      family: card.family,
      coreMechanism: card.coreMechanism,
      causalChain: card.causalChain,
      diagnosticQuestions: card.diagnosticQuestions,
      vietnamTransmissionChannels: card.vietnamTransmissionChannels,
      policyQuestions: card.policyQuestions,
      limits: card.limits,
      canonicalAttributions: card.canonicalAttributions,
      evidencePolicy: card.evidencePolicy,
    })),
  };
}
