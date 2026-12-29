ALTER TABLE solicitacoes ADD COLUMN valor_total NUMERIC(14,2);

-- preenche as solicitações antigas sem mexer no atualizado_em
ALTER TABLE solicitacoes DISABLE TRIGGER trg_solicitacoes_atualizado_em;
UPDATE solicitacoes SET valor_total = valor_parcela * numero_parcelas;
ALTER TABLE solicitacoes ENABLE TRIGGER trg_solicitacoes_atualizado_em;

ALTER TABLE solicitacoes
  ALTER COLUMN valor_total SET NOT NULL,
  ADD CONSTRAINT ck_valor_total CHECK (valor_total > 0);