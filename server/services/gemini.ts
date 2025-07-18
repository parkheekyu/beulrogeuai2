import { GoogleGenAI } from "@google/genai";

// DON'T DELETE THIS COMMENT
// Follow these instructions when using this blueprint:
// - Note that the newest Gemini model series is "gemini-2.5-flash" or gemini-2.5-pro"
//   - do not change this unless explicitly requested by the user

// This API key is from Gemini Developer API Key, not vertex AI API Key
const apiKey = process.env.GEMINI_API_KEY || "REMOVED_API_KEY";
const ai = new GoogleGenAI({ apiKey });

interface AutoFillRequest {
  keyword: string;
}

interface AutoFillResponse {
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
  businessProfile: {
    writerName: string;
    businessName: string;
    position: string;
    experience: string;
    achievements: string;
    specialties: string;
    differentiators: string;
    credentials: string;
    contact: string;
  };
}

export async function generateAutoFillData(request: AutoFillRequest): Promise<AutoFillResponse> {
  const { keyword } = request;
  
  const prompt = `"${keyword}"라는 키워드를 기반으로 칼럼 작성 정보를 JSON 형식으로 생성해주세요.

응답 형식:
{
  "mainKeyword": "${keyword}",
  "relatedKeywords": "관련키워드1, 관련키워드2, 관련키워드3, 관련키워드4, 관련키워드5",
  "topic": "주제 설명",
  "title": "${keyword} 관련 매력적인 제목",
  "subtitles": ["방법1", "방법2", "방법3"],
  "category": "speech",
  "targetAudience": "${keyword}에 관심있는 사람들",
  "problem": "${keyword} 관련 주요 문제점",
  "solution": "${keyword} 해결 방법",
  "actionInduction": "전문가 상담 받기",
  "businessProfile": {
    "writerName": "김전문",
    "businessName": "${keyword} 전문 센터",
    "position": "대표 전문가",
    "experience": "10년 경력의 ${keyword} 전문가",
    "achievements": "1000명 이상 성공 사례",
    "specialties": "${keyword} 관련 전문 분야",
    "differentiators": "차별화된 접근 방법",
    "credentials": "관련 자격증",
    "contact": "1588-0000"
  }
}

위 형식으로만 응답하고 다른 텍스트는 포함하지 마세요.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            mainKeyword: { type: "string" },
            relatedKeywords: { type: "string" },
            topic: { type: "string" },
            title: { type: "string" },
            subtitles: { 
              type: "array",
              items: { type: "string" }
            },
            category: { type: "string" },
            targetAudience: { type: "string" },
            problem: { type: "string" },
            solution: { type: "string" },
            actionInduction: { type: "string" },
            businessProfile: {
              type: "object",
              properties: {
                writerName: { type: "string" },
                businessName: { type: "string" },
                position: { type: "string" },
                experience: { type: "string" },
                achievements: { type: "string" },
                specialties: { type: "string" },
                differentiators: { type: "string" },
                credentials: { type: "string" },
                contact: { type: "string" }
              },
              required: ["writerName", "businessName", "position", "experience", "achievements", "specialties", "differentiators", "credentials", "contact"]
            }
          },
          required: ["mainKeyword", "relatedKeywords", "topic", "title", "subtitles", "category", "targetAudience", "problem", "solution", "actionInduction", "businessProfile"]
        }
      },
      contents: prompt,
    });

    const content = response.text;
    if (!content) {
      throw new Error("No content received from Gemini");
    }

    return JSON.parse(content);
  } catch (error) {
    console.error('Gemini auto-fill error:', error);
    throw new Error(`AI 자동 추천 중 오류가 발생했습니다: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

interface ColumnGenerationRequest {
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
  businessProfile: {
    writerName: string;
    businessName: string;
    position: string;
    experience: string;
    achievements: string;
    specialties: string;
    differentiators: string;
    credentials: string;
    contact: string;
  };
  pdfContent?: string;
}

export async function generateColumn(request: ColumnGenerationRequest): Promise<string> {
  const {
    mainKeyword,
    relatedKeywords,
    topic,
    title,
    subtitles,
    category,
    targetAudience,
    problem,
    solution,
    actionInduction,
    businessProfile,
    pdfContent
  } = request;

  const relatedKeywordsList = relatedKeywords.split(',').map(k => k.trim()).filter(k => k);
  
  const prompt = `다음 조건에 맞는 전문적인 칼럼을 작성해주세요.

**글쓴이 정보:**
- 이름: ${businessProfile.writerName}
- 소속: ${businessProfile.businessName}
- 직책: ${businessProfile.position}
- 경력: ${businessProfile.experience}
- 주요 성과: ${businessProfile.achievements}
- 전문 분야: ${businessProfile.specialties}
- 차별점: ${businessProfile.differentiators}
- 자격증/인증: ${businessProfile.credentials}
- 연락처: ${businessProfile.contact}

**기본 정보:**
- 목표 키워드: ${mainKeyword} (제목에 1회, 본문에 5회 총 6회 사용)
- 연관 키워드: ${relatedKeywordsList.join(', ')} (본문 전체에 자연스럽게 분산 배치)
- 주제: ${topic}
- 제목: ${title}
- 카테고리: ${category}

**타겟 및 문제:**
- 타겟 독자: ${targetAudience}
- 핵심 문제: ${problem}
- 해결 방향: ${solution}
- 액션 유도: ${actionInduction}

**구조 요구사항:**
소제목 1: ${subtitles[0]}
소제목 2: ${subtitles[1]}
소제목 3: ${subtitles[2]}

**작성 가이드라인:**
1. 2000-3000자 분량으로 작성
2. 중학생도 이해할 수 있는 쉬운 언어 사용
3. 구체적인 사례와 비유 활용
4. 목표 키워드 "${mainKeyword}"를 제목에 1회, 본문에 5회 자연스럽게 배치
5. 연관 키워드들을 본문 전체에 고르게 분산 배치
6. 글쓴이 정보를 활용하여 가치입증 부분을 개인화하여 작성

**칼럼 구조:**
① 도입부:
- 가치입증: 글쓴이의 이름, 소속, 경력, 성과를 자연스럽게 활용하여 전문성 강조
- 마인드 리딩: 독자의 현재 상황 공감
- 공감: 개인적 경험 공유 (글쓴이의 전문성과 연결)
- 문제해결: 해결책 제시 예고
- 보상: 읽을 때의 혜택

② 본론부 (각 소제목별):
- 주장: 핵심 메시지
- 근거: 이론적 배경 (글쓴이의 전문성 활용)
- 사례/스토리/예시: 구체적 방법
- 결론: 요약 및 강조

③ 결론부:
- 암시: 깨달음 유도
- 독려: 행동 촉구 (연락처 정보 자연스럽게 포함)
- 기대: 추가 콘텐츠 안내

${pdfContent ? `**참고자료:**\n${pdfContent}` : ''}

위 조건을 모두 만족하는 완성된 칼럼을 작성해주세요. 글쓴이의 개인적인 브랜딩과 전문성이 자연스럽게 드러나도록 하고, 독자가 끝까지 읽고 싶어하는 매력적인 내용으로 구성해주세요.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      contents: prompt,
    });

    const content = response.text;
    if (!content) {
      throw new Error("No content received from Gemini");
    }

    return content;
  } catch (error) {
    console.error('Gemini column generation error:', error);
    throw new Error(`칼럼 생성 중 오류가 발생했습니다: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

interface ContentExtractionRequest {
  query: string;
}

interface ContentIdea {
  title: string;
  description: string;
  targetAudience: string;
  keywords: string[];
  hook: string;
  outline: string[];
  trend: string;
}

interface ContentExtractionResponse {
  mainTopic: string;
  contentIdeas: ContentIdea[];
  trendAnalysis: string;
  marketInsights: string;
  recommendations: string;
}

export async function extractContent(request: ContentExtractionRequest): Promise<ContentExtractionResponse> {
  const { query } = request;
  
  const prompt = `"${query}"에 대한 심도 있는 글감 추출을 위해 다음 조건으로 분석해주세요:

1. **주제 분석**: "${query}"의 핵심 주제와 키워드 분석
2. **트렌드 분석**: 2024년 현재 이 주제의 트렌드와 동향
3. **시장 인사이트**: 타겟 독자, 관심사, 니즈 분석
4. **글감 아이디어**: 5개의 구체적인 글감 추출

각 글감마다 다음을 포함해주세요:
- 매력적인 제목
- 상세한 설명
- 타겟 독자
- 관련 키워드 (5개)
- 후킹 포인트
- 3-5개의 개요
- 현재 트렌드와의 연관성

응답 형식:
{
  "mainTopic": "주제명",
  "contentIdeas": [
    {
      "title": "매력적인 제목",
      "description": "상세한 설명",
      "targetAudience": "타겟 독자",
      "keywords": ["키워드1", "키워드2", "키워드3", "키워드4", "키워드5"],
      "hook": "후킹 포인트",
      "outline": ["개요1", "개요2", "개요3", "개요4", "개요5"],
      "trend": "트렌드 연관성"
    }
  ],
  "trendAnalysis": "2024년 트렌드 분석",
  "marketInsights": "시장 인사이트와 독자 니즈",
  "recommendations": "콘텐츠 제작 추천 사항"
}

위 JSON 형식으로만 응답해주세요.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            mainTopic: { type: "string" },
            contentIdeas: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  targetAudience: { type: "string" },
                  keywords: {
                    type: "array",
                    items: { type: "string" }
                  },
                  hook: { type: "string" },
                  outline: {
                    type: "array",
                    items: { type: "string" }
                  },
                  trend: { type: "string" }
                }
              }
            },
            trendAnalysis: { type: "string" },
            marketInsights: { type: "string" },
            recommendations: { type: "string" }
          }
        }
      },
      contents: prompt,
    });

    const content = response.text;
    if (!content) {
      throw new Error("No content received from Gemini");
    }

    return JSON.parse(content);
  } catch (error) {
    console.error('Gemini content extraction error:', error);
    throw new Error(`글감 추출 중 오류가 발생했습니다: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}