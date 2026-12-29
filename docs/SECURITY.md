# Security

J.A.R.V.I.S. is a local application, not a hardened, multi-user service. It has no application sign-in, user authorization, or per-route access controls. Anyone who can reach its API can submit prompts and decide pending MCP operations.

## Run it locally

- Keep the default loopback bind addresses when running on the host.
- Compose sets container bind addresses to `0.0.0.0`, but maps both host ports to `127.0.0.1`. Don't change those host bindings or add a public reverse proxy.
- Don't use this application on an untrusted shared host or expose it through a tunnel, LAN, or public endpoint.
- A browser permission prompt for the microphone isn't API authentication.
- Review the tool name and arguments shown in the approval panel before approving an operation. MCP operations classified as read-only are approved automatically by the Copilot SDK permission handler.
- Keep Microsoft Fabric permissions narrowly scoped. The user approval panel is not a replacement for Microsoft Fabric authorization or least-privilege access.

Before considering any deployment beyond local development, add and review authentication, authorization, CSRF protections where applicable, secure transport, request controls, secret management, and appropriate monitoring.

## Protect credentials

The application uses a Microsoft Entra client secret, a GitHub token, and an Azure AI Speech key. Treat all of them as secrets:

- Store real values only in a local, ignored `.env` file or an approved secret manager.
- Never commit credentials, paste them into issues, or include them in screenshots or logs.
- Limit credential privileges and lifetime where the service supports it. Rotate a credential immediately if it's exposed.
- The backend currently supports a client secret. It doesn't implement certificate or federated credentials.

The logger redacts selected secret-like keys and token patterns, but redaction isn't a guarantee that every sensitive value is removed. Don't rely on logs as a safe place for user data or credentials.

## Data sent to external services

- Microphone audio is sent from the browser to this backend and then to Azure AI Speech for recognition.
- The recognized transcript is submitted to the Copilot SDK; the configured assistant can call Microsoft Fabric Core MCP Server tools.
- The assistant's response text is sent to Azure AI Speech for synthesis.
- Microsoft Fabric access uses a backend-acquired Microsoft Entra token. The GitHub and Speech credentials are used by the backend and aren't intended to be sent to the browser.

Review the applicable service terms, privacy requirements, and organizational policies before using real tenant data or personal information. The application doesn't persist conversation history or pending approvals to a database, but the external services may process data according to their own policies.
