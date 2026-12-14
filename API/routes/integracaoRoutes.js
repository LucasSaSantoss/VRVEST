import express from "express";
import {
  consultarColaborador,
  consultarColaboradorPorId,
  cadastrarColaborador,
  inativarColaborador,
  listarColaboradoresIntegracao,
  atualizarColaborador,
} from "../controllers/integracaoController.js";

import { integrationAuthMiddleware } from "../middlewares/integrationMiddleware.js";

const router = express.Router();

router.get("/colaboradores/cpf/:cpf", integrationAuthMiddleware, consultarColaborador);
router.post("/colaboradores", integrationAuthMiddleware, cadastrarColaborador);
router.patch("/colaboradores/:id/inativar", integrationAuthMiddleware, inativarColaborador);
router.get("/colaboradores/:id", integrationAuthMiddleware, consultarColaboradorPorId);
router.get("/colaboradores", integrationAuthMiddleware, listarColaboradoresIntegracao);
router.put("/colaboradores/:id", integrationAuthMiddleware, atualizarColaborador);


export default router;
