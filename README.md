# Libera Aí — API

Plataforma de solicitação e análise de crédito. O cliente simula, solicita e acompanha o pedido. O analista avalia e decide, com histórico auditável.

## Tecnologias

| Item | Uso |
| --- | --- |
| Node.js + TypeScript | Linguagem e execução |
| NestJS 12 | Framework da API |
| PostgreSQL | Banco de dados |
| Prisma 7 | ORM e migrations |
| Argon2 | Hash de senhas |
| Swagger (OpenAPI) | Documentação da API |
| Jest + Supertest | Testes unitários e e2e |
| oxlint + Prettier | Lint e formatação |

## Arquitetura

O projeto é um **monólito modular**: uma única aplicação, com um único deploy, dividida em módulos por assunto do negócio. Isso mantém a operação simples e deixa as fronteiras claras caso algum módulo precise ser separado no futuro.

### Camadas de um módulo

```
src/modules/<modulo>/
├── presentation/     # controllers, DTOs, validação e guards
├── application/      # casos de uso (orquestram o fluxo)
├── domain/           # entidades e regras de negócio
└── infrastructure/   # Prisma, storage e serviços externos
```

Fluxo de uma requisição:

```
HTTP → presentation → application → domain
                           ↓
                    infrastructure → PostgreSQL
```

- As regras de negócio ficam em `domain` e não dependem do NestJS nem do Prisma.
- Um módulo não acessa as tabelas ou classes internas de outro. A comunicação é feita por serviços exportados.

### Módulos

| Módulo | Responsabilidade | Situação |
| --- | --- | --- |
| Usuários | Cadastro e manutenção, com rotas separadas para cliente e analista | Iniciado |
| Autenticação | Login e controle de acesso por perfil | Planejado |
| Simulação | Cálculo pela Tabela Price | Planejado |
| Solicitações | Ciclo de vida do pedido, propostas e histórico | Planejado |
| Documentos | Envio e consulta de comprovantes | Planejado |
| Dashboard | Indicadores para o analista | Planejado |

### Regras de negócio principais

- **Parcela (Tabela Price):** `PMT = PV × i / (1 − (1 + i)^−n)`. Exemplo: R$ 10.000,00 a 2% a.m. em 12 parcelas ≈ R$ 945,60.
- **Comprometimento de renda:** parcela acima de 30% da renda é sinalizada ao analista.
- **Dinheiro:** armazenado em tipo decimal, nunca em ponto flutuante.
- **CPF:** validado e único. É guardado cifrado (`cpf_cifrado`, AES-256-GCM) e com um HMAC (`cpf_hash`) para checar unicidade.
- **Proposta:** expira se não for aceita em 7 dias.
- **Histórico de status:** somente inserção, sem edição nem exclusão.

Estados da solicitação: `SOLICITADA`, `EM_ANALISE`, `PENDENTE_DOCUMENTACAO`, `APROVADA`, `REPROVADA`, `CONTRATADA` e `CANCELADA`.

## Pré-requisitos

- Node.js 22.12 ou superior (recomendado: 24)
- npm
- Git
- Docker (para o banco) ou um PostgreSQL instalado na máquina

## Como rodar localmente

### 1. Clonar e instalar

```bash
git clone <url-do-repositorio>
cd libera-ai-api
npm install
```

### 2. Subir o PostgreSQL

```bash
docker run --name libera-ai-db \
  -e POSTGRES_USER=libera \
  -e POSTGRES_PASSWORD=libera \
  -e POSTGRES_DB=libera_ai \
  -p 5432:5432 -d postgres:16
```

Nas próximas vezes, basta `docker start libera-ai-db`.

### 3. Configurar o `.env`

Crie o arquivo `.env` na raiz do projeto:

```env
DATABASE_URL="postgresql://libera:libera@localhost:5432/libera_ai?schema=public"
PORT=3000

# Chaves do CPF
CPF_ENCRYPTION_KEY="<32 bytes em base64>"
CPF_HMAC_KEY="<32 bytes em base64>"
```

Para gerar cada chave:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Nunca envie o `.env` para o repositório.

### 4. Preparar o banco

```bash
npx prisma generate
npx prisma migrate deploy
```

Ao alterar o `schema.prisma`, crie uma nova migration:

```bash
npx prisma migrate dev --name nome_da_alteracao
npx prisma generate
```

### 5. Iniciar a API

```bash
npm run start:dev
```

- API: `http://localhost:3000`
- Swagger: `http://localhost:3000/docs`

Para rodar em modo de produção:

```bash
npm run build
npm run start:prod
```

## Testes

| Comando | O que faz |
| --- | --- |
| `npm test` | Testes unitários |
| `npm run test:watch` | Unitários em modo observação |
| `npm run test:cov` | Unitários com relatório de cobertura |
| `npm run test:e2e` | Testes de ponta a ponta (requer o banco no ar) |

Organização:

```
src/modules/**/*.spec.ts   # unitários, ao lado do código
test/e2e/                  # testes de ponta a ponta
test/support/              # utilitários de teste
jest.config.cjs            # projetos "unit" e "e2e"
.github/workflows/ci.yml   # pipeline de CI
```

## Qualidade de código

```bash
npm run lint
npm run format
```