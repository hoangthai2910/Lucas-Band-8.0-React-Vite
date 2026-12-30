export interface WritingAnalysis {
  wordCount: number;
  paragraphCount: number;
  sentenceCount: number;
  avgSentenceLength: number;
  tr: number;
  cc: number;
  lr: number;
  gra: number;
  overall: number;
  weakHits: string[];
  strongHits: string[];
  linkerHits: string[];
  hasComplex: boolean;
  hasHedging: boolean;
  recommendations: string[];
}

const WEAK_WORDS = [
  'very good', 'very bad', 'a lot of', 'a lot', 'kids', 'nowadays',
  'big problem', 'more and more', 'many people think', 'in my opinion i think',
  'really', 'things', 'stuff', 'gonna', 'wanna', "don't", "can't", "won't"
];

const STRONG_LEXIS = [
  'mitigate', 'exacerbate', 'sustainable', 'proliferation', 'ubiquitous',
  'detrimental', 'imperative', 'allocate', 'alleviate', 'consequently',
  'furthermore', 'nevertheless', 'conversely', 'whereas', 'although',
  'not only', 'significant', 'substantial', 'resilience', 'comprehensive',
  'empirical', 'viable', 'disparity', 'incentivize', 'foster', 'curb',
  'unprecedented', 'pivotal', 'inevitably', 'predominantly', 'outweigh'
];

const LINKERS = [
  'however', 'furthermore', 'moreover', 'consequently', 'therefore',
  'nevertheless', 'conversely', 'for instance', 'for example', 'in contrast',
  'on the other hand', 'in conclusion', 'although', 'whereas', 'while', 'overall'
];

const clampHalf = (n: number) => Math.max(4.0, Math.min(8.5, Math.round(n * 2) / 2));

export function analyseWriting(text: string, minWords = 250): WritingAnalysis {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const paragraphCount = trimmed ? trimmed.split(/\n+/).filter((p) => p.trim().length > 12).length : 0;
  const sentenceCount = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 4).length || 1 : 0;
  const avgSentenceLength = sentenceCount > 0 ? Math.round(wordCount / sentenceCount) : 0;
  const low = trimmed.toLowerCase();

  const matchList = (list: string[]) =>
    list.filter((item) => new RegExp(`\\b${item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}\\b`, 'i').test(low));

  const weakHits = matchList(WEAK_WORDS);
  const strongHits = matchList(STRONG_LEXIS);
  const linkerHits = matchList(LINKERS);
  const hasComplex = /(although|while|whereas|not only|which|whose|unless|provided that|rather than|despite)/i.test(low);
  const hasHedging = /(likely to|tend to|tends to|may|might|could|potentially|arguably|appears to)/i.test(low);

  const lengthRatio = minWords > 0 ? wordCount / minWords : 1;
  const tr = clampHalf(
    4.5 + (lengthRatio >= 1 ? 2.5 : lengthRatio >= 0.7 ? 1.5 : 0.5) + (paragraphCount >= 3 ? 0.5 : 0) + (hasHedging ? 0.5 : 0)
  );
  const cc = clampHalf(
    4.5 + Math.min(2.0, linkerHits.length * 0.45) + (paragraphCount >= 3 ? 0.5 : 0) + (avgSentenceLength >= 14 && avgSentenceLength <= 28 ? 0.5 : 0)
  );
  const lr = clampHalf(
    5.0 + Math.min(2.5, strongHits.length * 0.42) - Math.min(1.5, weakHits.length * 0.35)
  );
  const gra = clampHalf(
    5.0 + (hasComplex ? 1.5 : 0.5) + (avgSentenceLength >= 15 ? 0.5 : 0) + (hasHedging ? 0.5 : 0) - (weakHits.length > 2 ? 0.5 : 0)
  );
  const overall = clampHalf((tr + cc + lr + gra) / 4);

  const recommendations: string[] = [];
  if (wordCount < minWords) {
    recommendations.push(`Expand your response to at least ${minWords} words (currently ${wordCount}) to avoid a Task Response penalty.`);
  }
  if (paragraphCount < 3) {
    recommendations.push('Organise your essay into clear paragraphs (Introduction, Body 1, Body 2, Conclusion / Overview).');
  }
  if (weakHits.length > 0) {
    recommendations.push(`Replace informal expressions (${weakHits.slice(0, 4).join(', ')}) with precise academic collocations.`);
  }
  if (!hasComplex) {
    recommendations.push('Incorporate subordinate clauses (Although, Whereas, While) or non-defining relative clauses (, which...) to raise Grammatical Range.');
  }
  if (!hasHedging) {
    recommendations.push('Soften absolute claims with academic hedging (is likely to, tend to, arguably) for Band 7.5+ tone.');
  }
  if (linkerHits.length < 3) {
    recommendations.push('Diversify cohesive devices (Consequently, Conversely, For instance, Nevertheless).');
  }
  if (recommendations.length === 0) {
    recommendations.push('Strong academic structure and lexical control. Proofread carefully for subject-verb agreement and articles (a/an/the).');
  }

  return {
    wordCount,
    paragraphCount,
    sentenceCount,
    avgSentenceLength,
    tr,
    cc,
    lr,
    gra,
    overall,
    weakHits,
    strongHits,
    linkerHits,
    hasComplex,
    hasHedging,
    recommendations
  };
}
