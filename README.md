# Microsoft Fabric admin assistant

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Microsoft Fabric](https://img.shields.io/badge/Microsoft-Fabric-blue)](https://www.microsoft.com/microsoft-fabric)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.0+-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-17.0+-blue)](https://reactjs.org/)

<p align="center">
  <img src="./resources/img/logo.webp" alt="J.A.R.V.I.S. logo" width="480">
</p>

J.A.R.V.I.S. is a local, voice-enabled assistant for Microsoft Fabric and Power BI administration. It uses GitHub Copilot SDK to interpret requests and Microsoft's Fabric Core MCP Server to discover and invoke tools.

> **Local development project:** The app has no user sign-in or API authorization. Run it only on a trusted machine and don't expose it to a network. Review every requested change before approving it. See [Security](docs/SECURITY.md).

The assistant currently recognizes Spanish speech and responds in Spanish. Its web interface and user-facing errors are also in Spanish.

## What it does

- Captures speech in the browser and sends it to Azure AI Speech for recognition.
- Sends the transcript to a Copilot SDK session configured with Microsoft Fabric Core MCP Server tools.
- Automatically approves MCP tools identified as read-only. It asks for approval in the web interface before running other MCP tools.
- Converts the assistant response to speech with Azure AI Speech.

See [Architecture](docs/ARCHITECTURE.md) for the request flow and [API reference](docs/API.md) for the HTTP endpoints.

## Prerequisites

- Docker Engine with the Docker Compose plugin.
- A GitHub token accepted by the [GitHub Copilot SDK](https://github.com/microsoft/copilot-sdk) and access to use Copilot through the SDK.
- An Azure AI Speech resource.
- A Microsoft Entra application with the required access for the app. The current implementation authenticates as a service principal using a client secret.

See [Configuration](docs/CONFIGURATION.md) for setup details and required environment variables.

## Quick start with Docker Compose

1. Clone the repository and create a local environment file:

   ```powershell
   git clone https://github.com/javendia/fabric-admin-assistant.git
   cd fabric-admin-assistant
   Copy-Item .env.example .env
   ```

2. Edit `.env` and replace every placeholder with the credentials and resource details for your services.
3. Build and start the app:

   ```powershell
   docker compose up --build
   ```

4. Open [http://localhost:5173](http://localhost:5173) and allow microphone access when prompted.
5. Press the J.A.R.V.I.S.'s core to start speaking. The assistant will respond in Spanish.
5. To stop the app, press `Ctrl+C`. You can also run `docker compose down` from the repository directory.

Compose publishes both ports on `127.0.0.1`, not on all network interfaces. Keep that restriction in place; it doesn't add authentication to the application.

The frontend and API run inside the `jarvis` container. Use your host browser to open [http://localhost:5173](http://localhost:5173); the API is available at `http://localhost:3000`.

## Verify the setup

With the app running, these endpoints can help diagnose the configuration:

- `http://localhost:3000/api/health` — checks that the API process is responding.
- `http://localhost:3000/api/auth/test` — checks token acquisition.
- `http://localhost:3000/api/fabric/tools` — checks access to the Microsoft Fabric Core MCP Server tools.

See [Troubleshooting](docs/CONFIGURATION.md#troubleshooting) for common setup issues.

## Get help

For setup questions or reproducible bugs, [open an issue](https://github.com/javendia/fabric-admin-assistant/issues). Don't include credentials, tenant data, or other sensitive information. For security issues, follow [Security](docs/SECURITY.md).

## Repository guide

| Path | Description |
|---|---|
| [`src/backend/`](src/backend/) | Express API, authentication, Copilot SDK, Microsoft Fabric Core MCP Server, speech services, and permission handling. |
| [`src/frontend/`](src/frontend/) | React and Vite voice interface. |
| [`AGENTS.md`](AGENTS.md) | Instructions included in the Copilot session to define J.A.R.V.I.S.'s role and operating rules. |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Component and data-flow overview. |
| [`docs/API.md`](docs/API.md) | Local HTTP API reference. |
| [`docs/CONFIGURATION.md`](docs/CONFIGURATION.md) | Credentials, service setup, environment variables, and troubleshooting. |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Security boundaries, data handling, and vulnerability reporting. |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Development and contribution guidance. |

## License

This project is licensed under the [MIT License](LICENSE).
