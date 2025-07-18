import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateAutoFillData, generateColumn } from "./services/openai";
import { insertColumnSchema } from "@shared/schema";
import multer from "multer";
import { z } from "zod";

interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req: any, file: any, cb: any) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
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

      const result = await generateAutoFillData({ keyword: keyword.trim() });
      res.json(result);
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
      
      // Generate column content using AI
      const columnContent = await generateColumn({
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
        content: columnContent,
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

  const httpServer = createServer(app);
  return httpServer;
}
