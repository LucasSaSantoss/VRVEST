import express from "express";
import {
  consultarColaborador,
  cadastrarColaborador,
  inativarColaborador,
} from "../controllers/integracaoController.js";

import { integrationAuthMiddleware } from "../middlewares/integrationMiddleware.js";

const router = express.Router();

router.get("/colaboradores/cpf/:cpf", integrationAuthMiddleware, consultarColaborador);
router.post("/colaboradores", integrationAuthMiddleware, cadastrarColaborador);
router.patch("/colaboradores/:id/inativar", integrationAuthMiddleware, inativarColaborador);

export default router;
