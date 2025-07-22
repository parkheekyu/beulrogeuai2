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
- **Column Generator**: Main feature for creating SEO-optimized articles with keyword analysis integration
- **Hybrid Keyword Analysis**: Two-tier analysis system combining basic search intent with advanced Naver methodology
  - Basic Analysis: Search intent extraction, keyword frequency, forbidden keyword filtering
  - Advanced Analysis: Intent classification, morpheme analysis, co-occurrence networks, TF-IDF, semantic clustering
  - Keyword Recommendation: Smart filtering with copy functionality for marketing compliance
  - Cross-feature Integration: One-click data transfer to column generator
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

- **2025-01-22**: 하이브리드 키워드 분석 시스템 완전 구현
  - 기존 검색의도 분석 + 네이버 고도화 방법론을 결합한 통합 시스템 구축
  - 키워드 추천 기능 복원: 금지 키워드 필터링과 복사 기능을 포함한 형태소 기반 추천
  - 키워드 분석기 ↔ 칼럼 생성기 연동: 검색의도와 키워드를 칼럼 생성기로 자동 전달하는 워크플로 완성
  - intent classification 통합: 고도화 분석의 4가지 의도 분류를 기존 검색의도와 결합하여 더 풍부한 정보 제공
  - 체크박스 선택으로 기본/고도화 분석 선택 가능한 유연한 UI 제공
  - 타입 안정성 강화: MorphemePair, SemanticCluster 인터페이스 추가로 고도화 분석 결과 타입 정의
  - localStorage 기반 데이터 전달: keywordAnalysisData를 통한 페이지 간 데이터 연동 시스템

- **2025-01-22**: 네이버 방법론 기반 고도화 키워드 분석 시스템 구축
  - 키워드 수집 파이프라인: 실시간 로그 수집 → 전처리 → 형태소 분석 → 품사 태깅 → n-gram 추출 → 통계 집계
  - 의도 분류: informational/transactional/navigational/local 4가지 Intent Classification
  - 형태소 분석: 품사별 가중치 적용, 복합어 처리, 불용어 필터링
  - Co-occurrence 네트워크: 윈도우 크기 5 기반 키워드 연관성 분석
  - TF-IDF 중요도 분석: 문서별 키워드 통계적 중요도 계산
  - N-gram 구문 분석: 2-gram, 3-gram 연속 단어 조합 빈도 추출
  - 의미적 클러스터링: 교육_학습, 마케팅_홍보, 상담_컨설팅, 창업_사업, 기술_도구 카테고리 분류
  - advanced_keyword_analyzer.py 완성: 네이버의 키워드 처리 방법론 완전 적용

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