
import express, {
  type ErrorRequestHandler,
  type Response
} from "express";
import { getFabricToken } from "./auth.js";
import { listFabricTools } from "./fabric-mcp.js";
import { askCopilot } from "./copilot.js";
import {
  getPendingPermissions,
  decidePermission
} from "./permission-manager.js";
import { logger } from "./logger.js";
import {
  synthesizeSpeech,
  prepareTextForSpeech
} from "./speech.js";
import { recognizeSpeech } from "./recognition.js";
import { classifySpeechLanguage } from "./speech-language.js";

const app = express();
const PORT = 3000;
const HOST = process.env.HOST ?? "127.0.0.1";

function sendApiError(
  res: Response,
  statusCode: number,
  code: string,
  message: string
): void {
  res.status(statusCode).json({
    status: "error",
    code,
    message
  });
}

app.use(express.json());

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    application: "Jarvis",
    message: "El servidor está en funcionamiento."
  });
});

// Fabric authentication test
app.get("/api/auth/test", async (_req, res) => {
  try {
    await getFabricToken();

    logger.info("fabric.auth.succeeded");

    res.json({
      status: "ok",
      message: "La autenticación con Fabric se ha completado."
    });
  } catch (error) {
    logger.error("fabric.auth.failed", { error });
    sendApiError(
      res,
      500,
      "fabric.auth.failed",
      "No se pudo autenticar con Microsoft Fabric."
    );
  }
});

// Fabric MCP tools
app.get("/api/fabric/tools", async (_req, res) => {
  try {
    logger.info("fabric.mcp.connection.started");

    const tools = await listFabricTools();

    logger.info("fabric.mcp.tools.discovered", {
      count: tools.length
    });

    res.json({
      status: "ok",
      count: tools.length,
      tools: tools.map(tool => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema
      }))
    });
  } catch (error) {
    logger.error("fabric.mcp.connection.failed", { error });
    sendApiError(
      res,
      500,
      "fabric.mcp.connection.failed",
      "No se pudieron cargar las herramientas de Fabric."
    );
  }
});

// Copilot conversation with voice response
app.post("/api/copilot/test", async (req, res) => {
  try {
    const prompt = req.body?.prompt;

    if (typeof prompt !== "string" || !prompt.trim()) {
      sendApiError(
        res,
        400,
        "copilot.prompt.invalid",
        "Escribe una solicitud válida."
      );
      return;
    }

    logger.info("copilot.request.started");

    const answer = await askCopilot(prompt);

    logger.info("copilot.response.received");

    const speechText = prepareTextForSpeech(answer);

    const segments = await classifySpeechLanguage(speechText);

    const audio = await synthesizeSpeech(segments);

    logger.info("speech.synthesis.completed", {
      segments: segments.length
    });

    res.json({
      status: "ok",
      answer: answer || "No se recibió ninguna respuesta.",
      audio: audio.toString("base64")
    });
  } catch (error) {
    logger.error("copilot.request.failed", { error });
    sendApiError(
      res,
      500,
      "copilot.request.failed",
      "No se pudo procesar la solicitud."
    );
  }
});

// Pending MCP permissions
app.get("/api/permissions/pending", (_req, res) => {
  res.json({
    status: "ok",
    permissions: getPendingPermissions()
  });
});

// MCP permission decision
app.post("/api/permissions/:id/decision", (req, res) => {
  const decision = req.body?.decision;
  const { id } = req.params;

  if (decision !== "approve" && decision !== "reject") {
    sendApiError(
      res,
      400,
      "permission.decision.invalid",
      "La decisión de autorización no es válida."
    );
    return;
  }

  const success = decidePermission(id, decision);

  if (!success) {
    sendApiError(
      res,
      404,
      "permission.request.not_found",
      "La solicitud ya no está pendiente o no existe."
    );
    return;
  }

  logger.info("permission.decision.received", {
    id,
    decision
  });

  res.json({
    status: "ok",
    message: "La decisión se ha registrado."
  });
});

// Speech synthesis
app.post("/api/speech/synthesize", async (req, res) => {
  try {
    const text = req.body?.text;

    if (typeof text !== "string" || !text.trim()) {
      sendApiError(
        res,
        400,
        "speech.text.invalid",
        "Escribe el texto que quieres convertir en voz."
      );
      return;
    }

    const audio = await synthesizeSpeech(text);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", audio.length);
    res.send(audio);
  } catch (error) {
    logger.error("speech.synthesis.failed", { error });
    sendApiError(
      res,
      500,
      "speech.synthesis.failed",
      "No se pudo generar el audio."
    );
  }
});

// Speech recognition
app.post(
  "/api/speech/recognize",
  express.raw({
    type: "audio/wav",
    limit: "15mb"
  }),
  async (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        sendApiError(
          res,
          400,
          "speech.audio.invalid",
          "No se recibieron datos de audio válidos."
        );
        return;
      }

      const recognizedText = await recognizeSpeech(req.body);

      logger.info("speech.recognition.completed", {
        recognized: recognizedText.length > 0
      });

      res.json({
        status: "ok",
        text: recognizedText
      });
    } catch (error) {
      logger.error("speech.recognition.failed", { error });
      sendApiError(
        res,
        500,
        "speech.recognition.failed",
        "No se pudo reconocer el audio."
      );
    }
  }
);

app.use("/api", (_req, res) => {
  sendApiError(
    res,
    404,
    "api.route.not_found",
    "La operación solicitada no existe."
  );
});

const handleRequestError: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const statusCode =
    error &&
    typeof error === "object" &&
    "status" in error &&
    typeof error.status === "number"
      ? error.status
      : 500;

  if (statusCode === 400 || statusCode === 413) {
    logger.warn("http.request.invalid", { statusCode });
    sendApiError(
      res,
      statusCode,
      "request.invalid",
      statusCode === 413
        ? "La solicitud supera el tamaño permitido."
        : "El formato de la solicitud no es válido."
    );
    return;
  }

  logger.error("http.request.failed", { error });
  sendApiError(
    res,
    500,
    "http.request.failed",
    "No se pudo completar la solicitud."
  );
};

app.use(handleRequestError);

// Start server
app.listen(PORT, HOST, () => {
  logger.info("server.started", {
    host: HOST,
    port: PORT
  });
});
