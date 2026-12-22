INSERT INTO modalidades (nome, taxa_mensal, valor_minimo, valor_maximo, prazo_maximo_meses) VALUES
  ('Empréstimo pessoal',       0.035000,  500.00,  50000.00, 48),
  ('Crédito consignado',       0.018000, 1000.00, 100000.00, 84),
  ('Financiamento de veículo', 0.019000, 5000.00, 200000.00, 60),
  ('Capital de giro MEI',      0.025000, 1000.00,  80000.00, 36);

INSERT INTO tipos_pendencia (codigo, nome) VALUES
  ('DOC_IDENTIDADE_ILEGIVEL',  'Documento de identidade ilegível'),
  ('COMPROVANTE_RENDA_ANTIGO', 'Comprovante de renda desatualizado'),
  ('DOCUMENTO_COMPLEMENTAR',   'Enviar documento complementar');
