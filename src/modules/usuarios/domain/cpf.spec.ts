import { cpfValido, mascararCpf } from './cpf.js';

describe('CPF', () => {
  it.each(['529.982.247-25', '52998224725'])('aceita %s', (cpf) => {
    expect(cpfValido(cpf)).toBe(true);
  });

  it.each(['529.982.247-24', '111.111.111-11', '123', ''])('rejeita "%s"', (cpf) => {
    expect(cpfValido(cpf)).toBe(false);
  });

  it('mascara', () => {
    expect(mascararCpf('52998224725')).toBe('***.982.247-**');
  });
});
