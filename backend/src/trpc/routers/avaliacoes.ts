import { TRPCError } from '@trpc/server';
import { and, desc, eq, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { atendimentos, avaliacoes, pessoas } from '../../drizzle/schema';
import { gerarCodigo, linkAvaliacao, mensagemAvaliacao } from '../../lib/avaliacoes';
import { podeGerenciar } from '../../lib/escopo';
import { linkWhatsApp } from '../../lib/agenda';
import { assertAcessoPessoa } from '../acesso';
import { adminProcedure, createTRPCRouter, protectedProcedure } from '../trpc';

const zId = z.number().int().positive();

/** Serviços do atendimento: "Método TS, Drenagem". */
const servicosDoAtendimento = sql<string | null>`(SELECT NULLIF(CONCAT_WS(', ', (SELECT GROUP_CONCAT(s.nome ORDER BY s.nome SEPARATOR ', ') FROM atendimento_servicos x JOIN servicos s ON s.id = x.id_servico WHERE x.id_atendimento = ${avaliacoes.id_atendimento}), a.titulo_extra), '') FROM atendimentos a WHERE a.id = ${avaliacoes.id_atendimento})`;

export const avaliacoesRouter = createTRPCRouter({
    /**
     * Cria (ou reaproveita) o link de avaliação da cliente e devolve a mensagem do WhatsApp.
     * A partir do atendimento (fica ligado a ele) ou só do cadastro da pessoa.
     */
    pedir: protectedProcedure
        .input(z.object({ id_atendimento: zId.optional(), id_pessoa: zId.optional() }).refine((v) => v.id_atendimento || v.id_pessoa))
        .mutation(async ({ ctx, input }) => {
            const s = ctx.session;
            let idPessoa = input.id_pessoa ?? 0;
            let idAtendimento: number | null = null;
            if (input.id_atendimento) {
                const [a] = await ctx.db
                    .select({ id: atendimentos.id, id_pessoa: atendimentos.id_pessoa, id_profissional: atendimentos.id_profissional })
                    .from(atendimentos)
                    .where(and(eq(atendimentos.id, input.id_atendimento), eq(atendimentos.id_unidade, s.unidadeId)))
                    .limit(1);
                if (!a || !podeGerenciar(a.id_profissional, s)) throw new TRPCError({ code: 'NOT_FOUND', message: 'Atendimento não encontrado' });
                idPessoa = a.id_pessoa;
                idAtendimento = a.id;
            } else {
                await assertAcessoPessoa(ctx.db, s, idPessoa);
            }
            const [p] = await ctx.db
                .select({ nome: pessoas.nome, telefone: pessoas.telefone })
                .from(pessoas)
                .where(eq(pessoas.id, idPessoa))
                .limit(1);
            if (!p) throw new TRPCError({ code: 'NOT_FOUND', message: 'Pessoa não encontrada' });

            // Link ainda não usado da mesma cliente (e do mesmo atendimento): reaproveita
            const [existente] = await ctx.db
                .select({ codigo: avaliacoes.codigo })
                .from(avaliacoes)
                .where(
                    and(
                        eq(avaliacoes.id_unidade, s.unidadeId),
                        eq(avaliacoes.id_pessoa, idPessoa),
                        eq(avaliacoes.status, 'AGUARDANDO'),
                        idAtendimento ? eq(avaliacoes.id_atendimento, idAtendimento) : sql`${avaliacoes.id_atendimento} IS NULL`,
                    ),
                )
                .limit(1);
            let codigo = existente?.codigo;
            if (!codigo) {
                codigo = gerarCodigo();
                await ctx.db.insert(avaliacoes).values({
                    id_unidade: s.unidadeId,
                    id_pessoa: idPessoa,
                    id_atendimento: idAtendimento,
                    id_profissional: s.id,
                    codigo,
                });
            }
            const link = linkAvaliacao(codigo);
            const mensagem = mensagemAvaliacao(p.nome, link);
            return { link, mensagem, whatsapp: linkWhatsApp(p.telefone, mensagem) };
        }),

    /** Avaliações já enviadas pelas clientes (para aprovar). */
    list: adminProcedure.query(({ ctx }) =>
        ctx.db
            .select({
                id: avaliacoes.id,
                pessoa: pessoas.nome,
                nome_exibicao: avaliacoes.nome_exibicao,
                nota: avaliacoes.nota,
                comentario: avaliacoes.comentario,
                status: avaliacoes.status,
                enviada_em: avaliacoes.enviada_em,
                servicos: servicosDoAtendimento,
            })
            .from(avaliacoes)
            .innerJoin(pessoas, eq(pessoas.id, avaliacoes.id_pessoa))
            .where(and(eq(avaliacoes.id_unidade, ctx.session.unidadeId), ne(avaliacoes.status, 'AGUARDANDO')))
            .orderBy(desc(avaliacoes.enviada_em), desc(avaliacoes.id)),
    ),

    moderar: adminProcedure
        .input(z.object({ id: zId, status: z.enum(['APROVADA', 'REJEITADA']) }))
        .mutation(async ({ ctx, input }) => {
            await ctx.db
                .update(avaliacoes)
                .set({ status: input.status })
                .where(and(eq(avaliacoes.id, input.id), eq(avaliacoes.id_unidade, ctx.session.unidadeId), ne(avaliacoes.status, 'AGUARDANDO')));
            return { ok: true };
        }),

    remover: adminProcedure.input(z.object({ id: zId })).mutation(async ({ ctx, input }) => {
        await ctx.db.delete(avaliacoes).where(and(eq(avaliacoes.id, input.id), eq(avaliacoes.id_unidade, ctx.session.unidadeId)));
        return { ok: true };
    }),
});
