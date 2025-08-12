export interface CTASettings {
  headline: string;
  description: string;
  buttonText: string;
  contactInfo: string;
  urgency: string;
}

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
  ctaSettings: CTASettings;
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
  ctaSettings: CTASettings;
}

export interface Reference {
  id: number;
  userId: string;
  title: string;
  category: string;
  type: "pdf" | "text";
  content?: string;
  filePath?: string;
  tags?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReferenceFormData {
  title: string;
  category: string;
  type: "pdf" | "text";
  content?: string;
  tags?: string;
  description?: string;
}
