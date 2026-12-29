CREATE SEQUENCE solicitacoes_codigo_seq AS integer START WITH 1000;

ALTER TABLE solicitacoes
  ADD COLUMN codigo INTEGER NOT NULL DEFAULT nextval('solicitacoes_codigo_seq');

ALTER SEQUENCE solicitacoes_codigo_seq OWNED BY solicitacoes.codigo;

ALTER TABLE solicitacoes
  ADD CONSTRAINT solicitacoes_codigo_key UNIQUE (codigo);