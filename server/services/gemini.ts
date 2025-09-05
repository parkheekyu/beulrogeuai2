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

## 글쓰기 프로세스 가이드를 참고하여 정보를 생성해주세요:

### 1단계: 기본 구성 요소 설정
- 주제: ${request.keyword} 관련 전문 칼럼
- 제목과 소제목: 반드시 3개의 소제목으로 구성
- 카테고리: 스피치/보이스/면접/성공사례/스피치학원 팁 중 택1
- 타겟 문제 정의: 누구의 문제인지, 무엇이 문제인지, 어떻게 해결할지
- 액션 유도: 전문가 상담이나 추가 칼럼 유도

### 제목 작성 가이드 (6가지 스타일 중 선택):
1. 통념을 깨는 반전: "학원 많이 다닌다고 성적 오르는 거 아닙니다"
2. 구체적 정보 & 숫자 강조: "10명 중 8명이 만족한 학원 선택 기준 3가지"
3. 호기심 자극 도발적: "공부 열심히 하는데 점수 안 오르면 100% '이것' 때문"
4. 손실 & 위기감 자극: "이것 모르면 학원 다녀도 성적 안 오릅니다"
5. 전문가 & 리뷰 활용: "전국 1등 학생이 추천하는 학원 선택 기준"
6. 궁금증 유발: "이것만 지키면 학원 효과 2배 더 볼 수 있습니다"

### 도입부 구성 (5단계):
1. 가치입증: 작성자의 전문성과 경력, 성과를 구체적으로 제시
2. 마인드리딩: 독자의 현재 상황과 고민을 정확히 짚어내기
3. 공감: 작성자 본인의 유사한 경험담으로 공감대 형성
4. 문제해결: 오랜 연구와 경험을 통해 해결책을 찾았다는 점
5. 보상: 이 글을 통해 얻을 수 있는 구체적인 혜택

### 본론부 구성 (각 소제목별 4단계):
1. 주장: 핵심 메시지를 명확하게 제시
2. 근거: 과학적 연구, 통계, 이론적 배경으로 뒷받침
3. 사례/스토리/예시: 구체적이고 생생한 실제 사례
4. 결론: 실행 가능한 행동지침

### 결론부 구성 (3단계):
1. 암시: 독자의 변화 가능성에 대한 확신
2. 독려: 구체적인 행동 촉구와 1:1 상담 안내
3. 기대: 추후 더 나은 콘텐츠 제공 약속

다음 JSON 형식으로 응답해주세요:
{
  "mainKeyword": "${request.keyword}",
  "relatedKeywords": "관련키워드1, 관련키워드2, 관련키워드3, 관련키워드4, 관련키워드5",
  "topic": "칼럼 주제",
  "title": "매력적인 칼럼 제목 (위 6가지 스타일 중 선택)",
  "subtitles": ["소제목1", "소제목2", "소제목3"],
  "category": "스피치/보이스/면접/성공사례/스피치학원 팁 중 택1",
  "targetAudience": "타겟 독자층",
  "problem": "독자들이 직면한 구체적 문제",
  "solution": "제시할 해결책",
  "actionInduction": "독자가 취해야 할 행동",
  "businessProfile": {
    "writerName": "전문가 이름",
    "businessName": "학원/센터명",
    "position": "대표원장/전문강사",
    "experience": "20여 년간 스피치를 연구하며 약 1만 명의 수강생분들과 함께 했습니다",
    "achievements": "최근 5년간 95.5%라는 만족도를 보이며, 강남지역에서 압도적인 인기를 얻고 있습니다",
    "specialties": "발표불안 극복, 스피치 교육, 보이스 트레이닝, 면접 코칭",
    "differentiators": "심리학 기반 접근법으로 근본적인 해결책 제시, 1:1 맞춤형 코칭 시스템",
    "credentials": "스피치 지도사 1급, 심리상담사 2급, NLP 전문가",
    "contact": "1:1 상담 문의",
    "story": "스토리텔링"
  }
}

**중요: 소제목은 반드시 3개만 생성하세요. 첨부된 글쓰기 프로세스를 정확히 따라 구성해주세요.**`;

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

interface ColumnGenerationRequest {
  mainKeyword: string;
  relatedKeywords?: string;
  topic: string;
  title: string;
  subtitles?: string[];
  category: string;
  targetAudience?: string;
  problem?: string;
  solution?: string;
  actionInduction?: string;
  businessProfile: any;
  ctaSettings?: any;
  pdfContent?: string;
  researchData?: any;
  categoryReferences?: string;
  additionalPrompt?: string;
}

export async function generateColumn(data: ColumnGenerationRequest, customPrompt?: string) {
  const categoryReferencesInfo = data.categoryReferences ? `

= 카테고리 레퍼런스 참고 자료 =
다음은 선택된 카테고리의 참고 자료입니다. 이 내용을 참고하여 글쓰기 스타일과 내용 방향성을 반영해주세요:
${data.categoryReferences}
` : '';

  const researchInfo = data.researchData ? `

= 전문 지식 조사 결과 =
${data.researchData.key_insights ? `핵심 인사이트:
${data.researchData.key_insights.map((insight: string) => `• ${insight}`).join('\n')}` : ''}

${data.researchData.subtitle_research ? `

= 소제목별 세부 조사 결과 =
${Object.entries(data.researchData.subtitle_research).map(([key, research]: [string, any]) => `
${research.title}:
- 핵심 개념: ${research.core_concepts?.join(', ') || '없음'}
- 과학적 근거: ${research.scientific_evidence?.join(', ') || '없음'}
- 실용적 방법: ${research.practical_methods?.join(', ') || '없음'}
- 실제 사례: ${research.real_examples?.join(', ') || '없음'}
- 흔한 실수: ${research.common_mistakes?.join(', ') || '없음'}
- 전문가 팁: ${research.expert_tips?.join(', ') || '없음'}
`).join('\n')}` : ''}

${data.researchData.professional_knowledge ? `전문 지식:
${data.researchData.professional_knowledge.map((knowledge: string) => `• ${knowledge}`).join('\n')}` : ''}

${data.researchData.target_solutions ? `타겟 맞춤 솔루션:
${data.researchData.target_solutions.map((solution: string) => `• ${solution}`).join('\n')}` : ''}

${data.researchData.industry_trends ? `업계 동향:
${data.researchData.industry_trends.map((trend: string) => `• ${trend}`).join('\n')}` : ''}

${data.researchData.actionable_tips ? `실행 가능한 팁:
${data.researchData.actionable_tips.map((tip: string) => `• ${tip}`).join('\n')}` : ''}
` : '';

  // 사용자 정의 프롬프트가 있으면 사용, 없으면 기본 프롬프트 사용
  const basePrompt = customPrompt || `## 자연스러운 한국어 글쓰기 규칙`;
  
  const prompt = customPrompt ? customPrompt.replace(/\[메인키워드가 여기에 표시됩니다\]/g, data.mainKeyword || '')
    .replace(/\[관련키워드들이 여기에 표시됩니다\]/g, data.relatedKeywords || '')
    .replace(/\[제목이 여기에 표시됩니다\]/g, data.title || '')
    .replace(/\[소제목들이 여기에 표시됩니다\]/g, data.subtitles?.filter((s: string) => s.trim()).join(', ') || '')
    .replace(/\[카테고리가 여기에 표시됩니다\]/g, data.category || '')
    .replace(/\[타겟독자가 여기에 표시됩니다\]/g, data.targetAudience || '')
    .replace(/\[핵심문제가 여기에 표시됩니다\]/g, data.problem || '')
    .replace(/\[해결책이 여기에 표시됩니다\]/g, data.solution || '')
    .replace(/\[행동유도가 여기에 표시됩니다\]/g, data.actionInduction || '')
    .replace(/\[작성자 프로필 정보가 여기에 표시됩니다\]/g, data.businessProfile ? Object.entries(data.businessProfile)
      .filter(([key, value]) => value && value.toString().trim())
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n') : '') + 
    (categoryReferencesInfo ? `\n\n${categoryReferencesInfo}` : '') +
    (researchInfo ? `\n\n${researchInfo}` : '') +
    (data.ctaSettings && data.ctaSettings.headline ? `\n\n## CTA 설정 정보
콜투액션 헤드라인: ${data.ctaSettings.headline}
콜투액션 설명: ${data.ctaSettings.description}
버튼 텍스트: ${data.ctaSettings.buttonText}
연락처 정보: ${data.ctaSettings.contactInfo}
긴급성 메시지: ${data.ctaSettings.urgency}

결론 부분에 위 CTA 설정 정보를 자연스럽게 녹여서 포함해주세요.` : '') +
    (data.additionalPrompt ? `\n\n## 추가 요청사항
사용자의 추가 요청: ${data.additionalPrompt}
위 추가 요청사항을 칼럼 내용에 자연스럽게 반영해주세요.` : '') : `## 자연스러운 한국어 글쓰기 규칙
반드시 2500자 이하로 칼럼을 작성합니다. 
자연스럽고 매끄러운 한국어로 작성하되, 실제 전문가가 대화하듯 편안하고 친근한 어투를 사용하세요.
문장 간 연결이 부드럽고, 읽는 흐름이 자연스럽도록 작성해주세요.

## 기본 정보
메인 키워드: ${data.mainKeyword}
관련 키워드: ${data.relatedKeywords}
제목: ${data.title}
소제목들: ${data.subtitles?.filter((s: string) => s.trim()).join(', ') || ''}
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

${data.businessProfile?.writingStyle ? `
## 글쓰기 스타일 가이드
말투/어투 예시: ${data.businessProfile.writingStyle}
위의 말투와 어투 예시를 참고하여 자연스럽고 일관성 있게 작성하세요.` : ''}

${categoryReferencesInfo}

${researchInfo}

## 작성 구조 (반드시 준수)

### 도입부 작성 가이드:
작성자 인사로 시작하여 다음 5단계를 자연스럽게 포함하세요:

1. **가치입증**: 작성자의 전문성과 경력, 성과를 구체적으로 제시
   - 예: "안녕하세요. 플러스스피치 대표원장 남현준입니다. 20여 년간 스피치를 연구하며 약 1만 명의 수강생분들과 함께 했습니다."

2. **마인드리딩**: 독자의 현재 상황과 고민을 정확히 짚어내기
   - 독자의 내면 상태를 구체적으로 묘사
   - 예: "현재 발표를 앞두고 긴장 속에 있을 것 같다"

3. **공감**: ${data.businessProfile?.story ? `작성자의 개인 스토리를 활용한 라포 형성: "${data.businessProfile.story}"을 바탕으로 독자와의 공감대 구축` : '작성자 본인의 유사한 경험담으로 공감대 형성'}
   - 진정성 있는 개인 경험담 포함

4. **문제해결**: 오랜 연구와 경험을 통해 해결책을 찾았다는 점
   - 예: "지난 20년 간 이것에 관해 연구해왔다. 그리고 해결점을 찾았다"

5. **보상**: 이 글을 통해 얻을 수 있는 구체적인 혜택
   - 예: "이것만 알아도 발표불안을 극복할 수 있다"

### 본론부 작성 가이드:
반드시 기획된 소제목을 그대로 사용하되, 앞에 번호만 붙여서 작성하세요:
${data.subtitles?.filter((s: string) => s.trim()).map((subtitle: string, index: number) => `${index + 1}. ${subtitle}`).join('\n') || ''}

각 소제목마다 해당 소제목의 조사 결과를 반드시 활용하여 자연스럽게 다음 내용을 포함하되, 구조적 워딩 없이 바로 내용으로 시작하세요:

- 해당 소제목의 핵심 개념과 과학적 근거를 기반으로 핵심 메시지를 자연스럽게 제시
- 조사된 실용적 방법들을 구체적이고 따라하기 쉽게 설명
- 조사된 실제 사례들을 독자가 몰입할 수 있도록 생생하게 스토리텔링
- 조사된 전문가 팁들을 독자 입장에서 쉽게 이해할 수 있도록 친근하게 전달
- 조사된 흔한 실수들을 자연스럽게 언급하며 대안 제시

**문맥 간 자연스러운 연결 지침:**
- 각 문장이 이전 문장의 자연스러운 연장선이 되도록 작성
- 새로운 내용을 소개할 때 "이와 관련해서", "여기서 한 가지 더", "그런데 말이죠" 등 자연스러운 연결어 사용
- 문단 전환 시 갑작스럽지 않고 독자가 예상할 수 있는 흐름으로 이어가기
- 앞서 언급한 내용을 자연스럽게 참조하며 새로운 정보 연결
- 독자의 마음속 질문을 예상해서 그에 대한 답변 형태로 자연스럽게 이어가기
- "아마 이런 생각이 드실 텐데", "혹시 궁금하실 것 같아서" 등 독자 마음 읽기 활용
- 문장과 문장 사이에 논리적 빈틈이 없도록 중간 단계 설명 포함

### 결론부 작성 가이드:
자연스럽게 다음 요소들을 포함하여 마무리하세요:

- 독자의 변화 가능성에 대한 따뜻하고 확신에 찬 격려
- 비유를 활용한 희망적 메시지 (예: "발표불안증을 극복하는 것은 마치 자전거를 익히는 것과 비슷합니다")
- 구체적인 행동 촉구와 1:1 상담 안내를 자연스럽게 연결
- 추후 더 나은 콘텐츠 제공 약속을 따뜻한 어투로 전달

**결론부 흐름 가이드:**
- "지금까지 말씀드린 내용들을 정리해보면..." 같은 뻔한 시작 대신 자연스러운 마무리로 시작
- 독자가 실제로 변화할 수 있다는 확신을 따뜻하고 진정성 있게 전달
- 행동 촉구를 강압적이지 않고 도움을 주고 싶다는 마음으로 표현

## 문맥 흐름 개선 가이드 (반드시 준수):
- 실제 전문가가 개인 상담하듯 자연스럽고 대화적인 어투 사용
- 각 문장이 이전 문장에서 자연스럽게 발전된 내용이 되도록 연결
- 독자가 "아, 맞다 그래서..." "그럼 어떻게..." 같은 생각 흐름을 따라갈 수 있게 구성
- 새로운 개념 도입 시 이전 내용과의 관련성을 명확히 하고 이어가기
- "이 부분에서 중요한 점은", "여기서 놓치기 쉬운 부분이", "그럼 구체적으로" 등 자연스러운 전환어 활용
- 독자의 예상 질문에 선제적으로 답하는 형태로 흐름 구성
- 단문과 복문을 리듬감 있게 배치하되 내용의 자연스러운 흐름 우선
- "여러분도 경험해보셨겠지만", "아마 이런 상황 겪어보셨을 텐데" 등 공감 유발 표현 자연스럽게 포함
- 문단 간 전환도 갑작스럽지 않고 예측 가능한 방향으로 이어가기
- 전체적으로 마치 옆에서 직접 상담받는 듯한 자연스러운 대화 흐름 유지

## 엄격한 금지 사항:
- 마크다운 문법 절대 사용 금지: ##, **, ###, - 등 모든 마크다운 기호
- 구조 워딩 절대 사용 금지: "주장:", "근거:", "사례:", "결론:" 등
- 오글거리는 표현: "놀라운", "마법같은", "혁신적인", "획기적인", "기적같은"
- 딱딱한 AI 어투: "~것입니다", "~하겠습니다", "~드리겠습니다", "~에 대해 설명드리겠습니다"
- 과장된 표현: "정말로", "엄청나게", "완전히", "절대적으로", "100% 확실한"
- 감탄문 연발: "!", "!!!", "정말 대단해요!"
- 뻔한 연결어: "첫째", "둘째", "셋째", "마지막으로"
- 기계적인 문장 시작: "이제 알아보겠습니다", "다음으로 살펴보겠습니다"

## 최종 출력 형식 (반드시 준수):
- 순수 텍스트로만 작성 (마크다운 절대 금지)
- 제목 + 본문만 자연스럽게 구성
- 구조적 워딩 없이 바로 내용으로 시작
- 2500자 이하 엄격 준수

## 최종 확인 사항 (자연스러운 글쓰기 체크리스트):
1. 마크다운 기호(##, **, ###) 절대 사용하지 않기
2. "주장:", "근거:" 같은 구조 워딩 절대 사용하지 않기  
3. 기획된 소제목을 반드시 그대로 사용하되 번호만 붙이기
4. 2500자 이하로 작성하기
5. 딱딱한 AI 어투 없이 자연스럽고 편안한 전문가 톤 사용하기
6. 문장 간 연결이 자연스럽고 논리적으로 이어지는지 확인 (갑작스러운 주제 전환 금지)
7. 독자가 마치 상담을 받는 것처럼 편안하게 읽을 수 있는지 점검
8. 2-3문장마다 적절한 문단 나누기로 가독성 확보
9. 접속사와 연결어를 자연스럽게 활용해 매끄러운 흐름 구성
10. 전체적으로 일관성 있는 어투와 톤 유지
11. 앞 문장에서 언급한 내용을 다음 문장에서 자연스럽게 이어받아 전개
12. 새로운 정보는 이전 내용과의 연관성을 먼저 설명하고 도입

위의 모든 가이드를 정확히 따라 "${data.title}" 제목과 기획된 소제목으로 완성된 칼럼을 작성해주세요.

${data.ctaSettings && data.ctaSettings.headline ? `
## CTA 설정 정보
콜투액션 헤드라인: ${data.ctaSettings.headline}
콜투액션 설명: ${data.ctaSettings.description}
버튼 텍스트: ${data.ctaSettings.buttonText}
연락처 정보: ${data.ctaSettings.contactInfo}
긴급성 메시지: ${data.ctaSettings.urgency}

결론 부분에 위 CTA 설정 정보를 자연스럽게 녹여서 포함해주세요.` : ''}

${data.additionalPrompt ? `
## 추가 요청사항
사용자의 추가 요청: ${data.additionalPrompt}
위 추가 요청사항을 칼럼 내용에 자연스럽게 반영해주세요.` : ''}

중요: 기획된 소제목을 정확히 사용하고, 출력 시 마크다운 형식이나 구조적 워딩 없이 순수 텍스트로만 작성하세요.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      temperature: 0.8,
      topP: 0.9,
      topK: 30,
      maxOutputTokens: 4096,
      candidateCount: 1
    }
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
  const prompt = `다음 정보를 바탕으로 각 소제목별로 세분화된 전문적이고 정확한 콘텐츠 작성을 위한 심화 조사를 진행해주세요:

주제: ${request.topic}
소제목들: ${request.subtitles.join(', ')}
타겟 독자: ${request.targetAudience || '일반'}
문제점: ${request.problem || '미정'}
카테고리: ${request.category || '일반'}

각 소제목에 대해 구체적으로 조사하여 다음 JSON 형식으로 전문 지식을 정리해주세요:
{
  "topic": "주제명",
  "expertise_areas": ["관련 전문분야1", "관련 전문분야2", "관련 전문분야3"],
  "subtitle_research": {
    ${request.subtitles.map((subtitle, index) => `
    "subtitle_${index + 1}": {
      "title": "${subtitle}",
      "core_concepts": ["핵심 개념1", "핵심 개념2", "핵심 개념3"],
      "scientific_evidence": ["과학적 근거1", "과학적 근거2"],
      "practical_methods": ["실용적 방법1", "실용적 방법2", "실용적 방법3"],
      "real_examples": ["실제 사례1", "실제 사례2"],
      "common_mistakes": ["흔한 실수1", "흔한 실수2"],
      "expert_tips": ["전문가 팁1", "전문가 팁2"]
    }`).join(',')}
  },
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
    "업계 동향 1 - 2025년 현재 트렌드",
    "업계 동향 2 - 미래 전망과 변화 방향",
    "업계 동향 3 - 시장 변화와 기회 요인"
  ],
  "actionable_tips": [
    "실행팁 1 - 즉시 적용 가능한 방법",
    "실행팁 2 - 효과적인 실천 전략",
    "실행팁 3 - 성공 확률을 높이는 요령"
  ]
}

각 소제목별로 구체적이고 실용적이며, 신뢰할 수 있는 정보로 작성해주세요. 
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