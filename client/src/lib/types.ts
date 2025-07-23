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
  writingStyle?: string;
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
