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

- **2024-07-20**: Completely redesigned Ad Creator from static generation to template-based web editor
  - Added 3 default templates (Instagram 1:1, Instagram 9:16, A4 flyer) 
  - Implemented drag-and-drop canvas editing with real-time preview
  - Added AI command processing for natural language element modification
  - Integrated image upload for background customization
  - Added text editing with font size, color, weight, and alignment controls
  - Implemented project saving and loading functionality

The application follows a modular architecture with clear separation between client and server code, shared type definitions, and a comprehensive UI component system. The focus on Korean content generation and SEO optimization makes it specialized for the Korean market while maintaining scalability for additional features.