
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { hash, verify } from 'argon2';
import { Prisma, type Usuario } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service.js';
import { cpfValido, mascararCpf, somenteDigitos } from '../domain/cpf.js';
import { Perfil } from '../domain/perfil.js';
import { CpfCriptoService } from '../infrastructure/cpf-cripto.service.js';
import type {
  AtualizarAnalistaDto,
  AtualizarClienteDto,
  CriarAnalistaDto,
  CriarClienteDto,
} from '../presentation/dto/usuario.dto.js';
import { gerarSenhaTemporaria } from '../../auth/application/senha-temporaria.js';
import { EmailService } from '../../email/application/email.service.js';

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cripto: CpfCriptoService,
    private readonly emailService: EmailService,
  ) { }

  async criarCliente({ senha, cpf, dataNascimento, ...dados }: CriarClienteDto) {
    if (!cpfValido(cpf)) {
      throw new UnprocessableEntityException('CPF inválido');
    }

    const digitos = somenteDigitos(cpf);
    const cpfHash = this.cripto.hash(digitos);
    const nascimento = dataNascimento ? new Date(dataNascimento) : undefined;

    const inativo = await this.prisma.usuario.findFirst({
      where: { cpfHash, email: dados.email, perfil: Perfil.CLIENT, ativo: false },
    });

    if (inativo) {
      if (!(await verify(inativo.senhaHash, senha))) {
        throw new ConflictException(
          'Essa conta foi desativada. Use a senha anterior para reativá-la',
        );
      }

      const usuario = await this.prisma.usuario.update({
        where: { id: inativo.id },
        data: { ...dados, dataNascimento: nascimento, ativo: true },
      });

      return this.apresentar(usuario);
    }

    const novo = await this.criar({
      ...dados,
      perfil: Perfil.CLIENT,
      senhaHash: await hash(senha),
      cpfCifrado: this.cripto.cifrar(digitos),
      cpfHash,
      dataNascimento: nascimento,
    });

    void this.emailService.enviarBoasVindas(dados.email, dados.nome);
    return novo;
  }

  async criarAnalista(dto: CriarAnalistaDto) {
    const senha = gerarSenhaTemporaria();

    const analista = await this.criar({
      ...dto,
      perfil: 'ANALYST',
      senhaHash: await hash(senha),
      deveTrocarSenha: true,
    });

    void this.emailService.enviarSenhaTemporaria(analista.email, analista.nome, senha);
    return analista;
  }

  async listar(perfil: Perfil) {
    const usuarios = await this.prisma.usuario.findMany({
      where: {
        perfil,
        ativo: true,
      },
      orderBy: {
        nome: 'asc',
      },
    });

    // A listagem não devolve salário (LGPD).
    return usuarios.map((u) => ({
      ...this.apresentar(u),
      salario: undefined,
    }));
  }

  async buscar(id: string, perfil: Perfil) {
    return this.apresentar(await this.obter(id, perfil));
  }

  async atualizar(
    id: string,
    perfil: Perfil,
    dto: AtualizarClienteDto | AtualizarAnalistaDto,
  ) {
    await this.obter(id, perfil);

    const { senha, dataNascimento, ...dados } = dto as AtualizarClienteDto;

    try {
      const usuario = await this.prisma.usuario.update({
        where: { id },
        data: {
          ...dados,
          senhaHash: senha ? await hash(senha) : undefined,
          dataNascimento: dataNascimento
            ? new Date(dataNascimento)
            : undefined,
        },
      });

      return this.apresentar(usuario);
    } catch (erro) {
      this.tratarErro(erro);
    }
  }

  // Exclusão lógica: preserva as solicitações e o histórico ligados ao usuário.
  async desativar(id: string, perfil: Perfil) {
    await this.obter(id, perfil);

    await this.prisma.usuario.update({
      where: { id },
      data: { ativo: false },
    });
  }

  private async criar(data: Prisma.UsuarioCreateInput) {
    try {
      const usuario = await this.prisma.usuario.create({ data });

      return this.apresentar(usuario);
    } catch (erro) {
      this.tratarErro(erro);
    }
  }

  private async obter(id: string, perfil: Perfil) {
    const usuario = await this.prisma.usuario.findFirst({
      where: {
        id,
        perfil,
        ativo: true,
      },
    });

    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return usuario;
  }

  private tratarErro(erro: unknown): never {
    if (
      erro instanceof Prisma.PrismaClientKnownRequestError &&
      erro.code === 'P2002'
    ) {
      throw new ConflictException('E-mail ou CPF já cadastrado');
    }

    throw erro;
  }

  // Só os campos listados aqui saem na resposta.
  private apresentar(u: Usuario) {
    const base = {
      id: u.id,
      nome: u.nome,
      email: u.email,
      perfil: u.perfil,
      criadoEm: u.criadoEm,
    };

    if (u.perfil !== Perfil.CLIENT) {
      return base;
    }

    return {
      ...base,
      cpf: u.cpfCifrado
        ? mascararCpf(this.cripto.decifrar(u.cpfCifrado))
        : null,
      dataNascimento: u.dataNascimento?.toISOString().slice(0, 10) ?? null,
      salario: u.salario?.toFixed(2) ?? null,
    };
  }
}
