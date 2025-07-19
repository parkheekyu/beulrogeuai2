import * as fs from "fs";
import { GoogleGenAI, Modality } from "@google/genai";

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function analyzeReferenceImageWithGemini(imageBuffer: Buffer, mimeType: string): Promise<string> {
  try {
    const contents = [
      {
        inlineData: {
          data: imageBuffer.toString("base64"),
          mimeType: mimeType,
        },
      },
      `이 광고 이미지를 분석하여 다음 요소들을 설명해주세요:
1. 전체적인 디자인 스타일과 색상 톤
2. 텍스트 레이아웃과 폰트 스타일  
3. 시각적 요소와 구성
4. 타겟 오디언스에게 전달하려는 메시지
5. 감정적 어필 방식

새로운 광고를 만들 때 참고할 수 있도록 구체적으로 분석해주세요.`,
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: contents,
    });

    return response.text || "";
  } catch (error) {
    console.error('Gemini image analysis error:', error);
    throw new Error('레퍼런스 이미지 분석에 실패했습니다');
  }
}

export async function generateAdImageWithGemini(
  prompt: string,
  referenceAnalysis?: string,
): Promise<string> {
  try {
    let enhancedPrompt = prompt;
    
    if (referenceAnalysis) {
      enhancedPrompt += `\n\n레퍼런스 스타일 분석: ${referenceAnalysis}
위 레퍼런스의 효과적인 시각적 요소와 디자인 원칙을 참고하여 교육적이고 전문적인 테마를 유지하면서 새로운 광고 이미지를 생성해주세요.`;
    }

    // IMPORTANT: only this gemini model supports image generation
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-preview-image-generation",
      contents: [{ role: "user", parts: [{ text: enhancedPrompt }] }],
      config: {
        responseModalities: [Modality.TEXT, Modality.IMAGE],
      },
    });

    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error('이미지 생성 응답이 없습니다');
    }

    const content = candidates[0].content;
    if (!content || !content.parts) {
      throw new Error('이미지 생성 콘텐츠가 없습니다');
    }

    for (const part of content.parts) {
      if (part.text) {
        console.log('Gemini image generation text:', part.text);
      } else if (part.inlineData && part.inlineData.data) {
        // Return base64 data URL for immediate use
        const mimeType = part.inlineData.mimeType || 'image/png';
        return `data:${mimeType};base64,${part.inlineData.data}`;
      }
    }

    throw new Error('생성된 이미지를 찾을 수 없습니다');
  } catch (error) {
    console.error('Gemini image generation error:', error);
    throw new Error('이미지 생성에 실패했습니다');
  }
}

// Auto-fill functionality
export async function generateAutoFillData(keyword: string): Promise<any> {
  try {
    const prompt = `다음 키워드를 바탕으로 한국 학원업계에 맞는 광고 콘텐츠 아이디어를 JSON 형식으로 제안해주세요: "${keyword}"

다음 형식으로 응답해주세요:
{
  "headline": "매력적인 헤드라인",
  "businessBrief": "사업 기획 설명",
  "targetKeywords": "관련 키워드들",
  "tone": "추천 톤앤매너"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
      },
      contents: prompt,
    });

    const rawJson = response.text;
    return rawJson ? JSON.parse(rawJson) : {};
  } catch (error) {
    console.error('Auto-fill generation error:', error);
    throw new Error('자동 완성 데이터 생성에 실패했습니다');
  }
}

// Column generation
export async function generateColumn(data: any): Promise<any> {
  try {
    const prompt = `다음 정보를 바탕으로 SEO에 최적화된 한국어 칼럼을 작성해주세요:

제목: ${data.title}
키워드: ${data.keywords}
내용: ${data.content}

다음 JSON 형식으로 응답해주세요:
{
  "title": "SEO 최적화된 제목",
  "content": "완성된 칼럼 내용",
  "summary": "요약",
  "keywords": ["키워드1", "키워드2", "키워드3"],
  "seoScore": 85
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
      },
      contents: prompt,
    });

    const rawJson = response.text;
    return rawJson ? JSON.parse(rawJson) : {};
  } catch (error) {
    console.error('Column generation error:', error);
    throw new Error('칼럼 생성에 실패했습니다');
  }
}

// Content extraction
export async function extractContent(query: string): Promise<any> {
  try {
    const prompt = `"${query}"에 대한 콘텐츠 아이디어를 추출하여 다음 JSON 형식으로 제공해주세요:

{
  "ideas": [
    {
      "title": "콘텐츠 제목",
      "description": "설명",
      "type": "콘텐츠 유형",
      "keywords": ["키워드1", "키워드2"]
    }
  ],
  "summary": "전체 요약"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
      },
      contents: prompt,
    });

    const rawJson = response.text;
    return rawJson ? JSON.parse(rawJson) : {};
  } catch (error) {
    console.error('Content extraction error:', error);
    throw new Error('콘텐츠 추출에 실패했습니다');
  }
}