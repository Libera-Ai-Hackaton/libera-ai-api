const escapar = (v: string) =>
  v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const layout = (titulo: string, corpo: string) => `<!DOCTYPE html>
<html lang="pt-BR"><body style="font-family:Arial,sans-serif;background:#f4f4f7;padding:32px">
  <div style="max-width:480px;margin:auto;background:#fff;border-radius:8px;padding:32px">
    <h1 style="font-size:20px;color:#1e293b">Libera Aí</h1>
    <h2 style="font-size:18px">${titulo}</h2>
    ${corpo}
  </div>
</body></html>`;

export const boasVindas = (nome: string, url: string) =>
  layout(
    `Bem-vindo(a), ${escapar(nome)}!`,
    `<p>Sua conta foi criada. <a href="${url}/login">Acessar a plataforma</a></p>`,
  );

export const senhaTemporaria = (nome: string, senha: string, url: string) =>
  layout(
    `Olá, ${escapar(nome)}`,
    `<p>Sua conta de analista foi criada.</p>
     <p>Senha temporária: <strong>${escapar(senha)}</strong></p>
     <p>Você precisará trocá-la no primeiro acesso.</p>
     <p><a href="${url}/login">Acessar a plataforma</a></p>`,
  );

export const redefinirSenha = (nome: string, link: string) =>
  layout(
    `Olá, ${escapar(nome)}`,
    `<p><a href="${link}">Criar uma nova senha</a></p>
     <p>O link vale por 30 minutos. Se não foi você, ignore este e-mail.</p>`,
  );
