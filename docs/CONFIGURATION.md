# Configuration

The backend reads configuration from environment variables when its modules load. All six service credentials and identifiers below are required. If a value is missing, the backend fails to start.

## Environment variables

| Variable | Required | Description |
|---|---:|---|
| `FABRIC_TENANT_ID` | Yes | Microsoft Entra tenant ID for the application registration. |
| `FABRIC_CLIENT_ID` | Yes | Application (client) ID for the Microsoft Entra service principal. |
| `FABRIC_CLIENT_SECRET` | Yes | Client secret for that application. The current code doesn't support certificate or federated authentication. |
| `COPILOT_GITHUB_TOKEN` | Yes | GitHub token accepted by the Microsoft Copilot SDK for the configured account. Follow the SDK's current authentication guidance. |
| `AZURE_SPEECH_KEY` | Yes | Key for an Azure AI Speech resource. |
| `AZURE_SPEECH_REGION` | Yes | Region of that Speech resource, for example `eastus`. Use the resource's actual region. |
| `HOST` | No | Backend bind address; defaults to `127.0.0.1`. Compose sets it to `0.0.0.0` inside the container. |
| `VITE_HOST` | No | Vite bind address; defaults to `127.0.0.1`. Compose sets it to `0.0.0.0` inside the container. |

The backend port (`3000`) and Vite port (`5173`) are currently fixed in the project configuration.

## Configure the services

### Microsoft Fabric

1. Register an application in Microsoft Entra ID.
2. Configure the workspace or item access required by the Microsoft Fabric operations you intend to use.
3. Create a client secret and set `FABRIC_TENANT_ID`, `FABRIC_CLIENT_ID`, and `FABRIC_CLIENT_SECRET`.

The backend uses the application identity, not the signed-in browser user's identity. Keep its access limited to the required Microsoft Fabric resources. Follow your organization's policies for service principals and secrets. See Microsoft's documentation for the [client credentials flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow) and [Microsoft Fabric REST APIs](https://learn.microsoft.com/en-us/rest/api/fabric/).

### GitHub Copilot SDK

Set `COPILOT_GITHUB_TOKEN` to a token supported by the [Microsoft Copilot SDK](https://github.com/microsoft/copilot-sdk). Token requirements and supported authentication options can change; consult the SDK documentation for current instructions. Don't put a token in source control or share it with other users.

### Azure AI Speech

Create an Azure AI Speech resource and copy its key and region into `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`. The application currently configures speech recognition for Spanish (`es-ES`) and uses the `es-ES-TristanMultilingualNeural` voice for synthesis.

See the [Speech SDK documentation](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/) for supported regions, language configuration, and service requirements.

## Run with Docker Compose

Compose reads `.env` through the `env_file` setting. Start from the checked-in placeholder file:

```powershell
Copy-Item .env.example .env
```

Edit `.env` with your values, then run:

```powershell
docker compose up --build
```

The `.env` file is ignored by Git. Don't remove it from `.gitignore`, commit it, or use real secrets in `.env.example`. Compose binds host ports `5173` and `3000` to `127.0.0.1`.

The `jarvis` container runs both the backend and the Vite development server. On the host, use a browser to open `http://localhost:5173`; the API is available at `http://localhost:3000`. You don't need Node.js or npm installed on the host to run the app.

To stop the app, press `Ctrl+C` in the Compose terminal or run `docker compose down` from the repository directory.

## Verify the configuration

With the app running, check:

1. `GET http://localhost:3000/api/health` to confirm the API is responding.
2. `GET http://localhost:3000/api/auth/test` to confirm the backend can obtain a Microsoft Fabric token.
3. `GET http://localhost:3000/api/fabric/tools` to confirm the backend can connect to Microsoft Fabric Core MCP Server and list tools.
4. Open `http://localhost:5173`, grant microphone access, and try a short Spanish request.

## Troubleshooting

| Symptom | What to check |
|---|---|
| Backend exits during startup | Confirm all six required variables are set in the process environment. Restart after changing them. |
| Compose reports that `.env` is missing | Copy `.env.example` to `.env` and replace the placeholders. |
| `/api/auth/test` returns an error | Verify that the app has access to the required Microsoft Fabric resources. |
| `/api/fabric/tools` fails while authentication succeeds | Check outbound network access to `api.fabric.microsoft.com` and whether the configured identity can access Microsoft Fabric Core MCP Server. |
| Copilot requests fail | Check the token and account access against the Copilot SDK's current authentication requirements. |
| Browser can't access the microphone | Allow microphone access for `localhost`, use a supported browser, and check that another application isn't holding the microphone. |
| Audio recognition or synthesis fails | Check the Speech key, region, resource status, outbound network access, and Azure AI Speech availability. Recognition currently expects Spanish (`es-ES`). |
| A port is already in use | Stop the other local process using port `3000` or `5173`, or adjust the project configuration before starting this app. |
