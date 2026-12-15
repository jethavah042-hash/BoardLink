# BoardLink

Week 1 repository initialization, backend API skeleton, and development infrastructure for the **BoardLink** project.

## Current Status

- **Phase 1 (Workspace Inspection):** Completed
- **Phase 2 (Repository Initialization):** Completed
- **Phase 3 (Frontend Initialization):** Pending clarification of the frontend framework version (`React JS 14` ambiguity)
- **Phase 4+ (Backend, Security, Testing, Docker, Docs):** Upcoming

> Frontend UI development is intentionally excluded during Week 1 setup and will be handled separately using GitHub Copilot after framework initialization.

## Technology Stack

### Backend (Approved)
- Node.js (`>=20.0.0`, verified on `v24.14.1`)
- Express.js
- MongoDB & Mongoose (`boardlink` database)
- JavaScript ES Modules
- `dotenv`, `cors`, `helmet`
- `eslint` & `eslint-plugin-security`
- `vitest` & `supertest`

### Frontend
- Pending mentor confirmation (`React JS 14` requirement vs. React 19 + Vite + Tailwind CSS or Next.js 14)

## Repository Structure

```text
BoardLink/
├── frontend/          # Frontend workspace (pending Phase 3 initialization)
├── backend/           # Backend Express API workspace (pending Phase 4+)
├── docs/              # Project & handoff documentation
├── .env.example       # Root environment variable template
├── .gitignore         # Git ignore rules (.env* ignored, .env.example tracked)
├── package.json       # Root workspace metadata
└── README.md          # Project documentation
```

## Git Branch Workflow

- `main`: Protected baseline branch
- `develop`: Active development branch for Week 1 setup and PR #1

## Environment Configuration

Copy `.env.example` to `.env` when configuring local services. Never commit actual `.env` files or credentials; `.env` files are excluded by `.gitignore`, while `.env.example` templates remain tracked.
