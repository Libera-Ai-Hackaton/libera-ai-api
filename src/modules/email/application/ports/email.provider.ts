export interface Email {
  para: string;
  assunto: string;
  html: string;
}

export abstract class EmailProvider {
  abstract enviar(email: Email): Promise<void>;
}
