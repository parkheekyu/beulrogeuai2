import { GoogleGenAI, GenerateContentRequest } from "@google/genai";
import * as fs from "fs";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface AutoFillRequest {
  keyword: string;
}

interface ContentExtractionRequest {
  query: string;
}

interface AdCommandRequest {
  command: string;
  currentElements: any[];
  backgroundColor: string;
  backgroundImage?: string;
}

export async function generateAutoFillData(request: AutoFillRequest) {
  const prompt = `사용자가 "${request.keyword}"라는 키워드로 칼럼을 작성하려고 합니다. 
다음 형식으로 칼럼 작성에 필요한 정보를 추천해주세요:

JSON 형식:
{
  "mainKeyword": "메인 키워드",
  "relatedKeywords": "관련키워드1, 관련키워드2, 관련키워드3, 관련키워드4, 관련키워드5",
  "topic": "칼럼 주제",
  "title": "매력적인 칼럼 제목",
  "subtitles": ["소제목1", "소제목2", "소제목3"],
  "category": "speech",
  "targetAudience": "타겟 독자층",
  "problem": "타겟이 겪는 문제",
  "solution": "제공할 해결책",
  "actionInduction": "행동 유도 문구",
  "businessProfile": {
    "writerName": "작성자명",
    "businessName": "사업체명",
    "position": "직책",
    "experience": "경력 사항",
    "achievements": "주요 성과",
    "specialties": "전문 분야",
    "differentiators": "차별화 요소",
    "credentials": "자격증/인증",
    "contact": "연락처"
  }
}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json"
    }
  });

  const result = JSON.parse(response.text || "{}");
  return result;
}

export async function generateColumn(data: any) {
  const prompt = `다음 정보를 바탕으로 SEO에 최적화된 칼럼을 작성해주세요:

메인 키워드: ${data.mainKeyword}
관련 키워드: ${data.relatedKeywords}
제목: ${data.title}
카테고리: ${data.category}
타겟 독자: ${data.targetAudience}
문제: ${data.problem}
해결책: ${data.solution}
행동 유도: ${data.actionInduction}

작성자 정보:
${data.businessProfile ? Object.entries(data.businessProfile).map(([key, value]) => `${key}: ${value}`).join('\n') : ''}

칼럼은 2000자 이상으로 작성하고, 다음 구조를 따라주세요:
1. 도입부: 독자의 관심을 끄는 문제 제기
2. 본문: 구체적이고 실용적인 해결책 제시
3. 사례: 실제 경험이나 성공 사례
4. 마무리: 행동을 유도하는 결론

키워드 밀도를 고려해서 자연스럽게 키워드를 포함시켜주세요.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt
  });

  return response.text || "";
}

export async function extractContent(request: ContentExtractionRequest) {
  const prompt = `"${request.query}"라는 명령에 기반해 콘텐츠 아이디어를 추출해주세요.
  
다음 JSON 형식으로 응답해주세요:
{
  "mainTopic": "메인 주제",
  "contentIdeas": [
    {
      "title": "콘텐츠 제목",
      "description": "콘텐츠 설명",
      "targetAudience": "타겟 독자",
      "keywords": ["키워드1", "키워드2", "키워드3"],
      "hook": "관심을 끄는 요소",
      "outline": ["개요1", "개요2", "개요3"],
      "trend": "트렌드 분석"
    }
  ],
  "trendAnalysis": "트렌드 분석",
  "marketInsights": "시장 인사이트",
  "recommendations": "추천사항"
}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json"
    }
  });

  const result = JSON.parse(response.text || "{}");
  return result;
}

export async function processAdCommand(request: AdCommandRequest) {
  const prompt = `사용자가 광고 소재 편집 명령을 내렸습니다: "${request.command}"

현재 광고 요소들:
${JSON.stringify(request.currentElements, null, 2)}

현재 배경색: ${request.backgroundColor}
현재 배경 이미지: ${request.backgroundImage || "없음"}

이 명령을 해석해서 광고 요소들을 수정해주세요. 다음 JSON 형식으로 응답하세요:
{
  "elements": [수정된 요소 배열],
  "backgroundColor": "수정된 배경색 (변경이 없으면 기존 값)",
  "backgroundImage": "수정된 배경 이미지 (변경이 없으면 기존 값)"
}

가능한 수정 사항:
- 텍스트 색상 변경 (빨간색, 파란색, 검은색 등)
- 배경색 변경
- 폰트 크기 변경 (크게, 작게)
- 텍스트 내용 변경
- 위치 이동

명령어 예시와 처리:
"제목을 빨간색으로" → 첫 번째 텍스트 요소의 fontColor를 "#ef4444"로 변경
"배경을 파란색으로" → backgroundColor를 "#3b82f6"으로 변경
"폰트를 크게" → 모든 텍스트 요소의 fontSize를 4씩 증가`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json"
    }
  });

  const result = JSON.parse(response.text || "{}");
  return result;
}