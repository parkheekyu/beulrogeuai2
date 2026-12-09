import type { Express, RequestHandler } from "express";
import session from "express-session";
import connectPg from "connect-pg-simple";
import createMemoryStore from "memorystore";
import { storage } from "./storage";
import { z } from "zod";

// 로그인 스키마
const loginSchema = z.object({
  email: z.string().email("올바른 이메일 주소를 입력하세요"),
  password: z.string().min(1, "비밀번호를 입력하세요")
});

// 회원가입 스키마
const signupSchema = z.object({
  email: z.string().email("올바른 이메일 주소를 입력하세요"),
  name: z.string().min(1, "이름을 입력하세요").max(50, "이름은 50자 이하로 입력하세요"),
  password: z.string().min(6, "비밀번호는 최소 6자 이상이어야 합니다")
});

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  // DATABASE_URL이 없으면(로컬 개발) 메모리 세션 저장소를 쓴다.
  let sessionStore: session.Store;
  if (process.env.DATABASE_URL) {
    const pgStore = connectPg(session);
    sessionStore = new pgStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
      ttl: sessionTtl,
      tableName: "sessions",
    });
  } else {
    const MemoryStore = createMemoryStore(session);
    sessionStore = new MemoryStore({ checkPeriod: 24 * 60 * 60 * 1000 });
  }
  return session({
    secret: process.env.SESSION_SECRET || "simple-auth-secret-key",
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
    },
  });
}

export async function setupSimpleAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());

  // 로그인 API
  app.post('/api/auth/login', async (req: any, res) => {
    try {
      const validatedData = loginSchema.parse(req.body);
      
      // 사용자 찾기
      const user = await storage.getUserByEmail(validatedData.email);
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "이메일 또는 비밀번호가 올바르지 않습니다"
        });
      }

      // 간단한 비밀번호 확인 (실제로는 bcrypt 등을 사용해야 함)
      if (user.password !== validatedData.password) {
        return res.status(401).json({
          success: false,
          message: "이메일 또는 비밀번호가 올바르지 않습니다"
        });
      }

      // 세션에 사용자 정보 저장
      req.session.userId = user.id;
      req.session.user = user;

      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.firstName
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: error.errors[0].message
        });
      }
      res.status(500).json({
        success: false,
        message: "로그인 처리 중 오류가 발생했습니다"
      });
    }
  });

  // 회원가입 API
  app.post('/api/auth/signup', async (req: any, res) => {
    try {
      const validatedData = signupSchema.parse(req.body);
      
      // 기존 사용자 확인
      const existingUser = await storage.getUserByEmail(validatedData.email);
      
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "이미 등록된 이메일입니다"
        });
      }

      // 새로운 사용자 생성
      const user = await storage.createUser({
        id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        email: validatedData.email,
        firstName: validatedData.name,
        lastName: '',
        profileImageUrl: null,
        password: validatedData.password // 실제로는 bcrypt로 해시해야 함
      });

      // 세션에 사용자 정보 저장
      req.session.userId = user.id;
      req.session.user = user;

      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.firstName
        }
      });
    } catch (error) {
      console.error('Signup error:', error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: error.errors[0].message
        });
      }
      res.status(500).json({
        success: false,
        message: "회원가입 처리 중 오류가 발생했습니다"
      });
    }
  });

  // 로그아웃 API
  app.post('/api/auth/logout', (req: any, res) => {
    req.session.destroy((err: any) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: "로그아웃 처리 중 오류가 발생했습니다"
        });
      }
      res.json({ success: true });
    });
  });
}

// 간단한 인증 미들웨어
export const isAuthenticated: RequestHandler = async (req: any, res, next) => {
  if (!req.session?.userId) {
    return res.status(401).json({ message: "로그인이 필요합니다" });
  }

  // 사용자 정보 확인
  try {
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: "사용자를 찾을 수 없습니다" });
    }
    
    // req.user를 Replit Auth와 동일한 형태로 설정
    req.user = {
      claims: {
        sub: user.id,
        email: user.email,
        first_name: user.firstName,
        last_name: user.lastName
      }
    };
    
    next();
  } catch (error) {
    console.error('Auth check error:', error);
    res.status(500).json({ message: "인증 확인 중 오류가 발생했습니다" });
  }
};