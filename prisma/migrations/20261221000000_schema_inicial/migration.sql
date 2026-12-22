CREATE TABLE usuarios (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome               VARCHAR(150) NOT NULL,
  cpf_cifrado        VARCHAR(255),
  cpf_hash           VARCHAR(64) UNIQUE,
  email              VARCHAR(255) NOT NULL UNIQUE CHECK (email = lower(email)),
  senha_hash         VARCHAR(255) NOT NULL,
  perfil             VARCHAR(10) NOT NULL CHECK (perfil IN ('CLIENT','ANALYST','ADMIN')),
  data_de_nascimento DATE,
  salario            NUMERIC(12,2) CHECK (salario >= 0),
  criado_em          TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ck_cliente_com_cpf CHECK (
    perfil <> 'CLIENT' OR (cpf_cifrado IS NOT NULL AND cpf_hash IS NOT NULL)
  )
);

CREATE TABLE modalidades (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome                VARCHAR(100) NOT NULL UNIQUE,
  taxa_mensal         NUMERIC(8,6) NOT NULL CHECK (taxa_mensal >= 0),
  valor_minimo        NUMERIC(12,2) NOT NULL CHECK (valor_minimo > 0),
  valor_maximo        NUMERIC(12,2) NOT NULL,
  prazo_maximo_meses  INT NOT NULL CHECK (prazo_maximo_meses > 0),
  CHECK (valor_minimo <= valor_maximo)
);

CREATE TABLE solicitacoes (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id       UUID NOT NULL REFERENCES usuarios(id),
  analista_id      UUID REFERENCES usuarios(id),
  modalidade_id    UUID NOT NULL REFERENCES modalidades(id),
  status           VARCHAR(30) NOT NULL DEFAULT 'SOLICITADA' CHECK (status IN
    ('SOLICITADA','EM_ANALISE','PENDENTE_DOCUMENTACAO','APROVADA','REPROVADA','CONTRATADA','CANCELADA')),
  risco            VARCHAR(5) CHECK (risco IN ('BAIXO','MEDIO','ALTO')),
  valor_solicitado NUMERIC(12,2) NOT NULL CHECK (valor_solicitado > 0),
  numero_parcelas  INT NOT NULL CHECK (numero_parcelas > 0),
  finalidade       TEXT NOT NULL,
  renda_mensal     NUMERIC(12,2) NOT NULL CHECK (renda_mensal > 0),
  taxa_juros       NUMERIC(8,6) NOT NULL CHECK (taxa_juros >= 0),
  valor_parcela    NUMERIC(12,2) NOT NULL CHECK (valor_parcela > 0),
  alerta_renda     BOOLEAN NOT NULL,
  solicitado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE historico_status (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitacao_id  UUID NOT NULL REFERENCES solicitacoes(id),
  status_anterior VARCHAR(30),
  status_novo     VARCHAR(30) NOT NULL CHECK (status_novo IN
    ('SOLICITADA','EM_ANALISE','PENDENTE_DOCUMENTACAO','APROVADA','REPROVADA','CONTRATADA','CANCELADA')),
  usuario_id      UUID REFERENCES usuarios(id), -- NULL = sistema
  observacao      TEXT,
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ck_observacao_obrigatoria CHECK (
    status_novo NOT IN ('REPROVADA','CANCELADA') OR btrim(coalesce(observacao,'')) <> ''
  )
);

CREATE TABLE propostas (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitacao_id  UUID NOT NULL UNIQUE REFERENCES solicitacoes(id),
  valor_aprovado  NUMERIC(12,2) NOT NULL CHECK (valor_aprovado > 0),
  taxa_juros      NUMERIC(8,6) NOT NULL CHECK (taxa_juros >= 0),
  numero_parcelas INT NOT NULL CHECK (numero_parcelas > 0),
  valor_parcela   NUMERIC(12,2) NOT NULL CHECK (valor_parcela > 0),
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  expira_em       TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  CHECK (expira_em > criado_em)
);

CREATE TABLE tipos_pendencia (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo    VARCHAR(60) NOT NULL UNIQUE,
  nome      VARCHAR(150) NOT NULL,
  descricao TEXT,
  ativo     BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE pendencias (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitacao_id    UUID NOT NULL REFERENCES solicitacoes(id),
  tipo_pendencia_id UUID NOT NULL REFERENCES tipos_pendencia(id),
  usuario_id        UUID NOT NULL REFERENCES usuarios(id),
  observacao        TEXT,
  criada_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolvida_em      TIMESTAMPTZ
);

CREATE TABLE documentos (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitacao_id UUID NOT NULL REFERENCES solicitacoes(id),
  tipo           VARCHAR(20) NOT NULL CHECK (tipo IN ('IDENTIDADE','RENDA','COMPLEMENTAR')),
  arquivo_chave  VARCHAR(500) NOT NULL,
  nome_original  VARCHAR(255) NOT NULL,
  mime           VARCHAR(100) NOT NULL CHECK (mime IN ('application/pdf','image/jpeg','image/png')),
  tamanho_bytes  INT NOT NULL CHECK (tamanho_bytes > 0 AND tamanho_bytes <= 5242880),
  enviado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE comentarios (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solicitacao_id UUID NOT NULL REFERENCES solicitacoes(id),
  usuario_id     UUID NOT NULL REFERENCES usuarios(id),
  texto          TEXT NOT NULL,
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_solicitacoes_cliente    ON solicitacoes(cliente_id);
CREATE INDEX idx_solicitacoes_analista   ON solicitacoes(analista_id);
CREATE INDEX idx_solicitacoes_filtros    ON solicitacoes(status, modalidade_id, risco);
CREATE INDEX idx_historico_solicitacao   ON historico_status(solicitacao_id, criado_em);
CREATE INDEX idx_pendencias_solicitacao  ON pendencias(solicitacao_id);
CREATE INDEX idx_documentos_solicitacao  ON documentos(solicitacao_id);
CREATE INDEX idx_comentarios_solicitacao ON comentarios(solicitacao_id);

CREATE FUNCTION bloquear_alteracao_historico() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'historico_status é imutável';
END $$;

CREATE TRIGGER trg_historico_imutavel
  BEFORE UPDATE OR DELETE ON historico_status
  FOR EACH ROW EXECUTE FUNCTION bloquear_alteracao_historico();

CREATE TRIGGER trg_historico_sem_truncate
  BEFORE TRUNCATE ON historico_status
  FOR EACH STATEMENT EXECUTE FUNCTION bloquear_alteracao_historico();

CREATE FUNCTION tocar_atualizado_em() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.atualizado_em := now();
  RETURN NEW;
END $$;

CREATE TRIGGER trg_solicitacoes_atualizado_em
  BEFORE UPDATE ON solicitacoes
  FOR EACH ROW EXECUTE FUNCTION tocar_atualizado_em();
