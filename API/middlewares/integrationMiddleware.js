import crypto from "crypto";

export const integrationAuthMiddleware = (req, res, next) => {
  const token = req.headers["x-integration-token"];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Credencial de integração não fornecida.",
    });
  }

  const tokenEsperado = process.env.EPASS_API_TOKEN;

  if (!tokenEsperado) {
    console.error("EPASS_API_TOKEN não configurado.");

    return res.status(500).json({
      success: false,
      message: "Integração não configurada no servidor.",
    });
  }

  const tokenBuffer = Buffer.from(token);
  const esperadoBuffer = Buffer.from(tokenEsperado);

  if (
    tokenBuffer.length !== esperadoBuffer.length ||
    !crypto.timingSafeEqual(tokenBuffer, esperadoBuffer)
  ) {
    return res.status(401).json({
      success: false,
      message: "Credencial de integração inválida.",
    });
  }

  req.user = {
    id: Number(process.env.EPASS_INTEGRATION_USER_ID),
    name: "Integração e-Pass",
    origem: "EPASS",
  };

  next();
};
