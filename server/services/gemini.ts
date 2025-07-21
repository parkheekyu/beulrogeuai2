import { GoogleGenAI } from "@google/genai";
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
  const researchInfo = data.researchData ? `

= 전문 지식 조사 결과 =
${data.researchData.key_insights ? `핵심 인사이트:
${data.researchData.key_insights.map((insight: string) => `• ${insight}`).join('\n')}` : ''}

${data.researchData.professional_knowledge ? `전문 지식:
${data.researchData.professional_knowledge.map((knowledge: string) => `• ${knowledge}`).join('\n')}` : ''}

${data.researchData.target_solutions ? `타겟 맞춤 솔루션:
${data.researchData.target_solutions.map((solution: string) => `• ${solution}`).join('\n')}` : ''}

${data.researchData.industry_trends ? `업계 동향:
${data.researchData.industry_trends.map((trend: string) => `• ${trend}`).join('\n')}` : ''}

${data.researchData.actionable_tips ? `실행 가능한 팁:
${data.researchData.actionable_tips.map((tip: string) => `• ${tip}`).join('\n')}` : ''}

${data.researchData.common_mistakes ? `피해야 할 실수:
${data.researchData.common_mistakes.map((mistake: string) => `• ${mistake}`).join('\n')}` : ''}
` : '';

  const prompt = `다음 정보를 바탕으로 전문적이고 권위 있는 칼럼을 작성해주세요:

## 기본 정보
메인 키워드: ${data.mainKeyword}
관련 키워드: ${data.relatedKeywords}
제목: ${data.title}
소제목들: ${data.subtitles.filter((s: string) => s.trim()).join(', ')}
카테고리: ${data.category}
타겟 독자: ${data.targetAudience}
핵심 문제: ${data.problem}
해결책: ${data.solution}
행동 유도: ${data.actionInduction}

## 작성자 프로필
${data.businessProfile ? Object.entries(data.businessProfile)
  .filter(([key, value]) => value && value.toString().trim())
  .map(([key, value]) => `${key}: ${value}`)
  .join('\n') : ''}

${researchInfo}

## 글쓰기 가이드 (반드시 준수)

### 구조화된 작성 프로세스
① **도입부** (가치입증 → 마인드리딩 → 공감 → 문제해결 → 보상)
1. 가치입증: 작성자의 전문성과 경력, 성과를 구체적으로 제시
2. 마인드리딩: 독자의 현재 상황과 고민을 정확히 짚어내기
3. 공감: 작성자 본인의 유사한 경험담으로 공감대 형성
4. 문제해결: 오랜 연구와 경험을 통해 해결책을 찾았다는 점
5. 보상: 이 글을 통해 얻을 수 있는 구체적인 혜택

② **본론부** (각 소제목별 4단계 구조)
소제목마다:
1. 주장: 핵심 메시지 명확하게 제시
2. 근거: 과학적 연구, 통계, 이론적 배경
3. 사례/스토리/예시: 구체적이고 생생한 실제 사례
4. 결론: 실행 가능한 행동지침

③ **결론부** (암시 → 독려 → 기대)
1. 암시: 독자의 변화 가능성에 대한 확신
2. 독려: 구체적인 행동 촉구와 상담 안내
3. 기대: 추후 더 나은 콘텐츠 제공 약속

### 제목 스타일 (반전/구체적 정보/호기심/손실 위기감 활용)
- 통념을 깨는 반전 있는 제목
- 구체적인 숫자와 정보로 강조
- 호기심을 자극하는 도발적 표현
- 손실과 위기감을 자극하는 문구

### SEO 및 상위노출 최적화
- 메인 키워드를 제목 맨 앞에 배치
- 키워드 형태소 변형 5개 이상 자연스럽게 포함
- 소제목(H2)에 키워드 또는 연관 키워드 포함
- 2000-3000자 분량 (중학생도 이해할 수 있는 수준)

### 문체 및 스타일
- 구어체 80% + 문어체 20%
- 단문과 복문 혼합 (단문 30%, 복문 70%)
- 종결어미 '~다'와 '~요' 혼용
- "당신이 만약..." 질문형 문장 3회 이상
- "그렇지만..." 반론 수용 + 응답 구조 2회 이상
- 경험담 1회 이상 포함
- 은유/비유 최소 1회 이상 (구체적 시각화)
- 이모지 사용 금지

### 과학적 근거 제시
- 진화심리학, 뇌과학, 사회심리학 기반
- 실제 연구 논문, 통계 수치, 실험 인용
- 출처 명시 (예: 2019년 하버드 연구에 따르면...)
- 허위 사실, 과장 금지

### 스토리텔링 요소
- 시간과 장소가 있는 구체적 장면 묘사
- 인물, 대사, 갈등, 전환점 포함
- 개인 경험에서 보편적 교훈 도출
- 감정 서사 포함 (창피, 후회, 분노, 깨달음 등)

### 체류 유도 및 참여
- 시각적 구조화 (소제목, 리스트, 인용)
- 핵심 요약, 꿀팁 정리
- 독자 참여 유도 문장
- 구체적 실천 과제 제시

**최종 목표**: 검색엔진 최적화 + 인간적 설득력을 겸비한, 기억에 남는 한 문장이 있는 전문적인 칼럼을 작성하세요.

위의 전문 지식 조사 결과를 적극 활용하여 신뢰성과 권위를 높이고, 독자에게 실질적인 도움이 되는 콘텐츠로 완성해주세요.`;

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

interface ContentResearchRequest {
  topic: string;
  subtitles: string[];
  targetAudience?: string;
  problem?: string;
  category?: string;
  businessProfile?: any;
}

export async function researchContent(request: ContentResearchRequest) {
  const prompt = `다음 정보를 바탕으로 전문적이고 정확한 콘텐츠 작성을 위한 심화 조사를 진행해주세요:

주제: ${request.topic}
소제목들: ${request.subtitles.join(', ')}
타겟 독자: ${request.targetAudience || '일반'}
문제점: ${request.problem || '미정'}
카테고리: ${request.category || '일반'}

다음 JSON 형식으로 전문 지식을 정리해주세요:
{
  "topic": "주제명",
  "expertise_areas": ["관련 전문분야1", "관련 전문분야2", "관련 전문분야3"],
  "key_insights": [
    "핵심 인사이트 1 - 해당 주제의 가장 중요한 통찰",
    "핵심 인사이트 2 - 업계 전문가들이 강조하는 포인트",
    "핵심 인사이트 3 - 최신 연구나 트렌드 반영"
  ],
  "professional_knowledge": [
    "전문 지식 1 - 통계나 데이터 기반 사실",
    "전문 지식 2 - 학술적 근거나 이론적 배경",
    "전문 지식 3 - 실무에서 검증된 방법론"
  ],
  "target_solutions": [
    "타겟 맞춤 솔루션 1 - 독자층에 특화된 해결책",
    "타겟 맞춤 솔루션 2 - 실행 가능한 구체적 방법",
    "타겟 맞춤 솔루션 3 - 단계별 접근 전략"
  ],
  "industry_trends": [
    "업계 동향 1 - 2024년 현재 트렌드",
    "업계 동향 2 - 미래 전망과 변화 방향",
    "업계 동향 3 - 시장 변화와 기회 요인"
  ],
  "common_mistakes": [
    "주의사항 1 - 흔히 범하는 실수와 부작용",
    "주의사항 2 - 피해야 할 접근 방식",
    "주의사항 3 - 오해하기 쉬운 개념"
  ],
  "actionable_tips": [
    "실행팁 1 - 즉시 적용 가능한 방법",
    "실행팁 2 - 효과적인 실천 전략",
    "실행팁 3 - 성공 확률을 높이는 요령"
  ]
}

각 항목은 구체적이고 실용적이며, 신뢰할 수 있는 정보로 작성해주세요. 
특히 ${request.targetAudience || '일반 독자'}가 이해하기 쉽고 실제로 활용할 수 있는 내용으로 구성해주세요.`;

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