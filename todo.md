# WalkWise Bangkok - Project TODO

## Foundation
- [x] Database schema (users, reports, report_images, comments, votes, notifications, categories)
- [x] Install additional dependencies (recharts, zustand, leaflet/map, i18n)
- [x] Configure Tailwind theme with elegant design tokens
- [x] Set up i18n system (Thai/English)

## Pages & Features
- [x] Home page with hero section, statistics, categories, latest reports, CTA
- [x] Authentication system (Login, Logout, Protected Routes, User Profile)
- [x] Report system (Create, Edit, Delete, Image Upload, GPS, Status Tracking)
- [x] Interactive Map with Google Maps, custom markers, category/status filtering
- [x] Dashboard with analytics charts (total reports, solved, pending, monthly trends)
- [x] Community board with comments, upvotes, and discussions
- [x] User Profile page

## Categories (8 types)
- [x] Road Damage
- [x] Sidewalk Issues
- [x] Flooding
- [x] Garbage
- [x] Traffic Problems
- [x] Street Lights
- [x] Accessibility Issues
- [x] Public Safety

## AI Features
- [x] Auto-categorize report from text description
- [x] AI summary of city issues
- [x] Smart priority recommendation
- [x] Owner notification on high-priority reports

## Accessibility & UX
- [x] WCAG compliant design
- [x] High contrast mode
- [x] Large text mode
- [x] Keyboard navigation
- [x] Screen reader support
- [x] Dark mode support
- [x] Responsive mobile-first design

## Multilingual
- [x] Thai language support
- [x] English language support
- [x] Language switcher component

## Design
- [x] Elegant world-class professional UI
- [x] Modern government-grade design
- [x] Smooth animations and micro-interactions

## Quality & Testing
- [x] Image upload validation (type, size, error handling)
- [x] Skip-to-content link for keyboard users
- [x] ARIA labels on interactive elements
- [x] Screen reader live regions for map
- [x] Vitest unit tests passing
- [x] TypeScript strict mode passing

## Phase 2 Improvements (Priority)

### Report Workflow Enhancement
- [x] Expand status to 5 stages: pending → in_progress → resolved → citizen_verification → closed
- [x] Add status history table with timestamps for each transition
- [x] Update frontend status displays and filters

### Impact Score System
- [x] Add impactScore column (0-100) to reports
- [x] Calculate based on: votes, accessibility impact, severity, proximity factors
- [x] Display impact score and priority level on report cards

### District Analytics
- [x] Add district field to reports
- [x] District-based statistics and heatmap data
- [x] Most reported / fastest resolving districts

### Admin Dashboard
- [x] Admin-only route with role check
- [x] View/filter all reports with bulk actions
- [x] Change report status workflow
- [x] Moderate comments (delete inappropriate)
- [x] District statistics view
- [x] AI-generated insights panel

### Accessibility Route Planner
- [x] New page for route planning
- [x] Avoid broken sidewalks, flooded areas, hazards
- [x] Support wheelchair, elderly, visually impaired users

### AI Improvements
- [x] Severity prediction with confidence score
- [x] Impact score recommendation
- [x] Weekly city issue summary with trend analysis

### Production Readiness
- [x] Improve error handling across all mutations
- [x] Add comprehensive form validation
- [x] Security: rate limiting awareness, input sanitization
- [x] Guest mode UX improvements (clear CTAs for login)
- [x] MapPage status filters for all 6 workflow statuses
