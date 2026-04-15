<div align="center">

# PaperHub

**Academic Paper Presentation Management System**

A modern, self-hosted platform for research groups to manage paper presentations, track schedules, and collaborate on academic discussions.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma)](https://www.prisma.io/)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite)](https://www.sqlite.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[Features](#-features) &bull; [Quick Start](#-quick-start) &bull; [Architecture](#-architecture) &bull; [Deployment](#-deployment)

</div>

---

## Features

### Core Modules

- **Paper Pool** &mdash; Centralized paper management with metadata auto-complete, PDF upload, tagging, and recommendation workflow (pending &rarr; recommended &rarr; claimed &rarr; presented)
- **Session Management** &mdash; Create and manage group meetings with auto-generation support (configurable weekly schedule), presenter assignment, and PPT upload/preview
- **Rotation Scheduling** &mdash; Fair rotation-based presenter assignment with drag-and-drop ordering, pause/resume per member, and visual current-turn indicator
- **Statistics Dashboard** &mdash; Time-ranged analytics with member frequency charts, venue distribution, tag cloud, pool status overview, and clickable drill-down
- **Member Management** &mdash; Role-based access (Admin/Member), profile editing, status tracking (active/graduated), pixel-art avatars via DiceBear

### Smart Features

- **Title Auto-Complete** &mdash; Type a paper title, click "Auto-Complete" to fetch authors, year, venue, and DOI from [OpenAlex](https://openalex.org/) (fallback: CrossRef)
- **PDF Auto-Download** &mdash; Automatically downloads open-access PDFs via waterfall strategy: arXiv (100% for preprints) &rarr; Unpaywall (~40%) &rarr; Semantic Scholar (~30%)
- **DOI/arXiv Lookup** &mdash; Paste a DOI or arXiv ID to instantly populate paper metadata
- **PDF Parsing** &mdash; Upload a PDF and auto-extract title, authors, year, venue from document metadata
- **PPT Preview** &mdash; Online PPT/PPTX preview via LibreOffice headless PDF conversion with caching
- **Duplicate Detection** &mdash; Fuzzy title matching prevents accidentally adding the same paper twice

### Easter Eggs

- **Daily Paper Fortune** &mdash; Personalized daily fortune on dashboard with luck level, suitable/unsuitable activities for researchers, and dynamic quotes from [Hitokoto API](https://hitokoto.cn/)
- **Search Easter Eggs** &mdash; Try searching `P=NP`, `coffee`, `LaTeX`, or `996` in the paper pool
- **Seasonal Themes** &mdash; Holiday decorations (Spring Festival fireworks, Christmas snow, graduation confetti) with lunar calendar support
- **Hidden Achievements** &mdash; 12 unlockable badges (8 visible + 4 hidden) triggered by various actions

## Quick Start

### Prerequisites

- **Node.js** &ge; 18
- **pnpm** or **npm**
- **LibreOffice** (optional, for PPT preview)

### Installation

```bash
# Clone the repository
git clone https://github.com/wyzz973/PaperHub.git
cd PaperHub

# Install dependencies
npm install

# Initialize database
npx prisma db push
npx prisma generate

# Start development server
npm run dev
```

Open [http://localhost:13973](http://localhost:13973) and log in with the default admin account.

### Environment Variables (optional)

Create a `.env` file in the project root:

```bash
SESSION_SECRET=your-secret-key-at-least-32-chars
UPLOAD_DIR=./data/uploads
SEMANTIC_SCHOLAR_API_KEY=your-key  # optional, increases rate limits
```

## Architecture

```
src/
├── app/                    # Next.js App Router
│   ├── (dashboard)/        # Authenticated pages
│   │   ├── page.tsx        # Dashboard with fortune card
│   │   ├── papers/         # Paper pool (list, detail, add)
│   │   ├── sessions/       # Session management
│   │   ├── schedule/       # Rotation scheduling
│   │   ├── stats/          # Statistics dashboard
│   │   ├── members/        # Member profiles
│   │   └── admin/          # Admin pages (members, settings)
│   ├── api/                # API routes
│   │   ├── parse-pdf/      # PDF parsing + title search
│   │   ├── download-paper/ # Auto-download paper PDFs
│   │   ├── upload/         # File upload
│   │   └── files/          # File serving + PPT preview
│   └── login/              # Authentication
├── actions/                # Server Actions
├── components/             # React components
│   ├── ui/                 # shadcn/ui base components
│   ├── fortune-card.tsx    # Daily fortune widget
│   ├── search-easter-egg.tsx
│   ├── seasonal-overlay.tsx
│   └── achievement-badges.tsx
├── lib/                    # Utilities
│   ├── fortune.ts          # Fortune generator (PRNG + Hitokoto)
│   ├── achievements.ts     # Achievement system
│   ├── seasonal.ts         # Holiday detection
│   ├── paper-search.ts     # OpenAlex + CrossRef search
│   ├── paper-download.ts   # PDF auto-download
│   ├── auth.ts             # iron-session auth
│   └── prisma.ts           # Database client
└── generated/prisma/       # Generated Prisma client
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| UI | React 19, Tailwind CSS 4, shadcn/ui (base-ui), Lucide Icons |
| Database | SQLite via Prisma 7 (BetterSQLite3 adapter) |
| Auth | iron-session (encrypted cookies) |
| File Handling | Local filesystem, LibreOffice headless (PPT&rarr;PDF) |
| External APIs | OpenAlex, CrossRef, arXiv, Unpaywall, Semantic Scholar, Hitokoto, DiceBear |

### Data Model

```
User ──< Paper            (addedBy)
User ──< Presentation     (presenter)
User ──< UserAchievement  (achievements)
User ──< RotationOrder    (scheduling)

Session ──< Presentation
Paper   ──< Presentation

SystemConfig              (key-value settings)
ShareToken                (public share links)
```

## Deployment

### Self-Hosted

```bash
# Build
npm run build

# Start production server
npm start

# Optional: set up cron for session auto-generation
npm run cron
```

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm ci && npx prisma generate && npm run build
EXPOSE 13973
CMD ["npm", "start"]
```

### LibreOffice Setup (for PPT preview)

```bash
# macOS
brew install --cask libreoffice

# Ubuntu/Debian
sudo apt-get install libreoffice-core libreoffice-impress

# Verify
soffice --version
```

## Development

```bash
# Run dev server with hot reload
npm run dev

# Type checking
npx tsc --noEmit

# Database management
npx prisma studio     # Visual DB editor
npx prisma db push    # Sync schema changes
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<div align="center">
Built with Next.js, Prisma, and SQLite
</div>
