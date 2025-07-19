import OpenAI from "openai";
import { analyzeReferenceImageWithGemini, generateAdImageWithGemini } from "./gemini.js";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface AdGenerationData {
  platform: string;
  format: string;
  businessBrief: string;
  headline?: string;
  ctaText?: string;
  targetKeywords?: string;
  tone?: string;
  businessInfo?: any;
  referenceImage?: any; // Multer file object
}

export interface AdContentResult {
  textContent: {
    headline: string;
    title?: string;
    bodyText: string;
    description?: string;
    ctaText: string;
    hashtags: string[];
  };
  preview: string;
  imageUrl?: string;
}

export async function generateAdContent(adData: AdGenerationData): Promise<AdContentResult> {
  try {
    // Analyze reference image if provided
    let referenceAnalysis = "";
    console.log('Checking reference image:', !!adData.referenceImage);
    
    if (adData.referenceImage && adData.referenceImage.buffer) {
      console.log('Reference image found, analyzing with Gemini...');
      try {
        referenceAnalysis = await analyzeReferenceImageWithGemini(
          adData.referenceImage.buffer, 
          adData.referenceImage.mimetype
        );
        console.log('Reference analysis result:', referenceAnalysis.substring(0, 200) + '...');
      } catch (imageError) {
        console.log('Reference image analysis failed:', imageError);
        // Continue without reference analysis
      }
    } else {
      console.log('No reference image provided or invalid format');
    }

    // Generate text content with reference analysis
    const textPrompt = createAdTextPrompt(adData, referenceAnalysis);
    
    const textResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "당신은 한국 학원업계 전문 마케팅 카피라이터입니다. 각 플랫폼에 최적화된 매력적인 광고 카피를 작성합니다. JSON 형식으로만 응답해주세요."
        },
        {
          role: "user", 
          content: textPrompt
        }
      ],
      response_format: { type: "json_object" },
    });

    const textContent = JSON.parse(textResponse.choices[0].message.content || "{}");

    // Generate image if needed
    let imageUrl: string | undefined;
    if (adData.format !== "text-only") {
      try {
        const imagePrompt = createImagePrompt(adData, textContent, referenceAnalysis);
        console.log('Generating image with Gemini...');
        imageUrl = await generateAdImageWithGemini(imagePrompt, referenceAnalysis);
        console.log('Gemini image generation successful');
      } catch (imageError) {
        console.log('Gemini image generation failed, falling back to DALL-E:', imageError);
        try {
          // Fallback to OpenAI DALL-E
          const imageResponse = await openai.images.generate({
            model: "dall-e-3",
            prompt: imagePrompt,
            n: 1,
            size: "1024x1024",
            quality: "standard",
          });
          imageUrl = imageResponse.data[0].url;
          console.log('DALL-E fallback successful');
        } catch (dalleError) {
          console.log('Both image generation methods failed:', dalleError);
          // Continue without image
        }
      }
    }

    // Create preview
    const preview = createPreview(adData, textContent);

    return {
      textContent,
      preview,
      imageUrl
    };

  } catch (error) {
    console.error('OpenAI ad generation error:', error);
    throw new Error('광고 콘텐츠 생성에 실패했습니다');
  }
}

async function analyzeReferenceImage(imageFile: any): Promise<string> {
  try {
    const base64Image = imageFile.buffer.toString('base64');
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "이 광고 이미지를 분석하여 다음 요소들을 설명해주세요:\n1. 전체적인 디자인 스타일과 색상 톤\n2. 텍스트 레이아웃과 폰트 스타일\n3. 시각적 요소와 구성\n4. 타겟 오디언스에게 전달하려는 메시지\n5. 감정적 어필 방식\n\n새로운 광고를 만들 때 참고할 수 있도록 구체적으로 분석해주세요."
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${imageFile.mimetype};base64,${base64Image}`
              }
            }
          ]
        }
      ],
      max_tokens: 500,
    });

    return response.choices[0].message.content || "";
  } catch (error) {
    console.error('Reference image analysis error:', error);
    throw new Error('레퍼런스 이미지 분석에 실패했습니다');
  }
}

function createAdTextPrompt(adData: AdGenerationData, referenceAnalysis?: string): string {
  const platformSpecs = getPlatformSpecs(adData.platform);
  
  return `
다음 조건에 맞는 ${adData.platform} 광고 콘텐츠를 JSON 형식으로 생성해주세요:

**사업 정보:**
${adData.businessBrief}

**플랫폼:** ${adData.platform}
**형식:** ${adData.format}
**타겟 키워드:** ${adData.targetKeywords || '없음'}
**톤앤매너:** ${adData.tone || '전문적이고 신뢰감 있는'}

**플랫폼별 요구사항:**
${platformSpecs}

${referenceAnalysis ? `**레퍼런스 광고 분석:**
${referenceAnalysis}

위 레퍼런스의 효과적인 요소들을 참고하여 새로운 광고를 제작해주세요.` : ''}

다음 JSON 형식으로 응답해주세요:
{
  "headline": "메인 헤드라인 (${getPlatformLimits(adData.platform).headline}자 이내)",
  "title": "제목 (${getPlatformLimits(adData.platform).title}자 이내)",
  "bodyText": "본문 내용 (${getPlatformLimits(adData.platform).body}자 이내)",
  "description": "상세 설명 (${getPlatformLimits(adData.platform).description}자 이내)",
  "ctaText": "${adData.ctaText || 'CTA 텍스트'}",
  "hashtags": ["관련", "해시태그", "5개"]
}

학원업계의 특성을 고려하여 학부모의 관심을 끌고 신뢰감을 주는 내용으로 작성해주세요.
`;
}

function createImagePrompt(adData: AdGenerationData, textContent: any, referenceAnalysis?: string): string {
  let prompt = `${adData.businessBrief}에 대한 전문적이고 깔끔한 한국어 교육 광고 이미지를 생성해주세요.

스타일: 현대적, 신뢰감 있는, 교육적
포함 요소: 한국어 텍스트 요소, 교육 관련 심볼, 전문적인 색상 조합 (파란색, 흰색, 초록색 계열)
제목: "${textContent.headline || textContent.title}"
설명: "${textContent.bodyText}"
버튼: "${textContent.ctaText}"
피해야 할 요소: 복잡한 디자인, 너무 많은 텍스트, 비전문적인 요소
형식: 정사각형 비율, ${adData.platform} 플랫폼에 적합
한국 학부모들이 교육 서비스를 선택할 때 전문성과 신뢰감을 느낄 수 있어야 합니다.`;

  return prompt;
}

function createPreview(adData: AdGenerationData, textContent: any): string {
  const platform = adData.platform.toUpperCase();
  let preview = `[${platform} - ${adData.format}]\n\n`;
  
  if (textContent.headline) {
    preview += `📢 ${textContent.headline}\n\n`;
  }
  
  if (textContent.title && textContent.title !== textContent.headline) {
    preview += `📌 ${textContent.title}\n\n`;
  }
  
  preview += `${textContent.bodyText}\n\n`;
  
  if (textContent.description) {
    preview += `${textContent.description}\n\n`;
  }
  
  preview += `👉 ${textContent.ctaText}\n\n`;
  
  if (textContent.hashtags && textContent.hashtags.length > 0) {
    preview += `${textContent.hashtags.join(' ')}`;
  }
  
  return preview;
}

function getPlatformSpecs(platform: string): string {
  switch (platform.toLowerCase()) {
    case 'meta':
      return `
- 헤드라인: 눈에 띄는 짧은 문구
- 본문: 감정적 어필과 구체적 혜택 강조
- CTA: 명확한 행동 유도
- 이미지: 1:1 또는 9:16 비율`;
    
    case 'google':
      return `
- 제목: 검색 키워드 포함
- 설명: 구체적 정보와 차별화 포인트
- 확장: 추가 정보 제공
- 키워드 최적화 필수`;
      
    case 'kakao':
      return `
- 친근하고 접근하기 쉬운 톤
- 지역 기반 정보 포함
- 카카오톡 특성에 맞는 간결한 메시지
- 이모지 활용 가능`;
      
    case 'flyer':
      return `
- 시각적 임팩트 중시
- 핵심 정보 강조
- 연락처 정보 필수
- 오프라인 특성 고려`;
      
    default:
      return '플랫폼 특성에 맞는 최적화된 콘텐츠';
  }
}

function getPlatformLimits(platform: string) {
  switch (platform.toLowerCase()) {
    case 'meta':
      return { headline: 25, title: 40, body: 125, description: 30 };
    case 'google':
      return { headline: 30, title: 30, body: 80, description: 90 };
    case 'kakao':
      return { headline: 20, title: 25, body: 400, description: 50 };
    case 'flyer':
      return { headline: 15, title: 20, body: 200, description: 100 };
    default:
      return { headline: 30, title: 40, body: 150, description: 80 };
  }
}