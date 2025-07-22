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

  const prompt = `## 최종 작성 규칙
2000자 ~ 3000자 사이로 칼럼을 작성합니다. 중학생도 이해할 수 있는 수준으로 풀어 설명하며, 비유를 적극 활용하세요.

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
각 소제목마다 반드시 다음 4단계 구조를 따르세요:

1. **주장**: 핵심 메시지를 명확하게 제시
2. **근거**: 과학적 연구, 통계, 이론적 배경으로 뒷받침
3. **사례/스토리/예시**: 구체적이고 생생한 실제 사례
   - 환경, 인물, 상황을 구체적으로 묘사
   - 독자가 쉽게 따라할 수 있는 단계별 설명
4. **결론**: 실행 가능한 행동지침

### 결론부 작성 가이드:
다음 3단계로 마무리하세요:

1. **암시**: 독자의 변화 가능성에 대한 확신
   - 비유를 활용한 희망적 메시지
   - 예: "발표불안증을 극복하는 것은 마치 자전거를 익히는 것과 비슷합니다"

2. **독려**: 구체적인 행동 촉구와 1:1 상담 안내
   - 예: "어렵다면 아래 플레이스를 통해 저희에게 1:1 상담을 요청하셔도 좋습니다"

3. **기대**: 추후 더 나은 콘텐츠 제공 약속

## 작성 스타일 가이드:
- 구어체 80% + 문어체 20%
- 단문과 복문 혼합 (단문 30%, 복문 70%)
- 종결어미 '~다'와 '~요' 혼용
- "당신이 만약..." 질문형 문장 3회 이상
- "그렇지만..." 반론 수용 + 응답 구조 2회 이상
- 은유/비유 최소 1회 이상 (자전거, 건축, 정원 등)
- 이모지 사용 금지

## 금지 사항:
- AI 어투 반복, 기계적 문장
- 자극적 제목 (충격적인, 헐, 대박)
- 유사한 문장 반복, 피동형 잉여 표현
- 모호한 단어 (왠지, 어쩌면, 뭔가...)

위의 모든 가이드를 정확히 따라 ${data.title} 제목으로 완성된 칼럼을 작성해주세요. 첨부된 예시들의 톤앤매너와 구성을 참고하여 자연스럽고 전문적인 칼럼을 완성하세요.`;

## 글쓰기 가이드 (반드시 준수)

### 1단계: 구조화된 글쓰기 프로세스

**① 도입부 (가치입증 → 마인드리딩 → 공감 → 문제해결 → 보상)**

1. **가치입증**: 작성자의 전문성과 경력, 성과를 구체적으로 제시
   - 예: "20년 연구경력, 누적 1만여명의 수강생을 배출한"
   - 구체적 수치와 실적으로 신뢰성 확보

2. **마인드리딩**: 독자의 현재 상황과 고민을 정확히 짚어내기
   - 예: "현재 발표를 앞두고 긴장 속에 있을 것 같다"
   - 독자의 내면 상태를 구체적으로 묘사

3. **공감**: ${data.businessProfile?.story ? `작성자의 개인 스토리를 활용한 라포 형성: "${data.businessProfile.story}"을 바탕으로 독자와의 공감대 구축` : '작성자 본인의 유사한 경험담으로 공감대 형성'}
   - 예: "나 또한 과거에 극심한 발표불안으로 고생한 적이 있다"
   - 진정성 있는 개인 경험담 포함

4. **문제해결**: 오랜 연구와 경험을 통해 해결책을 찾았다는 점
   - 예: "지난 20년 간 이것에 관해 연구해왔다. 그리고 해결점을 찾았다"

5. **보상**: 이 글을 통해 얻을 수 있는 구체적인 혜택
   - 예: "이것만 알아도 발표불안을 극복할 수 있다"

**② 본론부 (각 소제목별 4단계 구조)**

각 소제목마다 반드시 다음 구조를 따르세요:
1. **주장**: 핵심 메시지를 명확하게 제시
2. **근거**: 과학적 연구, 통계, 이론적 배경으로 뒷받침
3. **사례/스토리/예시**: 구체적이고 생생한 실제 사례
4. **결론**: 실행 가능한 행동지침

**③ 결론부 (암시 → 독려 → 기대)**

1. **암시**: 독자의 변화 가능성에 대한 확신
2. **독려**: 구체적인 행동 촉구와 1:1 상담 안내
3. **기대**: 추후 더 나은 콘텐츠 제공 약속

### 2단계: 제목 작성 가이드

다음 6가지 스타일 중 적절한 것을 선택하여 제목을 작성하세요:

1. **통념을 깨는 반전 제목**: "학원 많이 다닌다고 성적 오르는 거 아닙니다"
2. **구체적 정보 & 숫자 강조**: "10명 중 8명이 만족한 학원 선택 기준 3가지"
3. **호기심 자극 도발적 제목**: "공부 열심히 하는데 점수 안 오르면 100% '이것' 때문"
4. **손실 & 위기감 자극**: "이것 모르면 학원 다녀도 성적 안 오릅니다"
5. **전문가 & 리뷰 활용**: "전국 1등 학생이 추천하는 학원 선택 기준"
6. **궁금증 유발**: "이것만 지키면 학원 효과 2배 더 볼 수 있습니다"

### 3단계: SEO 최적화 가이드

**[제목(H1) 규칙]**:
- 메인 키워드를 제목 맨 앞에 배치
- 21자 이내로 작성
- 후킹 요소 포함 (낚시 금지)

**[소제목(H2) 규칙]**:
- 각 문단의 핵심 요약
- 키워드 또는 연관 키워드 포함
- SEO 최적화 및 독자 시선 고정

**[키워드 최적화]**:
- 메인 키워드 3-5회 자연스럽게 반복
- 키워드 형태소 변형 최소 5개 이상 포함
- 예: 자존감, 자존감을, 자존감이란, 자존감으로, 자존감의, 자존감에서

### 4단계: 문체 및 스타일 가이드

**[문장 구성]**:
- 구어체 80% + 문어체 20%
- 단문과 복문 혼합 (단문 30%, 복문 70%)
- 종결어미 '~다'와 '~요' 혼용
- 이모지 사용 금지

**[필수 포함 요소]**:
- "당신이 만약..." 질문형 문장 3회 이상
- "그렇지만..." 반론 수용 + 응답 구조 2회 이상
- 개인 경험담 1회 이상
- 은유/비유 최소 1회 이상 (건축, 정원, 동물 등 구체적 시각화)

### 5단계: 과학적 근거 제시

- 진화심리학, 뇌과학, 사회심리학 기반 설명
- 실제 연구 논문, 통계 수치, 실험 결과 인용
- 출처 명시 (예: "2019년 하버드 연구에 따르면...")
- 허위 사실, 과장 엄격히 금지

### 6단계: 스토리텔링 구성

- 시간과 장소가 있는 구체적 장면 묘사
- 인물, 대사, 갈등, 전환점 포함
- 개인 경험에서 보편적 교훈 도출
- 감정 서사 포함 (창피, 후회, 분노, 깨달음 등)

### 7단계: 체류 유도 요소

- 시각적 구조화 (소제목, 리스트, 인용)
- 핵심 요약, 꿀팁 정리
- 독자 참여 유도 문장
- 구체적 실천 과제 제시

### 금지 요소
- AI 어투 반복, 기계적 문장
- 자극적 제목 (충격적인, 헐, 대박)
- 유사한 문장 반복, 피동형 잉여 표현
- 모호한 단어 (왠지, 어쩌면, 뭔가...)

### 최종 작성 기준
- **분량**: 2000-3000자
- **수준**: 중학생도 이해할 수 있는 쉬운 설명
- **목표**: 검색엔진 최적화 + 인간적 설득력
- **핵심**: 기억에 남는 한 문장을 남기는 것

위의 전문 지식 조사 결과를 적극 활용하여 신뢰성과 권위를 높이고, 독자에게 실질적인 도움이 되는 콘텐츠로 완성해주세요. 첨부된 글쓰기 가이드의 모든 단계를 정확히 따라 작성하세요.`;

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