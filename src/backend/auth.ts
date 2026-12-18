
import { ClientSecretCredential } from "@azure/identity";

const tenantId = process.env.FABRIC_TENANT_ID;
const clientId = process.env.FABRIC_CLIENT_ID;
const clientSecret = process.env.FABRIC_CLIENT_SECRET;

if (!tenantId || !clientId || !clientSecret) {
  throw new Error("Missing required environment variables for Fabric authentication.");
}

const credential = new ClientSecretCredential(
  tenantId,
  clientId,
  clientSecret
);

export async function getFabricToken(): Promise<string> {
  const result = await credential.getToken(
    "https://api.fabric.microsoft.com/.default"
  );

  if (!result) {
    throw new Error("Failed to obtain Fabric token.");
  }

  return result.token;
}
