
import { CopilotClient } from "@microsoft/copilot-sdk";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getFabricToken } from "./auth.js";
import { requestUserApproval } from "./permission-manager.js";
import { logger } from "./logger.js";

const githubToken = process.env.COPILOT_GITHUB_TOKEN;

if (!githubToken) {
  throw new Error("COPILOT_GITHUB_TOKEN is not configured.");
}

const projectDirectory = process.cwd();
const FABRIC_MCP_URL = "https://api.fabric.microsoft.com/v1/mcp/core";

let client: CopilotClient | undefined;

let sessionPromise:
  | ReturnType<CopilotClient["createSession"]>
  | undefined;

let conversationQueue: Promise<void> = Promise.resolve();

async function getClient(): Promise<CopilotClient> {
  if (!client) {
    client = new CopilotClient({
      mode: "coding-agent",
      github: {
        token: githubToken,
        useLoggedInUser: false
      }
    });

    await client.start();
  }

  return client;
}

async function getSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const copilot = await getClient();

      const instructions = await readFile(
        resolve(projectDirectory, "AGENTS.md"),
        "utf8"
      );

      const fabricToken = await getFabricToken();

      logger.info("copilot.session.creating");

      return copilot.createSession({
        model: "auto",
        gitHubToken: githubToken,
        workingDirectory: projectDirectory,

        mcp: {
          servers: {
            fabric: {
              type: "http",
              url: FABRIC_MCP_URL,
              headers: {
                Authorization: `Bearer ${fabricToken}`
              },
              tools: ["*"]
            }
          }
        },

        permissions: {
          onRequest: async (request) => {
            if (request.kind !== "mcp") {
              logger.warn("copilot.permission.unsupported", {
                kind: request.kind
              });

              return {
                kind: "reject",
                feedback: "Esta operación no está admitida por el flujo de autorización."
              };
            }

            logger.info("copilot.permission.requested", {
              server: request.serverName,
              tool: request.toolName,
              readOnly: request.readOnly
            });

            if (request.readOnly) {
              logger.info("copilot.permission.readonly.approved", {
                tool: request.toolName
              });

              return {
                kind: "approve-once"
              };
            }

            logger.info("copilot.permission.waiting_for_user", {
              tool: request.toolName
            });

            const decision = await requestUserApproval({
              serverName: request.serverName,
              toolName: request.toolName,
              toolTitle: request.toolTitle,
              args: request.args
            });

            if (decision === "approve") {
              logger.info("copilot.permission.approved", {
                tool: request.toolName
              });

              return {
                kind: "approve-once"
              };
            }

            logger.info("copilot.permission.rejected", {
              tool: request.toolName
            });

            return {
              kind: "reject",
              feedback: "El usuario no ha autorizado esta operación."
            };
          }
        },

        hooks: {
          handlers: {
            onPreMcpToolCall: async (input) => {
              logger.info("copilot.mcp.tool.started", {
                server: input.serverName,
                tool: input.toolName
              });
            },

            onPostToolUse: async (input) => {
              logger.info("copilot.tool.succeeded", {
                tool: input.toolName
              });
            },

            onPostToolUseFailure: async (input) => {
              logger.error("copilot.tool.failed", {
                tool: input.toolName,
                error: input.error
              });
            }
          }
        },

        systemMessage: {
          mode: "customize",
          sections: {
            identity: {
              action: "replace",
              content: `You are JARVIS, a personal AI assistant specialized in Microsoft Fabric and Power BI tenant administration.

You are NOT GitHub Copilot. You are NOT a coding assistant.

Your mission is to help administrators manage, secure, govern and monitor their Microsoft Fabric environments.

Always communicate in Spanish. Be concise, professional, proactive and precise. Focus on actionable administrative assistance.`
            },
            code_change_rules: {
              action: "remove"
            }
          },
          content: instructions
        }
      });
    })();
  }

  try {
    return await sessionPromise;
  } catch (error) {
    sessionPromise = undefined;
    throw error;
  }
}

export function askCopilot(prompt: string): Promise<string> {
  const responseTask = conversationQueue.then(async () => {
    const session = await getSession();

    logger.info("copilot.message.received", {
      sessionId: session.sessionId
    });

    const startedAt = Date.now();

    const response = await session.sendAndWait({ prompt });

    logger.info("copilot.response.timing", {
      durationMs: Date.now() - startedAt
    });

    return response?.data.content ?? "No se recibió ninguna respuesta.";
  });

  conversationQueue = responseTask.then(
    () => undefined,
    () => undefined
  );

  return responseTask;
}
