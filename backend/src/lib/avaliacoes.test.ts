import { describe, expect, it } from 'vitest';
import { gerarCodigo, mensagemAvaliacao, nomeExibicao, primeiroNome } from './avaliacoes';

describe('nomeExibicao', () => {
    it('primeiro nome e inicial do último sobrenome', () => {
        expect(nomeExibicao('Larissa Lemos Souza')).toBe('Larissa S.');
        expect(nomeExibicao('larissa lemos')).toBe('Larissa L.');
    });
    it('ignora "da", "de", "dos" no fim', () => {
        expect(nomeExibicao('Ana Maria da')).toBe('Ana M.');
        expect(nomeExibicao('Ana dos Santos')).toBe('Ana S.');
    });
    it('só o primeiro nome', () => {
        expect(nomeExibicao('  Tayna ')).toBe('Tayna');
        expect(nomeExibicao('')).toBe('Cliente');
    });
});

describe('mensagem e código', () => {
    it('mensagem usa o primeiro nome e o link', () => {
        const m = mensagemAvaliacao('Larissa Lemos', 'https://x/avaliar/abc');
        expect(m.startsWith('Olá, Larissa!')).toBe(true);
        expect(m.endsWith('https://x/avaliar/abc')).toBe(true);
        expect(primeiroNome('joão silva')).toBe('João');
    });
    it('códigos diferentes e seguros para URL', () => {
        const a = gerarCodigo();
        expect(a).toMatch(/^[A-Za-z0-9_-]{16}$/);
        expect(gerarCodigo()).not.toBe(a);
    });
});
