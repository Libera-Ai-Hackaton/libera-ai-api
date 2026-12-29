import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import { EmailService } from './email.service';

describe('EmailService', () => {
  let provider: any;
  let service: EmailService;

  beforeEach(() => {
    provider = { enviar: jest.fn<any>() };
    const config: any = { getOrThrow: () => 'http://app.test' };
    service = new EmailService(provider, config);
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  it('envia boas-vindas com o link de login', async () => {
    await service.enviarBoasVindas('c@t.com', 'Caio');

    const { para, html } = provider.enviar.mock.calls[0][0];
    expect(para).toBe('c@t.com');
    expect(html).toContain('http://app.test/login');
  });

  it('envia a senha temporária ao analista', async () => {
    await service.enviarSenhaTemporaria('a@t.com', 'Ana', 'Temp123abc');

    expect(provider.enviar.mock.calls[0][0].html).toContain('Temp123abc');
  });

  it('envia o link de redefinição com o token', async () => {
    await service.enviarRedefinicaoSenha('a@t.com', 'Ana', 'tok123');

    expect(provider.enviar.mock.calls[0][0].html).toContain('http://app.test/redefinir-senha?token=tok123');
  });

  it('escapa HTML no nome', async () => {
    await service.enviarBoasVindas('c@t.com', '<script>');

    expect(provider.enviar.mock.calls[0][0].html).not.toContain('<script>');
  });

  it('não propaga falha do SMTP', async () => {
    provider.enviar.mockRejectedValue(new Error('SMTP fora'));

    await expect(service.enviarBoasVindas('c@t.com', 'Caio')).resolves.toBeUndefined();
    expect(Logger.prototype.error).toHaveBeenCalled();
  });
});
