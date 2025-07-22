export interface BusinessProfile {
  writerName: string;
  businessName: string;
  position: string;
  experience: string;
  achievements: string;
  specialties: string;
  differentiators: string;
  credentials: string;
  contact: string;
  story?: string;
}

export interface KeywordAnalysis {
  mainKeyword: { keyword: string; count: number };
  relatedKeywords: { keyword: string; count: number }[];
  totalRelatedCount: number;
}

export interface ColumnData {
  mainKeyword: string;
  relatedKeywords: string;
  searchIntent?: string;
  topic: string;
  title: string;
  subtitles: string[];
  category: string;
  targetAudience: string;
  problem: string;
  solution: string;
  actionInduction: string;
  businessProfile: BusinessProfile;
}

export interface GeneratedColumn {
  id: number;
  content: string;
  keywordAnalysis: KeywordAnalysis;
  wordCount: number;
}

export interface AutoFillResponse {
  mainKeyword: string;
  relatedKeywords: string;
  topic: string;
  title: string;
  subtitles: string[];
  category: string;
  targetAudience: string;
  problem: string;
  solution: string;
  actionInduction: string;
  businessProfile: BusinessProfile;
}

// 키워드 분석 관련 타입들 (lablog 방식)
export interface MorphemePair {
  keyword1: string;
  keyword2: string;
  cnt1: number;
  cnt2: number;
  co_occurrence: number;
  semantic_score: number;
  category1: string;
  category2: string;
  jaccard_similarity: number;
  category?: string;
  tf_score?: number;
}

export interface CategoryStats {
  count: number;
  total_score: number;
  avg_score: number;
  percentage: number;
}

export interface AdvancedMorphemeAnalysis {
  morpheme_pairs: MorphemePair[];
  category_analysis: Record<string, CategoryStats>;
  total_analysis: {
    total_sentences: number;
    unique_keywords: number;
    morpheme_pairs_count: number;
    avg_semantic_score: number;
  };
  keyword_contexts: Record<string, {
    sentences: number[];
    contexts: string[];
    positions: number[];
  }>;
}

export interface BlogContent {
  url: string;
  title: string;
  rank: number;
  content?: string;
}

export interface KeywordAnalysisResult {
  keyword: string;
  blogs_found: number;
  blogs_extracted: number;
  word_frequency: Record<string, number>;
  search_intent: string;
  advanced_morpheme_analysis?: AdvancedMorphemeAnalysis;
  morpheme_pairs?: MorphemePair[];
  blog_contents: BlogContent[];
  total_words: number;
  analysis_method: string;
}
