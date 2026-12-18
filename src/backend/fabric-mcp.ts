
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

import { getFabricToken } from "./auth.js";

const FABRIC_MCP_URL = "https://api.fabric.microsoft.com/v1/mcp/core";

export async function listFabricTools() {
  // Get a Microsoft Fabric access token.
  const token = await getFabricToken();

  // Create the MCP client.
  const client = new Client({
    name: "jarvis",
    version: "1.0.0"
  });

  // Configure the authenticated HTTP transport.
  const transport = new StreamableHTTPClientTransport(
    new URL(FABRIC_MCP_URL),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    }
  );

  try {
    // Connect to Fabric Core MCP.
    await client.connect(transport);

    // Discover the available tools.
    const result = await client.listTools();

    return result.tools;
  } finally {
    // Close the MCP session.
    await client.close();
  }
}
