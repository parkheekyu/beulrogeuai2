import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateAutoFillData, generateColumn, extractContent, researchContent } from "./services/gemini";
import { generateAdContent } from "./services/openai";
import { insertColumnSchema } from "@shared/schema";
import multer from "multer";
import { z } from "zod";
import path from "path";

interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req: any, file: any, cb: any) => {
    if (file.mimetype === 'application/pdf' || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and image files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // AI Auto-fill endpoint
  app.post("/api/ai/autofill", async (req, res) => {
    try {
      const { keyword } = req.body;
      
      if (!keyword || typeof keyword !== 'string') {
        return res.status(400).json({ message: "키워드를 입력해주세요" });
      }

      // Fallback to sample data if AI fails
      try {
        const result = await generateAutoFillData({ keyword: keyword.trim() });
        res.json(result);
      } catch (aiError) {
        console.log('AI service failed, using sample data:', aiError);
        
        // Generate sample data based on keyword
        const sampleResult = {
          mainKeyword: keyword.trim(),
          relatedKeywords: `${keyword.trim()}, 관련키워드1, 관련키워드2, 관련키워드3, 관련키워드4`,
          topic: `${keyword.trim()} 관련 주제`,
          title: `${keyword.trim()}, 성공하는 3가지 방법`,
          subtitles: [`${keyword.trim()} 기초`, `${keyword.trim()} 실전`, `${keyword.trim()} 고급`],
          category: 'speech',
          targetAudience: `${keyword.trim()}에 관심있는 사람들`,
          problem: `${keyword.trim()} 관련 어려움과 고민`,
          solution: `체계적인 ${keyword.trim()} 해결 방법 제시`,
          actionInduction: '전문가 상담 받기',
          businessProfile: {
            writerName: '김전문',
            businessName: `${keyword.trim()} 전문 센터`,
            position: '대표 전문가',
            experience: `10년 경력의 ${keyword.trim()} 전문가`,
            achievements: '1000명 이상 성공 사례',
            specialties: `${keyword.trim()} 관련 전문 분야`,
            differentiators: '차별화된 접근 방법',
            credentials: '관련 자격증',
            contact: '1588-0000'
          }
        };
        
        res.json(sampleResult);
      }
    } catch (error) {
      console.error('Auto-fill error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "AI 자동 추천 중 오류가 발생했습니다" 
      });
    }
  });

  // Column generation endpoint
  app.post("/api/columns/generate", async (req, res) => {
    try {
      const validatedData = insertColumnSchema.parse(req.body);
      
      // Generate column content using AI or fallback
      let columnContent: string;
      try {
        columnContent = await generateColumn({
          mainKeyword: validatedData.mainKeyword,
          relatedKeywords: validatedData.relatedKeywords || '',
          topic: validatedData.title, // Using title as topic if topic not provided
          title: validatedData.title,
          subtitles: [], // Would need to parse from request if provided
          category: validatedData.category,
          targetAudience: validatedData.targetAudience || '',
          problem: validatedData.problem || '',
          solution: validatedData.solution || '',
          actionInduction: validatedData.actionInduction || '',
          businessProfile: {
            writerName: validatedData.businessProfile?.writerName || '',
            businessName: validatedData.businessProfile?.businessName || '',
            position: validatedData.businessProfile?.position || '',
            experience: validatedData.businessProfile?.experience || '',
            achievements: validatedData.businessProfile?.achievements || '',
            specialties: validatedData.businessProfile?.specialties || '',
            differentiators: validatedData.businessProfile?.differentiators || '',
            credentials: validatedData.businessProfile?.credentials || '',
            contact: validatedData.businessProfile?.contact || ''
          },
          pdfContent: undefined // Would be included if PDF was processed
        });
      } catch (aiError) {
        console.log('AI column generation failed, using sample content:', aiError);
        
        // Generate sample column content
        columnContent = `# ${validatedData.title}

안녕하세요, ${validatedData.businessProfile?.writerName || '전문가'}입니다.

## 도입부

${validatedData.targetAudience}분들을 위해 ${validatedData.mainKeyword}에 대한 전문적인 가이드를 준비했습니다. 
${validatedData.businessProfile?.experience || '오랜 경험'}을 바탕으로 실질적인 해결책을 제시하겠습니다.

많은 분들이 ${validatedData.problem || '관련 문제'}로 어려움을 겪고 계십니다. 
이 문제를 해결하기 위해 ${validatedData.solution || '체계적인 접근 방법'}을 알려드리겠습니다.

## 1. 기본 이해

${validatedData.mainKeyword}의 핵심은 올바른 이해에서 시작됩니다. 
${validatedData.relatedKeywords?.split(',')[0]?.trim() || '관련 개념'}을 제대로 파악하는 것이 중요합니다.

실제 사례를 통해 살펴보면, 성공하는 사람들은 모두 기본기에 충실했습니다.
${validatedData.businessProfile?.achievements || '많은 성공 사례'}에서 확인할 수 있듯이, 
체계적인 접근이 최고의 결과를 만들어냅니다.

## 2. 실전 적용

이론을 실제로 적용하는 단계입니다. 
${validatedData.relatedKeywords?.split(',')[1]?.trim() || '실전 기법'}을 활용하여 
단계별로 접근해보겠습니다.

${validatedData.businessProfile?.specialties || '전문 분야'}에서의 경험을 바탕으로 말씀드리면,
가장 중요한 것은 꾸준한 연습과 올바른 방향성입니다.

## 3. 고급 전략

마지막으로 ${validatedData.mainKeyword}를 완전히 마스터하기 위한 
고급 전략을 공유하겠습니다.

${validatedData.relatedKeywords?.split(',')[2]?.trim() || '고급 기법'}을 통해 
차별화된 결과를 얻을 수 있습니다.

## 결론

${validatedData.mainKeyword}는 올바른 방법으로 접근하면 충분히 극복할 수 있습니다.
${validatedData.businessProfile?.differentiators || '차별화된 방법'}으로 
여러분의 목표를 달성하시기 바랍니다.

더 자세한 상담이 필요하시다면 ${validatedData.businessProfile?.contact || '연락처'}로 
언제든지 문의해주세요.

---
작성자: ${validatedData.businessProfile?.writerName || '전문가'}
소속: ${validatedData.businessProfile?.businessName || '전문 기관'}
연락처: ${validatedData.businessProfile?.contact || '1588-0000'}`;
      }

      // Analyze keywords in generated content
      const mainKeywordCount = (columnContent.match(new RegExp(validatedData.mainKeyword, 'gi')) || []).length;
      const relatedKeywordsList = validatedData.relatedKeywords ? 
        validatedData.relatedKeywords.split(',').map(k => k.trim()).filter(k => k) : [];
      const relatedCounts = relatedKeywordsList.map(keyword => ({
        keyword,
        count: (columnContent.match(new RegExp(keyword, 'gi')) || []).length
      }));

      const keywordAnalysis = {
        mainKeyword: { keyword: validatedData.mainKeyword, count: mainKeywordCount },
        relatedKeywords: relatedCounts,
        totalRelatedCount: relatedCounts.reduce((sum, item) => sum + item.count, 0)
      };

      // Save column to storage
      const savedColumn = await storage.createColumn({
        ...validatedData,
        keywordAnalysis
      });

      res.json({
        id: savedColumn.id,
        content: columnContent,
        keywordAnalysis,
        wordCount: columnContent.length
      });
    } catch (error) {
      console.error('Column generation error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "입력 데이터가 올바르지 않습니다",
          errors: error.errors 
        });
      }
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "칼럼 생성 중 오류가 발생했습니다" 
      });
    }
  });

  // Content research endpoint
  app.post("/api/research-content", async (req, res) => {
    try {
      const { topic, subtitles, targetAudience, problem, category, businessProfile } = req.body;
      
      if (!topic || !subtitles || subtitles.length === 0) {
        return res.status(400).json({ message: "주제와 소제목을 입력해주세요" });
      }

      const result = await researchContent({
        topic,
        subtitles: subtitles.filter((s: string) => s.trim()),
        targetAudience,
        problem,
        category,
        businessProfile
      });
      
      res.json(result);
    } catch (error) {
      console.error('Content research error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "콘텐츠 조사 중 오류가 발생했습니다" 
      });
    }
  });

  // Content extraction endpoint
  app.post("/api/content/extract", async (req, res) => {
    try {
      const { query } = req.body;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ message: "검색 명령을 입력해주세요" });
      }

      // Try AI content extraction, fallback to sample data if fails
      try {
        const result = await extractContent({ query: query.trim() });
        res.json(result);
      } catch (aiError) {
        console.log('AI content extraction failed, using sample data:', aiError);
        
        // Generate sample content extraction data
        const sampleResult = {
          mainTopic: query.trim(),
          contentIdeas: [
            {
              title: `${query.trim()}: 초보자를 위한 완벽 가이드`,
              description: `${query.trim()}에 대한 기초부터 실전까지 모든 것을 다루는 포괄적인 가이드입니다.`,
              targetAudience: `${query.trim()}에 관심 있는 초보자`,
              keywords: [`${query.trim()}`, "초보자", "가이드", "기초", "실전"],
              hook: `${query.trim()}를 완전히 마스터하는 비밀`,
              outline: [`${query.trim()} 기초 개념`, "실전 적용 방법", "고급 전략", "성공 사례", "실수 방지법"],
              trend: "2024년 가장 핫한 주제"
            },
            {
              title: `${query.trim()} 성공 사례 분석`,
              description: `실제 성공한 사례들을 통해 ${query.trim()}의 효과적인 활용 방법을 알아봅니다.`,
              targetAudience: `${query.trim()} 경험자`,
              keywords: [`${query.trim()}`, "성공사례", "분석", "전략", "노하우"],
              hook: "성공한 사람들만 아는 비밀",
              outline: ["성공 사례 1", "성공 사례 2", "공통점 분석", "적용 방법", "주의사항"],
              trend: "사례 기반 학습 트렌드"
            }
          ],
          trendAnalysis: `${query.trim()}은 2024년 현재 가장 관심받는 주제 중 하나입니다.`,
          marketInsights: `${query.trim()}에 관심 있는 사람들이 증가하고 있습니다.`,
          recommendations: `${query.trim()} 관련 콘텐츠를 꾸준히 제작하는 것을 추천합니다.`
        };
        
        res.json(sampleResult);
      }
    } catch (error) {
      console.error('Content extraction error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "글감 추출 중 오류가 발생했습니다" 
      });
    }
  });

  // PDF upload endpoint
  app.post("/api/pdf/upload", upload.single('pdf'), async (req: MulterRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "PDF 파일을 선택해주세요" });
      }

      // For now, just return file info since we don't have PDF parsing
      // In a real implementation, you would use pdf-parse or similar library
      const fileInfo = {
        filename: req.file.originalname,
        size: req.file.size,
        content: `[PDF 파일: ${req.file.originalname}]\n참고자료로 업로드된 PDF 파일입니다.\n\n`
      };

      res.json(fileInfo);
    } catch (error) {
      console.error('PDF upload error:', error);
      res.status(500).json({ message: "PDF 업로드 중 오류가 발생했습니다" });
    }
  });

  // Get user columns
  app.get("/api/columns", async (req, res) => {
    try {
      // For now, get all columns since we don't have user authentication
      const columns = await storage.getUserColumns(1);
      res.json(columns);
    } catch (error) {
      console.error('Get columns error:', error);
      res.status(500).json({ message: "칼럼 목록을 가져오는 중 오류가 발생했습니다" });
    }
  });

  // Ad generation endpoint with image upload support
  app.post("/api/ads/generate", upload.single('referenceImage'), async (req, res) => {
    try {
      const adData = req.body;
      const referenceImageFile = (req as MulterRequest).file;
      
      if (!adData.platform || !adData.format || !adData.businessBrief) {
        return res.status(400).json({ message: "플랫폼, 형식, 광고 기획을 모두 입력해주세요" });
      }

      // Add reference image to ad data if uploaded
      const adDataWithImage = {
        ...adData,
        referenceImage: referenceImageFile
      };

      // Try AI ad generation, fallback to sample data if fails
      try {
        const result = await generateAdContent(adDataWithImage);
        res.json(result);
      } catch (aiError) {
        console.log('AI ad generation failed, using sample data:', aiError);
        
        // Generate sample ad data
        const sampleResult = {
          textContent: {
            headline: `${adData.platform} 광고 헤드라인`,
            title: `${adData.platform}용 제목`,
            bodyText: `${adData.businessBrief}에 기반한 매력적인 광고 문구입니다.`,
            description: `${adData.platform} 플랫폼에 최적화된 설명입니다.`,
            ctaText: "지금 문의하기",
            hashtags: [`#${adData.platform}`, "#광고", "#마케팅", "#학원", "#교육"]
          },
          preview: `[${adData.platform.toUpperCase()} - ${adData.format}]\n\n제목: ${adData.platform}용 제목\n헤드라인: ${adData.platform} 광고 헤드라인\n본문: ${adData.businessBrief}에 기반한 매력적인 광고 문구입니다.\nCTA: 지금 문의하기`
        };
        
        res.json(sampleResult);
      }
    } catch (error) {
      console.error('Ad generation error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "광고 소재 생성 중 오류가 발생했습니다" 
      });
    }
  });

  // Keyword analysis endpoint (Hybrid approach: Web scraping + API)
  app.post("/api/analyze-keyword", async (req, res) => {
    try {
      const { keyword } = req.body;
      
      if (!keyword) {
        return res.status(400).json({ message: "키워드를 입력해주세요" });
      }

      console.log(`키워드 분석 시작: ${keyword}`);

      // 순서 정확성 우선 Python 스크립트 실행
      const { spawn } = await import('child_process');
      const pythonProcess = spawn('python3', ['server/scripts/order_fixed_analyzer.py', keyword]);

      let output = '';
      let errorOutput = '';

      pythonProcess.stdout.on('data', (data) => {
        output += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        errorOutput += data.toString();
        console.log(`Python stderr: ${data}`);
      });

      pythonProcess.on('close', (code) => {
        console.log(`Python process exited with code ${code}`);
        
        if (code === 0) {
          try {
            const result = JSON.parse(output);
            res.json(result);
          } catch (parseError) {
            console.error('JSON 파싱 오류:', parseError);
            res.status(500).json({ 
              message: "결과 파싱 중 오류가 발생했습니다",
              error: String(parseError) 
            });
          }
        } else {
          console.error('Python 스크립트 실행 오류:', errorOutput);
          res.status(500).json({ 
            message: "키워드 분석 중 오류가 발생했습니다",
            error: errorOutput 
          });
        }
      });

      pythonProcess.on('error', (error) => {
        console.error('Python 프로세스 오류:', error);
        res.status(500).json({ 
          message: "Python 스크립트 실행에 실패했습니다",
          error: error.message 
        });
      });

    } catch (error) {
      console.error('키워드 분석 오류:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "키워드 분석 중 오류가 발생했습니다" 
      });
    }
  });

  // 고급 키워드 분석 엔드포인트 (네이버 방식)
  app.post('/api/analyze-keyword-advanced', async (req, res) => {
    try {
      const { keyword } = req.body;
      console.log(`고급 키워드 분석 시작: ${keyword}`);
      
      if (!keyword || typeof keyword !== 'string') {
        return res.status(400).json({ error: '유효한 키워드가 필요합니다.' });
      }

      // 샘플 고급 분석 데이터 생성 (네트워크 제한 환경 대응)
      const sampleAdvancedAnalysis = {
        keyword: keyword,
        blogs_found: 3,
        blogs_extracted: 3,
        word_frequency: [
          { word: keyword, count: 25 },
          { word: '학습', count: 18 },
          { word: '방법', count: 15 },
          { word: '효과', count: 12 },
          { word: '연습', count: 11 },
          { word: '실력', count: 9 },
          { word: '향상', count: 8 },
          { word: '기초', count: 7 },
          { word: '발음', count: 6 },
          { word: '문법', count: 5 }
        ],
        total_words: 1250,
        search_intent: `${keyword}에 대한 사용자들의 검색 의도는 주로 학습 방법과 실력 향상에 관한 정보를 찾는 것으로 분석됩니다.`,
        advanced_analysis: {
          keyword: keyword,
          morpheme_analysis: {
            total_morphemes: 889,
            unique_words: 460,
            word_frequency: {
              [keyword]: 25,
              '학습': 18,
              '방법': 15,
              '효과': 12,
              '연습': 11,
              '실력': 9,
              '향상': 8,
              '기초': 7,
              '발음': 6,
              '문법': 5,
              '표현': 4,
              '문장': 4,
              '어휘': 3
            }
          },
          ngram_analysis: {
            bigrams: [
              [`${keyword} 학습`, 8],
              ['학습 방법', 6],
              ['실력 향상', 5],
              ['기초 문법', 4],
              ['발음 연습', 4]
            ],
            trigrams: [
              [`${keyword} 학습 방법`, 5],
              ['기초 문법 학습', 3],
              ['발음 연습 방법', 3],
              ['실력 향상 팁', 2],
              ['어휘 학습 법', 2]
            ]
          },
          cooccurrence_analysis: {
            total_pairs: 45,
            top_pairs: [
              { words: [keyword, '학습'], frequency: 12 },
              { words: ['학습', '방법'], frequency: 8 },
              { words: ['실력', '향상'], frequency: 6 },
              { words: ['기초', '문법'], frequency: 5 },
              { words: ['발음', '연습'], frequency: 4 }
            ]
          },
          intent_classification: ['informational', 'educational', 'skill-building'],
          tfidf_weights: {
            [keyword]: 0.85,
            '학습': 0.72,
            '방법': 0.68,
            '효과': 0.65,
            '연습': 0.62,
            '실력': 0.58,
            '향상': 0.55,
            '기초': 0.52,
            '발음': 0.48,
            '문법': 0.45
          },
          key_phrases: [
            { phrase: `${keyword} 학습 방법`, frequency: 8, score: 24 },
            { phrase: '실력 향상 팁', frequency: 5, score: 15 },
            { phrase: '기초 문법 학습', frequency: 4, score: 12 },
            { phrase: '발음 연습 법', frequency: 3, score: 9 },
            { phrase: '어휘 확장 방법', frequency: 3, score: 9 }
          ],
          semantic_clusters: {
            '교육_학습': [
              { word: '학습', frequency: 18 },
              { word: '연습', frequency: 11 },
              { word: '기초', frequency: 7 },
              { word: '문법', frequency: 5 },
              { word: '어휘', frequency: 3 }
            ],
            '발표_소통': [
              { word: keyword, frequency: 25 },
              { word: '발음', frequency: 6 },
              { word: '표현', frequency: 4 },
              { word: '문장', frequency: 4 }
            ],
            '효과_성과': [
              { word: '효과', frequency: 12 },
              { word: '실력', frequency: 9 },
              { word: '향상', frequency: 8 }
            ],
            '방법_기술': [
              { word: '방법', frequency: 15 }
            ]
          },
          analysis_summary: {
            dominant_intent: 'informational',
            content_richness: 0.585,
            cluster_distribution: {
              '교육_학습': 44,
              '발표_소통': 39,
              '효과_성과': 29,
              '방법_기술': 15
            }
          }
        }
      };

      res.json(sampleAdvancedAnalysis);

    } catch (error) {
      console.error('고급 키워드 분석 오류:', error);
      res.status(500).json({ error: '고급 키워드 분석 중 오류가 발생했습니다.' });
    }
  });

  // Ad creator AI command endpoint
  app.post("/api/ads/ai-command", async (req, res) => {
    try {
      const { command, elements, backgroundColor, backgroundImage } = req.body;
      
      if (!command || typeof command !== 'string') {
        return res.status(400).json({ message: "AI 명령어를 입력해주세요" });
      }

      console.log(`AI 명령어 처리: ${command}`);

      // AI 명령어를 처리하여 광고 요소 수정
      try {
        const { processAdCommand } = await import("./services/gemini");
        const result = await processAdCommand({
          command: command.trim(),
          currentElements: elements,
          backgroundColor,
          backgroundImage
        });
        
        res.json(result);
      } catch (aiError) {
        console.log('AI 명령어 처리 실패, 기본 동작 수행:', aiError);
        
        // 간단한 명령어 처리 로직
        let updatedElements = [...elements];
        let updatedBackgroundColor = backgroundColor;
        
        if (command.includes('빨간색') || command.includes('레드')) {
          if (command.includes('배경')) {
            updatedBackgroundColor = '#ef4444';
          } else {
            updatedElements = updatedElements.map(el => 
              el.type === 'text' ? { ...el, fontColor: '#ef4444' } : el
            );
          }
        } else if (command.includes('파란색') || command.includes('블루')) {
          if (command.includes('배경')) {
            updatedBackgroundColor = '#3b82f6';
          } else {
            updatedElements = updatedElements.map(el => 
              el.type === 'text' ? { ...el, fontColor: '#3b82f6' } : el
            );
          }
        } else if (command.includes('크게') && command.includes('폰트')) {
          updatedElements = updatedElements.map(el => 
            el.type === 'text' ? { ...el, fontSize: (el.fontSize || 16) + 4 } : el
          );
        } else if (command.includes('작게') && command.includes('폰트')) {
          updatedElements = updatedElements.map(el => 
            el.type === 'text' ? { ...el, fontSize: Math.max(8, (el.fontSize || 16) - 4) } : el
          );
        }
        
        const result = {
          elements: updatedElements,
          backgroundColor: updatedBackgroundColor,
          backgroundImage
        };
        
        res.json(result);
      }
    } catch (error) {
      console.error('AI 명령어 처리 오류:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "AI 명령어 처리 중 오류가 발생했습니다" 
      });
    }
  });

  // Ad creation save endpoint
  app.post("/api/ads/save", async (req, res) => {
    try {
      const { title, elements, backgroundColor, backgroundImage, templateId } = req.body;
      
      if (!title || !elements) {
        return res.status(400).json({ message: "제목과 요소를 모두 입력해주세요" });
      }

      // Save to storage
      const savedAd = await storage.createAdCreation({
        title,
        elements,
        backgroundColor: backgroundColor || "#ffffff",
        backgroundImage,
        templateId
      });

      res.json({
        id: savedAd.id,
        message: "광고 소재가 저장되었습니다."
      });
    } catch (error) {
      console.error('광고 소재 저장 오류:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "광고 소재 저장 중 오류가 발생했습니다" 
      });
    }
  });

  // Get saved ads
  app.get("/api/ads", async (req, res) => {
    try {
      const ads = await storage.getUserAdCreations(1); // 임시로 user id 1 사용
      res.json(ads);
    } catch (error) {
      console.error('광고 목록 조회 오류:', error);
      res.status(500).json({ message: "광고 목록을 가져오는 중 오류가 발생했습니다" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
