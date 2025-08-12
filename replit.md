# AI Content Generation Platform

## Overview

This is a Korean AI-powered content generation platform built with React, Express, and TypeScript. The application specializes in creating SEO-optimized columns, blogs, and content using OpenAI's GPT models. It features a modern UI built with shadcn/ui components and Tailwind CSS, with a focus on Korean language content creation.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side navigation
- **State Management**: TanStack Query for server state management
- **UI Framework**: shadcn/ui components with Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Build Tool**: Vite for fast development and optimized builds

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **API Structure**: RESTful endpoints with structured error handling
- **Middleware**: Custom logging and JSON parsing middleware

### Database Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Shared schema definitions between client and server
- **Migration**: Drizzle Kit for database migrations
- **Storage**: In-memory storage implementation for development with interface for database abstraction

## Key Components

### AI Content Generation
- **Gemini Integration**: Google Gemini 2.5 Flash model for content generation
- **Auto-fill Feature**: AI-powered form completion based on keywords
- **Column Generation**: Structured content creation with SEO optimization
- **Ad Command Processing**: AI-powered modification of advertising elements through natural language commands
- **Korean Language Support**: Specialized prompts for Korean content

### Content Management
- **Business Profile Management**: Separate tab for managing business information that can be reused across services
- **Content Extractor**: AI-powered content idea extraction from single query commands
- **Column Generator**: Main feature for creating SEO-optimized articles
- **Keyword Analysis**: Real-time keyword density and optimization tracking with forbidden keyword filtering
- **Ad Creator**: Template-based web editor for creating advertising materials with AI command processing
- **PDF Upload**: File processing capability for content extraction

### User Interface
- **Responsive Design**: Mobile-first approach with adaptive layouts
- **Component Library**: Comprehensive UI components with consistent theming
- **Dark Mode Support**: CSS variable-based theming system
- **Accessibility**: Radix UI primitives ensure ARIA compliance

### Shared Types and Validation
- **Schema Validation**: Zod for runtime type checking
- **Shared Types**: Common interfaces between client and server
- **Type Safety**: Full TypeScript coverage with strict configuration

## Data Flow

1. **User Input**: Forms collect content requirements and business information
2. **AI Processing**: OpenAI API generates content based on structured prompts
3. **Content Analysis**: Real-time keyword analysis and SEO optimization
4. **Data Persistence**: Column data stored with business profiles and metadata
5. **Content Display**: Generated content rendered with copy functionality

## External Dependencies

### Core Runtime
- **OpenAI API**: Content generation service
- **Neon Database**: PostgreSQL hosting (configured but not yet implemented)
- **React Query**: Server state synchronization

### UI and Styling
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling framework
- **Lucide React**: Icon library for consistent iconography

### Development Tools
- **Vite**: Build tooling with HMR and optimization
- **TypeScript**: Static type checking and compilation
- **ESBuild**: Fast JavaScript bundling for production

### File Processing
- **Multer**: File upload handling for PDF processing
- **PDF Processing**: Configured for content extraction (implementation pending)

## Deployment Strategy

### Development
- **Local Development**: Vite dev server with Express API proxy
- **Hot Reload**: Full-stack development with automatic reloading
- **Environment Variables**: OpenAI API key and database configuration

### Production Build
- **Client Build**: Vite production build with optimization
- **Server Bundle**: ESBuild compilation to single executable
- **Static Assets**: Served from Express with proper caching headers

### Database Setup
- **Migration Strategy**: Drizzle migrations for schema updates
- **Environment Configuration**: PostgreSQL connection via DATABASE_URL
- **Development Storage**: In-memory implementation for rapid prototyping

## Recent Changes: Latest modifications

- **2025-01-25**: 프롬프트 기반 인터페이스 완전 구축 및 캔버스 소통 시스템 구현
  - AI 자동 추천을 키워드에서 프롬프트 입력창으로 전환: 자세한 요청사항 입력 가능
  - 기존 폼 기반 인터페이스 완전 유지: 분할 레이아웃 제거하고 단일 폼 구조로 복원
  - 캔버스 소통 시스템 추가: 생성 결과에서 실시간 AI 대화로 수정 요청 가능
  - 폼 ↔ 캔버스 자유 전환: "칼럼 생성하기" → 캔버스 표시, "폼으로 돌아가기" → 기존 폼
  - 생성 완료 후 "생성된 칼럼 보기" 버튼으로 언제든 캔버스 재진입 가능
  - Textarea 기반 프롬프트 입력: 구체적이고 상세한 AI 요청으로 정확도 향상

- **2025-01-25**: 칼럼 생성기와 레퍼런스 저장소 카테고리 통합 및 AI 연동 완성
  - 카테고리 완전 통일: 칼럼 생성기와 레퍼런스 저장소가 동일한 5가지 카테고리 사용 (스피치, 보이스, 면접, 성공사례, 스피치학원 팁)
  - AI 프롬프트 레퍼런스 통합: 칼럼 생성 시 선택된 카테고리의 저장된 레퍼런스를 AI가 자동으로 참고하여 글쓰기 스타일과 내용 방향성 반영
  - 데이터베이스 연동: storage.getUserReferences 메서드로 카테고리별 레퍼런스 조회 및 칼럼 생성 API에 통합
  - 백오프 메커니즘: 레퍼런스 조회 실패 시에도 정상적으로 칼럼 생성이 진행되도록 오류 처리 구현
  - 사용자별 데이터 격리: userId 기반으로 개인 레퍼런스만 해당 사용자의 칼럼 생성에 활용되도록 보안 유지

- **2025-01-24**: 간단한 이메일/비밀번호 로그인 시스템 완전 구축
  - 복잡한 Replit Auth 완전 제거: OpenID Connect 인증 시스템 삭제
  - 세션 기반 간단 인증: 이메일/비밀번호만으로 즉시 회원가입 및 로그인
  - 깔끔한 로그인 UI: 하나의 페이지에서 로그인/회원가입 전환 가능
  - 데이터베이스 스키마 업데이트: users 테이블에 password 필드 추가
  - 기존 사이드바 메뉴 유지: 홈, 칼럼생성, 사업체관리, 카피생성, 키워드분석 (5개)
  - 사용자별 데이터 격리 시스템 그대로 유지: 기존 보안 체계 무손실 이전

- **2025-01-23**: 200명 동시 접속 대응 확장성 시스템 구축 완료
  - PostgreSQL 데이터베이스 도입: 동시성 보장 및 데이터 영속성 확보
  - 키워드 분석 큐 시스템 구현: 동시 최대 3개 처리, 네이버 요청 간 2초 간격 제어
  - 사업체 프로필 데이터베이스 테이블 추가: businessProfiles 테이블과 완전한 CRUD API
  - 세션 기반 충돌 방지: Python 스크립트 실행 시 고유 세션 ID로 프로세스 격리
  - 큐 상태 모니터링: /api/queue-status 엔드포인트로 실시간 부하 확인 가능
  - DatabaseStorage로 전환: 메모리 기반에서 PostgreSQL 기반 저장소로 완전 이전

- **2025-01-23**: 사업체 프로필 확장 및 개인화 시스템 구축 완료
  - 말투/어투 필드 추가: 사업체별 고유한 글쓰기 스타일 정의 가능
  - 첨부지식 필드 추가: 전문 지식과 경험을 칼럼에 직접 활용
  - 칼럼 생성기 통합: 저장된 스타일과 지식이 자동으로 반영
  - 소제목별 세분화 조사: 콘텐츠 디벨로퍼가 각 소제목을 구체적으로 분석
  - 기획된 소제목 강제 반영: SEO 콘텐츠 정보와 칼럼 생성 완전 연동

- **2025-01-23**: 칼럼 생성 프롬프트 엄격 규칙 적용 완료
  - 글자수 2500자 이하 강제 제한으로 품질 집중
  - 마크다운 문법 완전 금지: ##, **, ### 등 모든 기호 차단
  - 구조 워딩 완전 제거: "주장:", "근거:", "사례:" 등 절대 사용 금지
  - 오글거리는 표현 차단: "놀라운", "마법같은", "혁신적인" 등 금지
  - 담백하고 직관적인 표현 강제: AI 어투, 과장 표현, 감탄문 연발 차단
  - 3문장마다 2줄 띄우기, "당신" 대신 "여러분" 사용 규칙 적용
  - 순수 텍스트 출력으로 가독성 대폭 향상

- **2025-01-22**: 네이버급 키워드 분석 시스템 완전 구현
  - 네이버 방식 검색의도 분석: Informational/Transactional/Commercial/Navigational 4가지 의도 분류
  - 고도화된 형태소 분석: TF-IDF 스코어링, Co-occurrence 네트워크, 의미적 관련성 분석
  - 키워드 카테고리 분류: education/emotion/action/result/feature 5가지 자동 분류
  - 불용어 제거 및 복합어 처리: 27개 불용어 사전, 단어 길이 가중치, 복합어 보너스
  - 향상된 UI: 카테고리별 색상 코딩, 의미적 관련성 스코어, TF-IDF 점수 표시
  - 문장 단위 공출현 분석: 같은 문장 내 키워드 동시 등장 빈도로 정확한 관련성 측정

- **2025-01-22**: 키워드 분석기 순서 정확성 문제 완전 해결
  - 네이버 검색 결과 순서 정확성 보장: 동적 li.bx 분석으로 모든 키워드 지원
  - .title_link 필터링 적용: 정확한 제목이 있는 블로그만 순서대로 추출
  - order_fixed_analyzer.py 완성: 고정 순서 [3,6,4] 방식에서 동적 감지로 개선
  - 실시간 디버깅 시스템: 각 li.bx 항목별 처리 과정과 성공/실패 여부 상세 로깅
  - "말 잘하는 방법", "서울스피치학원" 등 모든 키워드에서 네이버 검색 순서와 동일한 결과 확인

- **2025-01-22**: AI 자동생성 최적화 및 사업체 프로필 스토리 기능 추가
  - AI 자동생성에서 소제목을 3개로 제한하여 더 집중적이고 효율적인 구조 제공
  - 사업체 프로필에 스토리 필드 추가: schema.ts, types.ts, business-profile.tsx 업데이트
  - 칼럼 생성 시 사업체 스토리를 활용한 라포 형성 시스템 구축
  - 공감 부분에서 개인 스토리 활용을 통한 독자와의 유대감 강화
  - 전체 시스템 안정화: API 통합, 워크플로 연동, 프롬프트 엔진 완성

- **2025-01-22**: 전문 글쓰기 가이드 완전 적용으로 칼럼 생성 시스템 최종 완성
  - 첨부된 상세 글쓰기 가이드 기반 칼럼 생성 프롬프트 완전 재구성
  - 7단계 구조화 프로세스: 도입부(가치입증→마인드리딩→공감→문제해결→보상), 본론부(주장→근거→사례→결론), 결론부(암시→독려→기대)
  - 6가지 제목 스타일 가이드: 반전, 숫자강조, 호기심자극, 위기감, 전문가활용, 궁금증유발
  - SEO 최적화 고도화: 키워드 형태소 변형 5개 이상, H1/H2 최적화, 21자 이내 제목 규칙
  - 문체 스타일 정교화: 구어체 80% + 문어체 20%, 질문형 문장 3회 이상, 반론수용구조 2회 이상
  - 과학적 근거 제시 의무화: 진화심리학/뇌과학/사회심리학 기반, 연구논문 인용, 출처 명시
  - 스토리텔링 구성 강화: 시간/장소 구체적 묘사, 인물/대사/갈등/전환점, 감정서사 포함
  - 2000-3000자 고품질 콘텐츠: 중학생 이해수준, 기억에 남는 한 문장 목표
  - 체류유도 요소 추가: 시각적 구조화, 핵심요약, 독자참여유도, 실천과제 제시
  - 금지요소 명확화: AI 어투, 자극적 제목, 모호한 표현, 유사문장 반복 차단

- **2025-01-21**: Successfully integrated lablog.co.kr morphemeDiagnose API methodology into keyword analyzer
  - Implemented advanced morpheme pair analysis following lablog.co.kr's keyword1/keyword2/cnt1/cnt2 structure
  - Added co-occurrence frequency calculation for keyword relationships within sentence windows
  - Developed semantic clustering system: 교육_학습, 심리_감정, 발표_소통, 면접_취업, 효과_성과 categories
  - Applied semantic weighting system: emotion keywords (2.0x), education (1.6x), career (1.5x), results (1.4x), actions (1.3x)
  - Enhanced UI with morpheme pairs visualization showing keyword relationships and co-occurrence frequencies
  - Successfully tested with "발표불안증": generated pairs like 발표(19)↔공포를(4), cluster analysis showed 심리_감정(52%), 발표_소통(46.3%)
  - Streamlined column generator by removing keyword analysis and progress blocks for cleaner interface
  - Maintained backward compatibility with existing keyword frequency analysis
  - Full integration: web scraping → content extraction → morpheme analysis → semantic clustering → UI display
  
- **2025-01-21**: Content Developer feature implementation and API fix
  - Removed content extractor from sidebar navigation for cleaner UI
  - Added Content Developer block above PDF upload in column generator
  - Implemented 6-category AI research system: 전문분야, 핵심인사이트, 전문지식, 타겟솔루션, 업계동향, 실행팁
  - Fixed all API calling patterns: replaced apiRequest with direct fetch for proper HTTP method handling
  - Integrated research data into column generation workflow for enhanced content quality
  - Updated error handling with proper JSON parsing and HTTP status validation

The application follows a modular architecture with clear separation between client and server code, shared type definitions, and a comprehensive UI component system. The focus on Korean content generation and SEO optimization makes it specialized for the Korean market while maintaining scalability for additional features.