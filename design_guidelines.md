# Design Guidelines: AI Marketing Content Generation Platform

## Design Approach
**System:** Linear + Notion + ChatGPT hybrid approach
**Rationale:** Productivity-focused tool requiring clean hierarchy, information density, and professional polish for Korean academy directors

**Core Principles:**
- Professional minimalism with breathing room
- Efficient information architecture
- Clear content hierarchy for Korean typography
- Sidebar-first navigation pattern

## Typography
**Font Stack:**
- Primary: Pretendard (via CDN) - optimized for Korean UI
- Fallback: -apple-system, system-ui

**Hierarchy:**
- Hero/Page titles: text-3xl (30px) font-bold
- Section headers: text-xl (20px) font-semibold
- Card titles: text-base (16px) font-medium
- Body text: text-sm (14px) font-normal
- Labels/meta: text-xs (12px) font-medium

## Layout System
**Spacing Units:** Use Tailwind units of 2, 4, 6, 8, 12, 16
- Component padding: p-4, p-6, p-8
- Section gaps: gap-4, gap-6
- Margins: m-4, m-6, m-8

**Grid Structure:**
- Sidebar: fixed w-64 (256px)
- Main content: flex-1 with max-w-6xl container
- Cards/Prompts: grid-cols-1 md:grid-cols-2 lg:grid-cols-3

## Core Components

**Sidebar Navigation:**
- Fixed left sidebar, full height
- Logo/brand at top (h-16)
- Navigation items with icon + label (gap-3, px-4, py-3)
- Active state: filled background
- Collapsible sections for writing type categories
- User profile at bottom

**Main Dashboard:**
- Header bar: flex justify-between with page title + action buttons (h-16)
- Quick stats cards: 4-column grid showing usage metrics (각 카드: p-6, rounded-xl, border)
- Recent content list below stats
- No hero image needed - dashboard is utility-focused

**Writing Type Selection View:**
- Page header with title "글쓰기 유형 선택" (mb-8)
- Card grid layout (gap-6)
- Each type card: large icon/illustration at top, title, description, "시작하기" button
- Hover: subtle lift effect

**Prompt Management Interface (GPTs-style):**
- Split view: left list of saved prompts (w-80), right preview/editor
- Prompt cards: title, last modified, category tag
- Search/filter bar at top (h-12)
- Create new prompt: prominent button (top-right)

**Content Generation Workspace:**
- Clean chat-like interface
- Input area: expandable textarea (min-h-24) with attachment options
- Output display: prose styling with max-w-3xl
- Side panel: prompt parameters/settings (w-72, collapsible)

**Form Elements:**
- Input fields: border rounded-lg px-4 py-3 (h-12)
- Textareas: rounded-lg p-4 min-h-32
- Buttons: px-6 py-3 rounded-lg font-medium
- Select dropdowns: custom styled with chevron icon

**Cards/Containers:**
- Standard: rounded-xl border p-6
- Compact: rounded-lg border p-4
- List items: border-b px-4 py-3 (last item no border)

## Component Library

**Navigation:**
- Sidebar menu items
- Breadcrumbs (for nested views)
- Tab navigation (for switching between output types)

**Data Display:**
- Stat cards with icon, number, label, change indicator
- Content history table: sortable columns
- Tag system for categorization

**Forms:**
- Multi-step wizard for content creation
- Inline editing for prompts
- Dropdown selectors for content types

**Overlays:**
- Modal dialogs: max-w-2xl, rounded-2xl, p-8
- Toast notifications: fixed top-right
- Confirmation dialogs: max-w-md

## Accessibility
- Focus states: ring-2 ring-offset-2 on all interactive elements
- Clear label associations for Korean text inputs
- Keyboard navigation throughout sidebar and main content
- Sufficient contrast for Korean characters (14px minimum for body text)

## Images
No hero images required. This is a utility application.

**Icon Usage:**
- Heroicons (via CDN) for all UI icons
- 20x20px for sidebar navigation
- 24x24px for section headers
- 16x16px for inline elements
- Writing type cards: 48x48px decorative icons

**Illustrations (optional):**
- Empty states: centered illustration + message (max-w-md)
- Onboarding: simple spot illustrations for feature highlights

## Special Considerations
- Korean text requires generous line-height (leading-relaxed: 1.625)
- Sidebar item text: truncate with ellipsis for long Korean labels
- Date/time formatting: "YYYY년 MM월 DD일" pattern
- Character count displays for content generation limits
- Real-time save indicators for prompt editing