# Architecture

J.A.R.V.I.S. is a local application with a React frontend, an Express API, and external Microsoft and GitHub services. It doesn't have a database; the Copilot session and pending permission requests live in the backend process memory.

## Components

| Component | Responsibility |
|---|---|
| React frontend (`src/frontend/`) | Captures microphone audio, submits it to the API, plays the response, and displays pending tool approvals. |
| Express backend (`src/backend/server.ts`) | Exposes the `/api` routes and coordinates authentication, the Copilot session, speech services, and approval decisions. |
| Microsoft Copilot SDK (`src/backend/copilot.ts`) | Creates a coding-agent-mode SDK client and a single serialized conversation session configured with Microsoft Fabric Core MCP Server. `AGENTS.md` supplies its assistant instructions. |
| Microsoft Fabric authentication (`src/backend/auth.ts`) | Uses Microsoft Entra client credentials to request a token for `https://api.fabric.microsoft.com/.default`. |
| Microsoft Fabric Core MCP Server (`src/backend/fabric-mcp.ts`, `src/backend/copilot.ts`) | Discovers tools and provides the assistant's Microsoft Fabric tools through `https://api.fabric.microsoft.com/v1/mcp/core`. |
| Azure AI Speech (`src/backend/recognition.ts`, `src/backend/speech.ts`) | Recognizes Spanish audio and synthesizes the spoken response. |
| Permission manager (`src/backend/permission-manager.ts`) | Holds pending MCP approvals in memory, redacts sensitive-looking argument keys, and rejects requests that aren't approved within two minutes. |

## Voice request flow

1. The user activates the assistant and grants microphone access in the browser.
2. The frontend records audio until it detects silence, no speech, or the recording time limit. It sends WAV audio to `POST /api/speech/recognize`.
3. The backend sends the audio to Azure AI Speech. Recognition is configured for `es-ES`.
4. The frontend submits the transcript to `POST /api/copilot/test`.
5. The backend queues the request, sends it to the Copilot SDK session, and gives that session a Microsoft Fabric token and access to Core MCP tools.
6. Read-only MCP tool requests are approved automatically. Other MCP requests wait for a user decision in the approval panel.
7. The response is prepared and synthesized as MP3 audio. The frontend plays it and resumes listening while the assistant remains active.

## Runtime and state

- The development frontend runs on port `5173`; the backend runs on port `3000`.
- Vite proxies frontend `/api/` requests to the backend.
- The Copilot conversation is serialized in one backend process. Session history isn't persisted by this application.
- Pending permission requests are process-local and are lost when the backend stops.
- The Docker Compose configuration runs the development servers and binds host ports to loopback.

## User instructions

`AGENTS.md` is read when the Copilot session is created and included as custom session instructions. It defines the assistant's role, language, administrative scope, and operating rules. Changes to that file affect the assistant's behavior; they don't change API authentication or enforce authorization at the Microsoft Fabric service.

For configuration and security boundaries, see [Configuration](CONFIGURATION.md) and [Security](SECURITY.md).
