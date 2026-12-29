# Local API reference

The Express API listens on `http://localhost:3000` by default. The Vite development server proxies browser requests under `/api/` to this API.

> **No API authentication:** These routes are intended for local development. They don't authenticate callers. Don't expose the API to a network; see [Security](SECURITY.md).

Errors use this JSON shape:

```json
{
  "status": "error",
  "code": "example.error",
  "message": "A user-readable explanation."
}
```

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Returns `status: "ok"` when the API process is running. Doesn't verify external services. |
| `GET` | `/api/auth/test` | Requests a Microsoft Fabric token and returns success or an error. |
| `GET` | `/api/fabric/tools` | Connects to Microsoft Fabric Core MCP Server and returns the discovered tool names, descriptions, and input schemas. |
| `POST` | `/api/copilot/test` | Sends a non-empty prompt to the Copilot session and returns the answer plus synthesized audio as base64-encoded MP3. |
| `GET` | `/api/permissions/pending` | Returns currently pending MCP permission requests. |
| `POST` | `/api/permissions/:id/decision` | Approves or rejects a pending request. |
| `POST` | `/api/speech/recognize` | Recognizes a WAV audio request body (maximum 15 MB) and returns the recognized text. |

## Request examples

### Send a prompt

`POST /api/copilot/test`

```json
{
  "prompt": "Show me the capacities in my Microsoft Fabric tenant."
}
```

On success, the response contains `status`, `answer`, and `audio`. `audio` is an MP3 encoded as a base64 string.

### Decide a permission request

`POST /api/permissions/{id}/decision`

```json
{
  "decision": "approve"
}
```

`decision` must be either `approve` or `reject`. Approval applies once to that request; requests that remain undecided for two minutes are rejected.

### Submit speech audio

`POST /api/speech/recognize`

Send WAV bytes with `Content-Type: audio/wav`. The current frontend creates WAV audio from the browser microphone and sends it as a raw request body.

## Error handling

Invalid request bodies return HTTP `400`; unrecognized routes return `404`. API errors use the JSON shape shown above. Unexpected request failures return `500`. Authentication and external-service failures are logged by the backend and returned as user-readable API errors.
