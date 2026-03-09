# Huddle — WebRTC Video Call Application

## Project Overview

A 1-on-1 peer-to-peer video calling app built entirely within Next.js. No authentication, no external services. Users create or join "huddles" using memorable word-based codes (e.g., `brave-coral-falcon`) and connect directly via WebRTC.

## Architecture

### Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 (CSS-native `@theme`, no config file) |
| Linting | Biome 2.2 (`pnpm lint` / `pnpm format`) |
| Icons | Lucide React |
| Room Codes | `unique-names-generator` |
| WebRTC | Native browser APIs (no abstraction libraries) |
| Signaling | SSE (server → client) + POST (client → server) |
| STUN | Google free STUN servers |
| Package Manager | pnpm |

### Signaling Transport

The signaling server lives entirely inside Next.js Route Handlers:
- **SSE** (`GET /api/huddles/[code]/events`): Server pushes offers, answers, ICE candidates, and peer join/leave events to each connected peer
- **POST** (`POST /api/huddles/[code]/signal`): Clients send signaling messages (offer, answer, ICE candidate, leave, media-state) which get forwarded to the other peer via their SSE connection

Room state is stored in an **in-memory Map** on the server process. This works for single-process local development. For production deployment across multiple instances, replace with Redis/Upstash.

### WebRTC Flow

1. Peer A creates huddle → gets word-code + peerId
2. Peer A opens SSE connection
3. Peer B joins with code → opens SSE connection
4. Server notifies Peer A via SSE that Peer B joined
5. Peer A (caller) creates SDP offer → POST to server → forwarded to Peer B via SSE
6. Peer B creates SDP answer → POST to server → forwarded to Peer A via SSE
7. ICE candidates exchanged similarly
8. Direct P2P video/audio connection established

## Project Structure

```
src/
├── app/                          # Next.js App Router pages and API routes
│   ├── page.tsx                  # Landing page (create/join huddle)
│   ├── layout.tsx                # Root layout with Geist font
│   ├── globals.css               # Tailwind v4 @theme tokens (Notion-inspired)
│   ├── huddle/[code]/page.tsx    # Video call room page
│   └── api/huddles/              # REST + SSE signaling endpoints
│
├── types/                        # TypeScript type definitions
│   ├── common.ts                 # Result<T,E>, AppError, branded IDs (HuddleCode, PeerId)
│   ├── room.ts                   # Server-side room state types
│   ├── signaling.ts              # Discriminated unions for signaling messages
│   ├── webrtc.ts                 # Connection state, media state types
│   └── index.ts                  # Barrel re-exports
│
├── lib/                          # Core business logic (server + client)
│   ├── room-store.ts             # In-memory room state management
│   ├── generate-code.ts          # Dictionary word code generator
│   ├── webrtc/                   # WebRTC helper utilities
│   │   ├── peer-connection.ts    # Create/close/check RTCPeerConnection
│   │   ├── media.ts              # getUserMedia, track management, device constraints
│   │   ├── ice.ts                # ICE candidate buffering
│   │   ├── sdp.ts                # Offer/answer creation
│   │   ├── audio-boost.ts        # Web Audio API pipeline for remote volume boost
│   │   └── index.ts
│   ├── signaling/                # Client-side signaling transport
│   │   ├── sse-client.ts         # Typed EventSource with reconnect backoff
│   │   ├── signal-sender.ts      # Typed POST helpers
│   │   └── index.ts
│   └── utils/                    # Shared utility functions
│       ├── result.ts             # ok(), err(), appErr() constructors
│       ├── errors.ts             # toAppError(), isRetriableError()
│       ├── json.ts               # safeJsonParse()
│       ├── type-guards.ts        # isClientSignal(), isRecord()
│       ├── format.ts             # formatDuration(), formatConnectionState()
│       ├── cn.ts                 # Tailwind class merge
│       └── index.ts
│
├── hooks/                        # React client hooks
│   ├── use-local-media.ts        # getUserMedia acquisition + cleanup
│   ├── use-media-controls.ts     # Audio/video mute toggle
│   ├── use-peer-connection.ts    # RTCPeerConnection lifecycle + replaceTrack
│   ├── use-audio-boost.ts        # Remote audio volume boost via Web Audio API
│   ├── use-media-devices.ts      # Device enumeration, switching, hot-plug detection
│   └── use-huddle-room.ts        # Orchestrator combining all hooks
│
├── components/                   # React UI components
│   ├── ui/                       # Base design system components
│   │   ├── button.tsx            # Variants: primary, ghost, danger
│   │   ├── input.tsx             # Styled text input with label/error
│   │   ├── icon-button.tsx       # Circular icon button for controls
│   │   └── tooltip.tsx           # CSS-only hover tooltip
│   ├── landing/                  # Landing page components
│   │   ├── start-huddle.tsx      # Create room card
│   │   └── join-huddle.tsx       # Join room card with code input
│   └── huddle/                   # Video room components
│       ├── video-player.tsx      # Video element with stream binding
│       ├── local-preview.tsx     # PiP local video overlay
│       ├── controls-bar.tsx      # Floating pill control bar
│       ├── huddle-header.tsx     # Room code + connection state + timer
│       ├── waiting-screen.tsx    # Shown when waiting for peer
│       └── peer-status.tsx       # Remote peer's mute indicators
│
└── constants/                    # Application constants
    ├── webrtc.ts                 # ICE servers, timeouts, media constraints
    └── signaling.ts              # SSE heartbeat, reconnect config, room TTL
```

## Code Conventions

### File Headers
Every file starts with a JSDoc comment (2-4 lines) describing what it provides:
```ts
/**
 * Manages RTCPeerConnection lifecycle for 1:1 calls.
 * Exposes typed helpers for offer/answer/ICE handling.
 */
```

### Error Handling
- Use `Result<T, AppError>` for expected failures (room not found, signal errors)
- `ok(value)` and `appErr(code, message)` constructors from `@/lib/utils/result`
- Use `toAppError(unknown)` at catch boundaries to normalize errors
- Never use `any` — use `unknown` at boundaries and narrow with type guards

### Type Safety
- **No `any`** — enforced by Biome + TypeScript strict mode
- Branded types: `HuddleCode`, `PeerId` prevent accidental string mixing
- Discriminated unions for `ClientSignal` and `ServerEvent` enable exhaustive switches
- All API responses have explicit typed shapes

### Hooks Pattern
- One concern per hook
- Mandatory cleanup in every `useEffect`
- Use `useRef` for values needed inside effects without triggering re-runs
- Orchestrator hook (`useHuddleRoom`) composes specialized hooks

### Components
- Presentational — behavior lives in hooks
- Explicit `Props` interfaces (no inline prop types for complex components)
- `cn()` utility for conditional Tailwind classes

### Imports
Biome enforces import ordering:
1. External packages (react, next, lucide-react)
2. Internal absolute imports (@/lib, @/hooks, @/types, @/components)
3. Relative imports
4. Type-only imports use `import type`

## Commands

```bash
pnpm dev          # Start development server
pnpm build        # Production build
pnpm lint         # Biome check (lint + format check)
pnpm format       # Biome auto-format
```

## Key Design Decisions

1. **SSE + POST instead of WebSocket**: Avoids custom server complexity, stays within Next.js Route Handlers, simpler deployment
2. **In-memory room store**: Simplest for learning/development. Swap to Redis for multi-instance production
3. **No auth**: Rooms are ephemeral and identified by hard-to-guess 3-word codes
4. **No abstraction libraries (PeerJS, etc.)**: Raw WebRTC APIs for maximum learning value
5. **Tailwind v4 `@theme`**: CSS-native design tokens, no config file, Notion-inspired palette
6. **Geist font**: Already included with Next.js, clean and professional
7. **Result pattern over try/catch**: Explicit error handling, no silent failures

## Important Notes for Future Development

- **Room cleanup**: Rooms auto-expire after 30 minutes of inactivity (configurable in `constants/signaling.ts`)
- **SSE heartbeat**: 15-second interval to prevent proxy/load-balancer timeouts
- **ICE candidate buffering**: Candidates that arrive before remote description is set are automatically buffered and flushed
- **Media fallback**: If camera is unavailable, falls back to audio-only automatically
- **Leave/rejoin**: Peers can leave and rejoin; the connection is fully re-negotiated
- **Session persistence**: Peer info stored in `sessionStorage` so page refreshes within the same tab preserve the session
- **Audio boost**: Remote audio is routed through Web Audio API (GainNode + DynamicsCompressor) for volume amplification beyond 1.0x. When the audio boost pipeline is active, the `<video>` element is muted to prevent double audio — AudioContext is the sole audio path. Falls back to video element audio if AudioContext fails. Pipeline initializes lazily via `addtrack` listener since WebRTC tracks arrive after the `MediaStream` reference is set.
- **Device switching**: Uses `RTCRtpSender.replaceTrack()` for seamless camera/mic switching without renegotiation. Device labels are only available after `getUserMedia` permission is granted. Hot-plug detection via `devicechange` event. Mute state is preserved across switches. Concurrent switches are guarded by an in-flight ref. Failed switches clean up acquired streams to prevent hardware leaks.
- **Adaptive video quality**: `degradationPreference: 'maintain-framerate'` tells the browser to reduce resolution before framerate. `contentHint = 'motion'` on video tracks helps the encoder optimize for motion content.
- **Deployment**: In-memory store + SSE requires long-running Node.js (Railway, Render, Fly.io, VPS). Does NOT work on Vercel serverless (function timeouts + no shared memory). Docker builds need `packages: []` in `pnpm-workspace.yaml`.
