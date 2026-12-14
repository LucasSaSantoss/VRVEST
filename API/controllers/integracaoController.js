import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// CONSULTAR COLABORADOR PELO CPF
export const consultarColaborador = async (req, res) => {
  try {
    const cpf = String(req.params.cpf || "").replace(/\D/g, "");

    if (cpf.length !== 11) {
      return res.status(400).json({
        success: false,
        message: "CPF inválido.",
      });
    }

    const funcionario = await prisma.employee.findUnique({
      where: { cpf },
      select: {
        id: true,
        name: true,
        cpf: true,
        email: true,
        matricula: true,
        sector: true,
        position: true,
        modality: true,
        active: true,
        tempEmpl: true,
      },
    });

    if (!funcionario) {
      return res.status(404).json({
        success: false,
        message: "Colaborador não encontrado.",
      });
    }

    return res.json({
      success: true,
      funcionario,
    });
  } catch (err) {
    console.error("Erro ao consultar colaborador na integração:", err);

    return res.status(500).json({
      success: false,
      message: "Erro ao consultar colaborador.",
    });
  }
};

// CADASTRAR COLABORADOR VIA E-PASS
export const cadastrarColaborador = async (req, res) => {
  try {
    const {
      name,
      cpf,
      email,
      sector,
      position,
      modality,
      matricula,
      usuarioExternoId,
      usuarioExternoNome,
    } = req.body;

    const cpfFormatado = String(cpf || "").replace(/\D/g, "");

    // Validação dos dados obrigatórios
    if (
      !name ||
      cpfFormatado.length !== 11 ||
      !email ||
      !sector ||
      !position ||
      !modality ||
      !usuarioExternoNome ||
      !Number.isInteger(Number(usuarioExternoId)) ||
      Number(usuarioExternoId) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Dados obrigatórios ausentes ou inválidos.",
      });
    }

    // Verifica se o CPF já está cadastrado
    const funcionarioExistente = await prisma.employee.findUnique({
      where: { cpf: cpfFormatado },
      select: {
        id: true,
        name: true,
        cpf: true,
        active: true,
        tempEmpl: true,
      },
    });

    if (funcionarioExistente) {
      return res.status(409).json({
        success: false,
        jaCadastrado: true,
        message: "Este CPF já possui cadastro no e-Vestuário.",
        idExterno: funcionarioExistente.id,
        funcionario: funcionarioExistente,
      });
    }

    // Verifica se o email já está sendo utilizado
    const emailExistente = await prisma.employee.findUnique({
      where: { email: String(email).trim() },
    });

    if (emailExistente) {
      return res.status(409).json({
        success: false,
        message: "Este email já está vinculado a outro colaborador.",
      });
    }

    const idUsuarioIntegracao = Number(req.user.id);

    if (!idUsuarioIntegracao) {
      return res.status(500).json({
        success: false,
        message: "Usuário técnico da integração não identificado.",
      });
    }

    // Cria o colaborador e registra a operação na mesma transação
    const funcionario = await prisma.$transaction(async (tx) => {
      const novoFuncionario = await tx.employee.create({
        data: {
          name: String(name).trim(),
          cpf: cpfFormatado,
          email: String(email).trim(),
          sector: String(sector).trim(),
          position: String(position).trim(),
          modality: String(modality).trim(),
          matricula: matricula ? String(matricula).trim() : null,

          active: 1,
          tempEmpl: 0,

          cadUserID: idUsuarioIntegracao,
          cadUserName: req.user.name,

          cadOrigem: "EPASS",
          cadUsuarioExternoId: Number(usuarioExternoId),
          cadUsuarioExternoNome: String(usuarioExternoNome).trim(),
        },
      });

      await tx.userLog.create({
        data: {
          userId: idUsuarioIntegracao,
          action: "Cadastro de Funcionário via e-Pass",
          changes: null,
          newData: {
            id: novoFuncionario.id,
            name: novoFuncionario.name,
            cpf: novoFuncionario.cpf,
            origem: "EPASS",
            usuarioExternoId: Number(usuarioExternoId),
            usuarioExternoNome: String(usuarioExternoNome).trim(),
          },
        },
      });

      return novoFuncionario;
    });

    return res.status(201).json({
      success: true,
      message: "Colaborador cadastrado com sucesso no e-Vestuário.",
      idExterno: funcionario.id,
      funcionario: {
        id: funcionario.id,
        name: funcionario.name,
        cpf: funcionario.cpf,
        email: funcionario.email,
        sector: funcionario.sector,
        position: funcionario.position,
        modality: funcionario.modality,
        matricula: funcionario.matricula,
        active: funcionario.active,
        tempEmpl: funcionario.tempEmpl,
      },
    });
  } catch (err) {
    console.error("Erro ao cadastrar colaborador via e-Pass:", err);

    if (err.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "CPF ou email já cadastrado no e-Vestuário.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Erro ao cadastrar colaborador.",
    });
  }
};

export const inativarColaborador = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const { usuarioExternoId, usuarioExternoNome, observacao } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID do colaborador inválido.",
      });
    }

    if (
      !Number.isInteger(Number(usuarioExternoId)) ||
      Number(usuarioExternoId) <= 0 ||
      !usuarioExternoNome
    ) {
      return res.status(400).json({
        success: false,
        message: "Identificação do usuário solicitante inválida.",
      });
    }

    const funcionario = await prisma.employee.findUnique({
      where: { id },
    });

    if (!funcionario) {
      return res.status(404).json({
        success: false,
        message: "Colaborador não encontrado.",
      });
    }

    if (funcionario.active === 0) {
      return res.json({
        success: true,
        jaInativo: true,
        message: "Colaborador já está inativo no e-Vestuário.",
        idExterno: funcionario.id,
      });
    }

    const resultado = await prisma.$transaction(async (tx) => {
      const atualizado = await tx.employee.update({
        where: { id },
        data: { active: 0 },
      });

      await tx.userLog.create({
        data: {
          userId: req.user.id,
          action: "Inativação de Funcionário via e-Pass",
          changes: {
            active: {
              old: funcionario.active,
              new: 0,
            },
          },
          newData: {
            id: atualizado.id,
            name: atualizado.name,
            cpf: atualizado.cpf,
            origemOperacao: "EPASS",
            usuarioExternoId: Number(usuarioExternoId),
            usuarioExternoNome: String(usuarioExternoNome).trim(),
            observacao: observacao || null,
          },
        },
      });

      return atualizado;
    });

    return res.json({
      success: true,
      message: "Colaborador inativado com sucesso no e-Vestuário.",
      idExterno: resultado.id,
      active: resultado.active,
    });
  } catch (err) {
    console.error("Erro ao inativar colaborador via e-Pass:", err);

    return res.status(500).json({
      success: false,
      message: "Erro ao inativar colaborador.",
    });
  }
};

export const consultarColaboradorPorId = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID do colaborador inválido.",
      });
    }

    const funcionario = await prisma.employee.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        cpf: true,
        email: true,
        matricula: true,
        sector: true,
        position: true,
        modality: true,
        active: true,
        tempEmpl: true,
      },
    });

    if (!funcionario) {
      return res.status(404).json({
        success: false,
        message: "Colaborador não encontrado.",
      });
    }

    return res.status(200).json({
      success: true,
      funcionario,
    });
  } catch (error) {
    console.error("Erro ao consultar colaborador por ID:", error);

    return res.status(500).json({
      success: false,
      message: "Erro ao consultar colaborador.",
    });
  }
};

// LISTAR COLABORADORES PARA INTEGRAÇÃO COM E-PASS

export const listarColaboradoresIntegracao = async (req, res) => {
  try {
    const { busca, ativo, pagina, limite } = req.query;

    // CONFIGURAÇÃO DA PAGINAÇÃO

    const paginaAtual = Math.max(1, parseInt(pagina, 10) || 1);
    const limiteRegistros = Math.min(
      100,
      Math.max(1, parseInt(limite, 10) || 20),
    );

    const where = {
      tempEmpl: 0,
    };

    // BUSCA POR NOME, CPF OU MATRÍCULA

    if (busca && String(busca).trim()) {
      const termo = String(busca).trim();
      const termoNumerico = termo.replace(/\D/g, "");

      where.OR = [
        {
          name: {
            contains: termo,
          },
        },
        ...(termoNumerico
          ? [
              {
                cpf: {
                  contains: termoNumerico,
                },
              },
            ]
          : []),
        {
          matricula: {
            contains: termo,
          },
        },
      ];
    }

    // FILTRO OPCIONAL POR SITUAÇÃO CADASTRAL

    if (ativo === "true") {
      where.active = 1;
    } else if (ativo === "false") {
      where.active = 0;
    }

    // CONSULTAR TOTAL, IDS E REGISTROS DA PÁGINA

    const [total, ids, colaboradores] = await Promise.all([
      prisma.employee.count({
        where,
      }),

      prisma.employee.findMany({
        where,
        select: {
          id: true,
        },
      }),

      prisma.employee.findMany({
        where,
        skip: (paginaAtual - 1) * limiteRegistros,
        take: limiteRegistros,
        select: {
          id: true,
          name: true,
          cpf: true,
          email: true,
          matricula: true,
          sector: true,
          position: true,
          modality: true,
          active: true,
          tempEmpl: true,
          cadUserID: true,
          cadUserName: true,
          cadUsuarioExternoId: true,
          cadUsuarioExternoNome: true,
        },
        orderBy: [{ name: "asc" }, { id: "asc" }],
      }),
    ]);

    return res.status(200).json({
      success: true,
      total,
      pagina: paginaAtual,
      limite: limiteRegistros,
      totalPaginas: Math.ceil(total / limiteRegistros),
      ids: ids.map((colaborador) => colaborador.id),
      colaboradores,
    });
  } catch (err) {
    console.error("Erro ao listar colaboradores para integração:", err);

    return res.status(500).json({
      success: false,
      message: "Erro ao listar colaboradores.",
    });
  }
};

// ATUALIZAR COLABORADOR VIA E-PASS
export const atualizarColaborador = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const {
      name,
      cpf,
      email,
      sector,
      position,
      modality,
      matricula,
      usuarioExternoId,
      usuarioExternoNome,
    } = req.body;

    const cpfFormatado = String(cpf || "").replace(/\D/g, "");
    const emailFormatado = String(email || "").trim();

    // Validar ID
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID do colaborador inválido.",
      });
    }

    // Validar dados obrigatórios
    if (
      !name?.trim() ||
      cpfFormatado.length !== 11 ||
      !emailFormatado ||
      !sector?.trim() ||
      !position?.trim() ||
      !modality?.trim() ||
      !usuarioExternoNome?.trim() ||
      !Number.isInteger(Number(usuarioExternoId)) ||
      Number(usuarioExternoId) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Dados obrigatórios ausentes ou inválidos.",
      });
    }

    const idUsuarioIntegracao = Number(req.user.id);

    if (!idUsuarioIntegracao) {
      return res.status(500).json({
        success: false,
        message: "Usuário técnico da integração não identificado.",
      });
    }

    // Consultar colaborador
    const funcionario = await prisma.employee.findUnique({
      where: { id },
    });

    if (!funcionario) {
      return res.status(404).json({
        success: false,
        message: "Colaborador não encontrado.",
      });
    }

    // Verificar CPF duplicado, desconsiderando o próprio registro
    const cpfExistente = await prisma.employee.findFirst({
      where: {
        cpf: cpfFormatado,
        id: { not: id },
      },
    });

    if (cpfExistente) {
      return res.status(409).json({
        success: false,
        message: "Este CPF já está vinculado a outro colaborador.",
      });
    }

    // Verificar email duplicado, desconsiderando o próprio registro
    const emailExistente = await prisma.employee.findFirst({
      where: {
        email: emailFormatado,
        id: { not: id },
      },
    });

    if (emailExistente) {
      return res.status(409).json({
        success: false,
        message: "Este email já está vinculado a outro colaborador.",
      });
    }

    const dadosAtualizados = {
      name: String(name).trim(),
      cpf: cpfFormatado,
      email: emailFormatado,
      sector: String(sector).trim(),
      position: String(position).trim(),
      modality: String(modality).trim(),
      matricula: matricula ? String(matricula).trim() : null,
    };

    // Registrar alterações e atualizar na mesma transação
    const resultado = await prisma.$transaction(async (tx) => {
      const atualizado = await tx.employee.update({
        where: { id },
        data: dadosAtualizados,
      });

      const camposAuditados = Object.keys(dadosAtualizados);

      const changes = {};

      for (const campo of camposAuditados) {
        if (funcionario[campo] !== dadosAtualizados[campo]) {
          changes[campo] = {
            old: funcionario[campo],
            new: dadosAtualizados[campo],
          };
        }
      }

      await tx.userLog.create({
        data: {
          userId: idUsuarioIntegracao,
          action: "Edição de Funcionário via e-Pass",
          changes,
          newData: {
            id: atualizado.id,
            name: atualizado.name,
            cpf: atualizado.cpf,
            email: atualizado.email,
            origemOperacao: "EPASS",
            usuarioExternoId: Number(usuarioExternoId),
            usuarioExternoNome: String(usuarioExternoNome).trim(),
          },
        },
      });

      return atualizado;
    });

    return res.status(200).json({
      success: true,
      message: "Colaborador atualizado com sucesso no e-Vestuário.",
      idExterno: resultado.id,
      funcionario: {
        id: resultado.id,
        name: resultado.name,
        cpf: resultado.cpf,
        email: resultado.email,
        matricula: resultado.matricula,
        sector: resultado.sector,
        position: resultado.position,
        modality: resultado.modality,
        active: resultado.active,
        tempEmpl: resultado.tempEmpl,
      },
    });
  } catch (err) {
    console.error("Erro ao atualizar colaborador via e-Pass:", err);

    if (err.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "CPF ou email já cadastrado no e-Vestuário.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Erro ao atualizar colaborador.",
    });
  }
};
