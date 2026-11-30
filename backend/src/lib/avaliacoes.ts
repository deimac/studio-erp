import { randomBytes } from 'crypto';

/** Endereço do site público, onde fica a página /avaliar/<codigo>. */
export const SITE_URL = (process.env.SITE_URL || 'https://tsmassoterapeuta.com.br').replace(/\/$/, '');

/** Código secreto do link: 16 caracteres aleatórios, impossível de adivinhar. */
export function gerarCodigo(): string {
    return randomBytes(12).toString('base64url');
}

export function linkAvaliacao(codigo: string): string {
    return `${SITE_URL}/avaliar/${codigo}`;
}

/** "Larissa Lemos Souza" → "Larissa L." (privacidade no site). */
export function nomeExibicao(nomeCompleto: string): string {
    const partes = nomeCompleto.trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return 'Cliente';
    const primeiro = partes[0][0].toUpperCase() + partes[0].slice(1).toLowerCase();
    // Ignora "da", "de", "dos"... na inicial do sobrenome
    const sobrenome = partes.slice(1).reverse().find((p) => !/^(d[aeo]s?|e)$/i.test(p));
    return sobrenome ? `${primeiro} ${sobrenome[0].toUpperCase()}.` : primeiro;
}

export function primeiroNome(nomeCompleto: string): string {
    return nomeExibicao(nomeCompleto).split(' ')[0];
}

/** Mensagem do WhatsApp com o link. */
export function mensagemAvaliacao(nomeCompleto: string, link: string): string {
    return `Olá, ${primeiroNome(nomeCompleto)}! Obrigada por vir ao studio. Você pode contar como foi o seu atendimento? Leva menos de 1 minuto: ${link}`;
}
