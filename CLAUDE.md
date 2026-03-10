# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# First-time setup: install deps, generate Prisma client, run migrations
npm run setup

# Development server (Turbopack)
npm run dev

# Build for production
npm run build

# Lint
npm run lint

# Run all tests
npm test

# Run a single test file
npx vitest run src/lib/__tests__/file-system.test.ts

# Reset database
npm run db:reset
```

Environment: copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. Without a key, a `MockLanguageModel` is used that returns static components.

## Architecture

UIGen is a Next.js 15 (App Router) application that lets users describe React components in a chat interface and see a live preview.

### Core Abstraction: VirtualFileSystem

`src/lib/file-system.ts` — All generated files exist only in memory. `VirtualFileSystem` is a tree of `FileNode` objects (files and directories). It serializes to `Record<string, FileNode>` for transport over the wire (chat API body, Prisma storage). The singleton `fileSystem` export is used server-side in tools; the client side creates its own instance via `FileSystemContext`.

### Data Flow

1. **User sends a message** → `ChatContext` (`src/lib/contexts/chat-context.tsx`) calls `POST /api/chat` with the current message history and serialized VFS state.
2. **API route** (`src/app/api/chat/route.ts`) reconstructs the VFS server-side, calls `streamText` with two tools (`str_replace_editor`, `file_manager`), and streams the response.
3. **Tool calls** come back over the stream → `onToolCall` in `ChatContext` dispatches to `FileSystemContext.handleToolCall`, which mutates the client-side VFS and triggers a `refreshTrigger` increment.
4. **PreviewFrame** (`src/components/preview/PreviewFrame.tsx`) watches `refreshTrigger` and re-renders: it runs every `.jsx/.tsx` file through Babel standalone, builds an import map with blob URLs (+ esm.sh for npm packages), and writes `srcdoc` on an `<iframe>`.
5. On `onFinish`, the API route saves the updated messages and VFS state to the `Project` row in SQLite (authenticated users only).

### AI Tools

- **`str_replace_editor`** (`src/lib/tools/str-replace.ts`) — `view`, `create`, `str_replace`, `insert` commands operating on the server-side VFS.
- **`file_manager`** (`src/lib/tools/file-manager.ts`) — `rename`, `delete` commands.

The model is `claude-haiku-4-5` (configurable in `src/lib/provider.ts`). When `ANTHROPIC_API_KEY` is absent, `MockLanguageModel` in the same file returns canned counter/form/card components.

### Auth

JWT-based session stored in an httpOnly cookie (`auth-token`). `src/lib/auth.ts` is `server-only`. `src/middleware.ts` protects `/api/projects` and `/api/filesystem` routes. Users can use the app anonymously; anonymous work is tracked in `src/lib/anon-work-tracker.ts` and can be claimed on sign-up.

### Database

Prisma with SQLite (`prisma/dev.db`). Schema has two models: `User` and `Project`. The Prisma client is generated into `src/generated/prisma`. Messages and file data are stored as JSON strings.

### Key Paths

| Path | Purpose |
|---|---|
| `src/app/api/chat/route.ts` | Main AI streaming endpoint |
| `src/lib/file-system.ts` | VirtualFileSystem class |
| `src/lib/contexts/file-system-context.tsx` | Client VFS state + tool dispatch |
| `src/lib/contexts/chat-context.tsx` | Vercel AI SDK `useChat` wrapper |
| `src/lib/transform/jsx-transformer.ts` | Babel transform + import map for preview iframe |
| `src/lib/provider.ts` | LLM provider (real Claude or mock) |
| `src/lib/prompts/generation.tsx` | System prompt for component generation |
| `src/components/preview/PreviewFrame.tsx` | Live iframe preview |

### Path Aliases

`@/` maps to `src/` (via `tsconfig.json`). The preview iframe also resolves `@/` imports by mapping them to the VFS root.

## Code Style

Use comments sparingly — only for complex or non-obvious logic.

### Testing

Vitest with jsdom environment. Tests live alongside code in `__tests__` directories. The config is at `vitest.config.mts`.
