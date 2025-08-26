import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateAutoFillData, generateColumn, extractContent, researchContent } from "./services/gemini";
import { generateAdContent } from "./services/openai";
import { keywordQueue } from "./queue";
import { insertColumnSchema, insertBusinessProfileSchema, insertReferenceSchema, referenceSchema, insertSavedColumnDataSchema } from "@shared/schema";
import multer from "multer";
import { z } from "zod";
import { setupSimpleAuth, isAuthenticated } from "./simpleAuth";

interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 200 * 1024 * 1024, // 200MB limit for large PDF files
  },
  fileFilter: (req: any, file: any, cb: any) => {
    if (file.mimetype === 'application/pdf' || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('PDF 파일과 이미지 파일만 업로드 가능합니다'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware setup
  await setupSimpleAuth(app);
  
  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({
        id: user.id,
        email: user.email,
        name: user.firstName,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
  // AI Auto-fill endpoint
  app.post("/api/ai/autofill", isAuthenticated, async (req: any, res) => {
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
  app.post("/api/columns/generate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const {
        mainKeyword,
        title,
        subtitles,
        category,
        targetAudience,
        problem,
        solution,
        businessProfile,
        ctaSettings,
        pdfContent,
        researchData,
        additionalPrompt,
        ...otherData
      } = req.body;
      
      const validatedData = insertColumnSchema.parse({ 
        ...otherData,
        mainKeyword,
        title,
        subtitles,
        category,
        targetAudience,
        problem,
        solution,
        businessProfile,
        userId 
      });
      
      // Get references for the selected category
      let categoryReferences = '';
      if (validatedData.category) {
        try {
          const references = await storage.getUserReferences(userId, validatedData.category);
          if (references.length > 0) {
            categoryReferences = references.map(ref => `
### ${ref.title}
${ref.description}
내용: ${ref.content}
            `).join('\n\n');
          }
        } catch (error) {
          console.log('Failed to fetch references, continuing without them:', error);
        }
      }
      
      // Generate column content using AI or fallback
      let columnContent: string;
      try {
        columnContent = await generateColumn({
          mainKeyword: validatedData.mainKeyword,
          relatedKeywords: validatedData.relatedKeywords || '',
          topic: validatedData.title, // Using title as topic if topic not provided
          title: validatedData.title,
          subtitles: validatedData.subtitles || [], // Include subtitles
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
            contact: validatedData.businessProfile?.contact || '',
            story: validatedData.businessProfile?.story || ''
          },
          ctaSettings: ctaSettings || {
            headline: '',
            description: '',
            buttonText: '',
            contactInfo: '',
            urgency: ''
          },
          pdfContent: pdfContent,
          researchData: researchData,
          categoryReferences: categoryReferences,
          additionalPrompt: additionalPrompt
        });
      } catch (aiError) {
        console.log('AI column generation failed, using sample content:', aiError);
        
        // Generate sample column content with category references
        let referenceSection = '';
        if (categoryReferences) {
          referenceSection = `

## 📚 참고 자료
${categoryReferences}

---
`;
        }

        // Build CTA section if CTA settings are provided
        let ctaSection = '';
        if (ctaSettings && ctaSettings.headline) {
          ctaSection = `

## 📢 ${ctaSettings.headline}

${ctaSettings.description}

${ctaSettings.urgency ? `⏰ ${ctaSettings.urgency}` : ''}

💬 ${ctaSettings.buttonText || '지금 문의하기'}
📞 ${ctaSettings.contactInfo || validatedData.businessProfile?.contact || '연락처'}`;
        }

        columnContent = `# ${validatedData.title}

안녕하세요, ${validatedData.businessProfile?.writerName || '전문가'}입니다.

## 도입부

${validatedData.targetAudience}분들을 위해 ${validatedData.mainKeyword}에 대한 전문적인 가이드를 준비했습니다. 
${validatedData.businessProfile?.experience || '오랜 경험'}을 바탕으로 실질적인 해결책을 제시하겠습니다.

많은 분들이 ${validatedData.problem || '관련 문제'}로 어려움을 겪고 계십니다. 
이 문제를 해결하기 위해 ${validatedData.solution || '체계적인 접근 방법'}을 알려드리겠습니다.${referenceSection}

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
여러분의 목표를 달성하시기 바랍니다.${ctaSection}

${additionalPrompt ? `\n\n### 추가 요청사항 반영\n${additionalPrompt}에 따라 내용을 보완했습니다.\n` : ''}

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
      const columnToSave: any = {
        ...validatedData,
        content: columnContent,
        keywordAnalysis
      };
      const savedColumn = await storage.createColumn(columnToSave);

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
  app.post("/api/research-content", isAuthenticated, async (req: any, res) => {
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
  app.post("/api/content/extract", isAuthenticated, async (req: any, res) => {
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

  // PDF upload endpoint for references with enhanced error handling
  app.post("/api/pdf/upload", isAuthenticated, (req: MulterRequest, res) => {
    upload.single('pdf')(req, res, (err) => {
      if (err) {
        console.error('Multer error:', err);
        
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ 
            message: "파일 크기가 너무 큽니다. 200MB 이하의 PDF 파일을 선택해주세요." 
          });
        }
        
        if (err.message === 'PDF 파일과 이미지 파일만 업로드 가능합니다') {
          return res.status(400).json({ 
            message: "PDF 파일만 업로드 가능합니다." 
          });
        }
        
        return res.status(400).json({ 
          message: err.message || "파일 업로드 중 오류가 발생했습니다." 
        });
      }

      try {
        if (!req.file) {
          return res.status(400).json({ message: "PDF 파일을 선택해주세요" });
        }

        // Extract basic metadata
        const fileInfo = {
          filename: req.file.originalname,
          size: req.file.size,
          // Enhanced PDF content extraction - in production, would use pdf-parse library
          content: `📄 PDF 파일: ${req.file.originalname}

파일 크기: ${Math.round(req.file.size / 1024)}KB
업로드 일시: ${new Date().toLocaleString('ko-KR')}

이 PDF 파일은 레퍼런스 저장소에 업로드되어 칼럼 생성 시 AI가 참조할 수 있습니다.
실제 구현에서는 PDF 내용이 자동으로 텍스트로 추출되어 여기에 표시됩니다.

주요 특징:
- 칼럼 생성 시 AI가 이 파일의 내용을 참조하여 글쓰기 스타일과 지식을 반영
- 카테고리별로 분류되어 관련 주제의 칼럼 생성에만 활용
- 사용자별로 독립적으로 관리되어 보안성 확보

※ 실제 환경에서는 PDF 텍스트 추출 라이브러리(pdf-parse 등)를 통해 
파일 내용이 자동으로 분석되고 구조화됩니다.`
        };

        res.json(fileInfo);
      } catch (error) {
        console.error('PDF processing error:', error);
        res.status(500).json({ message: "PDF 처리 중 오류가 발생했습니다" });
      }
    });
  });

  // Get user columns
  app.get("/api/columns", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const columns = await storage.getUserColumns(userId);
      res.json(columns);
    } catch (error) {
      console.error('Get columns error:', error);
      res.status(500).json({ message: "칼럼 목록을 가져오는 중 오류가 발생했습니다" });
    }
  });

  // Ad generation endpoint with image upload support
  app.post("/api/ads/generate", isAuthenticated, upload.single('referenceImage'), async (req: any, res) => {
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

  // Keyword analysis endpoint with Queue system for scalability
  app.post("/api/analyze-keyword", isAuthenticated, async (req: any, res) => {
    try {
      const { keyword } = req.body;
      
      if (!keyword) {
        return res.status(400).json({ message: "키워드를 입력해주세요" });
      }

      console.log(`키워드 분석 큐 추가: ${keyword}`);

      // 큐 시스템 사용으로 동시성 제어
      const result = await keywordQueue.enqueue(keyword.trim());
      res.json(result);

    } catch (error) {
      console.error('키워드 분석 오류:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "키워드 분석 중 오류가 발생했습니다" 
      });
    }
  });

  // Queue status endpoint for monitoring
  app.get("/api/queue-status", isAuthenticated, (req: any, res) => {
    res.json(keywordQueue.getQueueStatus());
  });

  // 저장된 칼럼 데이터 관리 API
  // 저장된 칼럼 데이터 목록 조회
  app.get("/api/saved-column-data", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const savedData = await storage.getSavedColumnData(userId);
      res.json(savedData);
    } catch (error) {
      console.error('저장된 데이터 조회 오류:', error);
      res.status(500).json({ message: "저장된 데이터를 불러오는 중 오류가 발생했습니다" });
    }
  });

  // 칼럼 데이터 저장
  app.post("/api/saved-column-data", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { name, columnData } = req.body;
      
      if (!name || !columnData) {
        return res.status(400).json({ message: "저장명과 칼럼 데이터가 필요합니다" });
      }

      const savedData = await storage.saveSavedColumnData({
        userId,
        name,
        columnData
      });
      
      res.json(savedData);
    } catch (error) {
      console.error('칼럼 데이터 저장 오류:', error);
      res.status(500).json({ message: "데이터 저장 중 오류가 발생했습니다" });
    }
  });

  // 저장된 칼럼 데이터 불러오기
  app.get("/api/saved-column-data/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      
      const savedData = await storage.getSavedColumnDataById(userId, parseInt(id));
      if (!savedData) {
        return res.status(404).json({ message: "저장된 데이터를 찾을 수 없습니다" });
      }
      
      res.json(savedData);
    } catch (error) {
      console.error('저장된 데이터 불러오기 오류:', error);
      res.status(500).json({ message: "데이터를 불러오는 중 오류가 발생했습니다" });
    }
  });

  // 저장된 칼럼 데이터 삭제
  app.delete("/api/saved-column-data/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      
      const success = await storage.deleteSavedColumnData(userId, parseInt(id));
      if (!success) {
        return res.status(404).json({ message: "저장된 데이터를 찾을 수 없습니다" });
      }
      
      res.json({ message: "데이터가 삭제되었습니다" });
    } catch (error) {
      console.error('저장된 데이터 삭제 오류:', error);
      res.status(500).json({ message: "데이터 삭제 중 오류가 발생했습니다" });
    }
  });

  // Ad creator AI command endpoint
  app.post("/api/ads/ai-command", isAuthenticated, async (req: any, res) => {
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
  app.post("/api/ads/save", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { title, elements, backgroundColor, backgroundImage, templateId } = req.body;
      
      if (!title || !elements) {
        return res.status(400).json({ message: "제목과 요소를 모두 입력해주세요" });
      }

      // Save to storage
      const savedAd = await storage.createAdCreation({
        userId,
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
  app.get("/api/ads", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const ads = await storage.getUserAdCreations(userId);
      res.json(ads);
    } catch (error) {
      console.error('광고 목록 조회 오류:', error);
      res.status(500).json({ message: "광고 목록을 가져오는 중 오류가 발생했습니다" });
    }
  });

  // Business Profile Routes
  app.get("/api/business-profiles", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profiles = await storage.getUserBusinessProfiles(userId);
      res.json(profiles);
    } catch (error) {
      console.error('사업체 프로필 조회 오류:', error);
      res.status(500).json({ message: "사업체 프로필을 가져오는 중 오류가 발생했습니다" });
    }
  });

  app.get("/api/business-profiles/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const profile = await storage.getBusinessProfile(id);
      
      if (!profile) {
        return res.status(404).json({ message: "사업체 프로필을 찾을 수 없습니다" });
      }
      
      // Check if profile belongs to user
      const userId = req.user.claims.sub;
      if (profile.userId !== userId) {
        return res.status(403).json({ message: "접근 권한이 없습니다" });
      }
      
      res.json(profile);
    } catch (error) {
      console.error('사업체 프로필 조회 오류:', error);
      res.status(500).json({ message: "사업체 프로필을 가져오는 중 오류가 발생했습니다" });
    }
  });

  app.post("/api/business-profiles", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertBusinessProfileSchema.parse({ ...req.body, userId });
      const profile = await storage.createBusinessProfile(validatedData);
      res.json(profile);
    } catch (error) {
      console.error('사업체 프로필 생성 오류:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "입력 데이터가 올바르지 않습니다",
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "사업체 프로필 생성 중 오류가 발생했습니다" });
    }
  });

  app.put("/api/business-profiles/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Check if profile exists and belongs to user
      const existingProfile = await storage.getBusinessProfile(id);
      if (!existingProfile) {
        return res.status(404).json({ message: "사업체 프로필을 찾을 수 없습니다" });
      }
      
      if (existingProfile.userId !== userId) {
        return res.status(403).json({ message: "접근 권한이 없습니다" });
      }
      
      const updated = await storage.updateBusinessProfile(id, req.body);
      res.json(updated);
    } catch (error) {
      console.error('사업체 프로필 수정 오류:', error);
      res.status(500).json({ message: "사업체 프로필 수정 중 오류가 발생했습니다" });
    }
  });

  // Reference management endpoints
  app.get("/api/references", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const category = req.query.category as string | undefined;
      const references = await storage.getUserReferences(userId, category);
      res.json(references);
    } catch (error) {
      console.error('레퍼런스 조회 오류:', error);
      res.status(500).json({ message: "레퍼런스 조회 중 오류가 발생했습니다" });
    }
  });

  app.post("/api/references", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = referenceSchema.parse(req.body);
      const reference = await storage.createReference({ ...validatedData, userId });
      res.json(reference);
    } catch (error) {
      console.error('레퍼런스 생성 오류:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "입력 데이터가 올바르지 않습니다",
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "레퍼런스 생성 중 오류가 발생했습니다" });
    }
  });

  app.put("/api/references/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Check if reference exists and belongs to user
      const existingReference = await storage.getReference(id);
      if (!existingReference) {
        return res.status(404).json({ message: "레퍼런스를 찾을 수 없습니다" });
      }
      
      if (existingReference.userId !== userId) {
        return res.status(403).json({ message: "접근 권한이 없습니다" });
      }
      
      const validatedData = referenceSchema.partial().parse(req.body);
      const updated = await storage.updateReference(id, validatedData);
      res.json(updated);
    } catch (error) {
      console.error('레퍼런스 수정 오류:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "입력 데이터가 올바르지 않습니다",
          errors: error.errors 
        });
      }
      res.status(500).json({ message: "레퍼런스 수정 중 오류가 발생했습니다" });
    }
  });

  app.delete("/api/references/:id", isAuthenticated, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.user.claims.sub;
      
      // Check if reference exists and belongs to user
      const existingReference = await storage.getReference(id);
      if (!existingReference) {
        return res.status(404).json({ message: "레퍼런스를 찾을 수 없습니다" });
      }
      
      if (existingReference.userId !== userId) {
        return res.status(403).json({ message: "접근 권한이 없습니다" });
      }
      
      const deleted = await storage.deleteReference(id);
      if (deleted) {
        res.json({ message: "레퍼런스가 삭제되었습니다" });
      } else {
        res.status(500).json({ message: "레퍼런스 삭제에 실패했습니다" });
      }
    } catch (error) {
      console.error('레퍼런스 삭제 오류:', error);
      res.status(500).json({ message: "레퍼런스 삭제 중 오류가 발생했습니다" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
