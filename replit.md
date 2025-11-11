# AI Content Generation Platform

## Overview
This project is an AI-powered content generation platform specializing in creating SEO-optimized columns, blogs, and marketing content in Korean. Built with React, Express, and TypeScript, it leverages OpenAI's GPT models and Google's Gemini 2.5 Flash for high-quality content creation. The platform aims to provide a comprehensive solution for businesses to generate structured, SEO-friendly content efficiently, focusing on the Korean market. Key capabilities include AI-powered content generation, keyword analysis, business profile management, ad creation, and content extraction, all designed to enhance content quality and user engagement.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack Query
- **UI Framework**: shadcn/ui components with Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Build Tool**: Vite

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **API Structure**: RESTful endpoints with structured error handling
- **Middleware**: Custom logging and JSON parsing

### Database Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Shared schema definitions between client and server
- **Migration**: Drizzle Kit
- **Storage**: In-memory storage for development, abstract interface for production database (PostgreSQL)

### Key Features and Design Decisions
- **AI Content Generation**: Utilizes Google Gemini 2.5 Flash for content, with AI-powered form auto-fill, structured column generation, and natural language ad command processing, specifically optimized for Korean content.
- **Content Management**: Features business profile management for reusing information, AI-powered content idea extraction, a column generator with real-time keyword analysis, and a template-based ad creator.
- **User Interface**: Responsive design with a mobile-first approach, comprehensive UI components from shadcn/ui, dark mode support, and accessibility compliance via Radix UI primitives.
- **Data Flow**: User input is processed by AI, content is analyzed for SEO, persistent data is stored with business profiles, and generated content is displayed with copy functionality.
- **Scalability**: Designed to handle concurrent users with PostgreSQL for data persistence and a keyword analysis queue system.
- **Authentication**: Simple email/password login system with session-based authentication and user data isolation.
- **Content Quality**: Strict prompt rules for column generation enforce quality, length limits, plain text output, and specific stylistic guidelines (e.g., no markdown, specific sentence structures, scientific evidence).
- **Keyword Analysis**: Advanced Korean morpheme analysis, TF-IDF scoring, co-occurrence networks, semantic categorization, and comprehensive UI for visualizing keyword relationships.
- **Custom Prompt Management (GPTs-style)**: Users can create, save, and manage custom writing prompts for different content types (brand blogs, reviews, general columns). Each prompt is tied to a specific content type, allowing users to build specialized writing workflows similar to OpenAI's GPTs. Features include:
  - Multiple saved prompts per user per content type
  - Content type selection (brand_blog, review, column)
  - Default prompt settings per content type
  - Real-time prompt template viewing and editing
  - Persistent storage with database integration

## External Dependencies

### Core Runtime
- **OpenAI API**: Content generation service
- **Google Gemini 2.5 Flash**: Primary AI model for content generation
- **Neon Database**: PostgreSQL hosting (configured for future implementation)

### UI and Styling
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling framework
- **Lucide React**: Icon library

### Development Tools
- **Vite**: Build tooling
- **TypeScript**: Static type checking
- **ESBuild**: Fast JavaScript bundling

### File Processing
- **Multer**: File upload handling
- **PDF Processing libraries**: For content extraction