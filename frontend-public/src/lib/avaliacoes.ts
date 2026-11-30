import { trpc } from '@/services/trpc';

export type AvaliacaoSite = { id: number; nome: string | null; nota: number | null; comentario: string | null; enviada_em: string | null };

const api = trpc as any;

/** Avaliações aprovadas no admin. */
export function useAvaliacoes(): AvaliacaoSite[] {
    const q = api.public.listAvaliacoes.useQuery(undefined, { staleTime: 5 * 60_000 });
    return (q.data ?? []) as AvaliacaoSite[];
}
