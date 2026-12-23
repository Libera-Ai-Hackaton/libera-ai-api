export const somenteDigitos = (cpf: string) => cpf.replace(/\D/g, '');

export function cpfValido(valor: string): boolean {
  const cpf = somenteDigitos(valor);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const digito = (tamanho: number) => {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (tamanho + 1 - i);
    return ((soma * 10) % 11) % 10;
  };

  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10]);
}

export function mascararCpf(valor: string): string {
  const cpf = somenteDigitos(valor);
  return `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`;
}
