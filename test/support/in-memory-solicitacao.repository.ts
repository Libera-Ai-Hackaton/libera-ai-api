import { randomUUID } from 'node:crypto';
import { Decimal } from 'decimal.js';
import {
  Filtros,
  MudancaStatus,
  NovaSolicitacao,
  Solicitacao,
  SolicitacaoDetalhada,
  SolicitacaoRepository,
} from '../../src/modules/solicitacoes/domain/solicitacao.repository.js';
import { Risco, StatusSolicitacao } from '../../src/modules/solicitacoes/domain/status.js';

export const IDS = {
  cliente: randomUUID(),
  outroCliente: randomUUID(),
  clienteSemSalario: randomUUID(),
  analista: randomUUID(),
  analistaInativo: randomUUID(),
  modalidade: randomUUID(),
};

const usuario = (perfil: string, salario: number | null = null, ativo = true) => ({
  perfil,
  ativo,
  salario: salario === null ? null : new Decimal(salario),
});

/** Banco falso: os testes não precisam de PostgreSQL. */
export class InMemorySolicitacaoRepository extends SolicitacaoRepository {
  itens: Solicitacao[] = [];
  historico: MudancaStatus[] = [];
  /** Liga para simular outra pessoa mudando o status ao mesmo tempo. */
  simularConflito = false;

  private usuarios = new Map<string, ReturnType<typeof usuario>>([
    [IDS.cliente, usuario('CLIENT', 5000)],
    [IDS.outroCliente, usuario('CLIENT', 5000)],
    [IDS.clienteSemSalario, usuario('CLIENT')],
    [IDS.analista, usuario('ANALYST')],
    [IDS.analistaInativo, usuario('ANALYST', null, false)],
  ]);

  async criar(dados: NovaSolicitacao) {
    const nova: Solicitacao = {
      ...dados,
      id: randomUUID(),
      codigo: 1000 + this.itens.length,
      analistaId: null,
      risco: null,
      status: StatusSolicitacao.SOLICITADA,
      solicitadoEm: new Date(),
      atualizadoEm: new Date(),
    };
    this.itens.push(nova);
    return { ...nova };
  }

  async buscarPorId(id: string) {
    const item = this.itens.find((s) => s.id === id);
    return item ? { ...item } : null;
  }

  async listar(f: Filtros) {
    const itens = this.itens.filter(
      (s) =>
        (f.status?.length
          ? f.status.includes(s.status)
          : f.codigo !== undefined || s.status !== StatusSolicitacao.CANCELADA) &&
        (f.codigo === undefined || s.codigo === f.codigo) &&
        (!f.clienteId || s.clienteId === f.clienteId) &&
        (!f.analistaId || s.analistaId === f.analistaId) &&
        (!f.risco || s.risco === f.risco),
    );
    return { itens, total: itens.length };
  }

  async atribuirAnalista(id: string, analistaId: string) {
    this.alterar(id, { analistaId });
  }

  async definirRisco(id: string, risco: Risco) {
    this.alterar(id, { risco });
  }

  async mudarStatus(mudanca: MudancaStatus) {
    if (this.simularConflito) return false;
    this.alterar(mudanca.id, { status: mudanca.para });
    this.historico.push(mudanca);
    return true;
  }

  async buscarModalidade(id: string) {
    if (id !== IDS.modalidade) return null;
    return {
      taxaMensal: new Decimal('0.02'),
      valorMinimo: new Decimal(1000),
      valorMaximo: new Decimal(50000),
      prazoMaximoMeses: 60,
    };
  }

  async buscarUsuario(id: string) {
    return this.usuarios.get(id) ?? null;
  }

  async detalhar(s: Solicitacao): Promise<SolicitacaoDetalhada> {
    return {
      ...s,
      cliente: { nome: 'Cliente Teste', email: 'c@teste.com', cpf: '***.456.789-**', dataNascimento: null },
      modalidade: { nome: 'Empréstimo pessoal' },
      analista: s.analistaId ? { nome: 'Analista Teste' } : null,
    };
  }

  private alterar(id: string, dados: Partial<Solicitacao>) {
    Object.assign(this.itens.find((s) => s.id === id)!, dados, { atualizadoEm: new Date() });
  }
}
