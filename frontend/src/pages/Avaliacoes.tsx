import { useState } from 'react';
import { Check, MessageSquareOff, Star, Trash2, X } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { PillGroup } from '@/components/ui/pill-group';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-delete-dialog';
import { useToast } from '@/hooks/useToast';
import { trpc } from '@/services/trpc';
import { cn } from '@/lib/utils';

type Status = 'PENDENTE' | 'APROVADA' | 'REJEITADA';
type Avaliacao = {
    id: number;
    pessoa: string;
    nome_exibicao: string | null;
    nota: number | null;
    comentario: string | null;
    status: Status;
    enviada_em: string | null;
    servicos: string | null;
};
type Aba = 'PENDENTE' | 'APROVADA' | 'TODAS';

const STATUS: Record<Status, { label: string; cls: string }> = {
    PENDENTE: { label: 'Esperando aprovação', cls: 'border-amber-300 bg-amber-50 text-amber-800' },
    APROVADA: { label: 'No site', cls: 'border-emerald-300 bg-emerald-50 text-emerald-700' },
    REJEITADA: { label: 'Não aparece no site', cls: 'border-gray-300 bg-gray-50 text-gray-600' },
};

const VAZIO: Record<Aba, string> = {
    PENDENTE: 'Nenhuma avaliação esperando aprovação.',
    APROVADA: 'Nenhuma avaliação no site ainda.',
    TODAS: 'Nenhuma avaliação ainda. Peça uma pelo atendimento realizado (na Agenda) ou pelo cadastro da cliente (em Pessoas).',
};

function Estrelas({ nota }: { nota: number }) {
    return (
        <span className="inline-flex gap-0.5" role="img" aria-label={`${nota} de 5 estrelas`}>
            {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} aria-hidden className={cn('h-4 w-4', n <= nota ? 'fill-amber-400 text-amber-400' : 'text-gray-300')} />
            ))}
        </span>
    );
}

/** Avaliações que as clientes enviaram pelo link: aprovar (vai para o site), não mostrar ou apagar. */
export default function Avaliacoes() {
    const { toast } = useToast();
    const confirm = useConfirm();
    const utils = trpc.useUtils();
    const q = trpc.avaliacoes.list.useQuery();
    const lista = (q.data ?? []) as Avaliacao[];
    const [aba, setAba] = useState<Aba>('PENDENTE');
    const atualizar = () => utils.avaliacoes.list.invalidate();
    const moderar = trpc.avaliacoes.moderar.useMutation({ onSuccess: atualizar, onError: (e) => toast({ title: e.message, variant: 'error' }) });
    const remover = trpc.avaliacoes.remover.useMutation({ onSuccess: atualizar, onError: (e) => toast({ title: e.message, variant: 'error' }) });

    const pendentes = lista.filter((a) => a.status === 'PENDENTE').length;
    const visiveis = lista.filter((a) => aba === 'TODAS' || a.status === aba);

    async function apagar(a: Avaliacao) {
        const ok = await confirm({ title: 'Apagar avaliação', description: `A avaliação de ${a.pessoa} some de vez.`, confirmLabel: 'Apagar', variant: 'danger' });
        if (ok) remover.mutate({ id: a.id });
    }

    return (
        <div className="space-y-6">
            <PageHeader title="Avaliações" description="O que as clientes escreveram. Só as aprovadas aparecem no site." />
            <PillGroup label="Mostrar" value={aba} onChange={(v) => setAba(v as Aba)}
                options={[
                    { value: 'PENDENTE', label: pendentes ? `Para aprovar (${pendentes})` : 'Para aprovar' },
                    { value: 'APROVADA', label: 'No site' },
                    { value: 'TODAS', label: 'Todas' },
                ]} />

            {q.isLoading ? (
                <p className="py-8 text-center text-gray-400">Carregando…</p>
            ) : visiveis.length === 0 ? (
                <Card className="flex flex-col items-center gap-2 p-8 text-center">
                    <MessageSquareOff className="h-8 w-8 text-gray-300" aria-hidden />
                    <p className="max-w-md text-sm text-gray-500">{VAZIO[aba]}</p>
                </Card>
            ) : (
                <ul className="space-y-3">
                    {visiveis.map((a) => (
                        <li key={a.id}>
                            <Card className="space-y-2 p-4">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                    <p className="font-semibold">{a.pessoa}</p>
                                    <Estrelas nota={a.nota ?? 0} />
                                    <span className={cn('rounded-full border px-2 py-0.5 text-xs font-medium', STATUS[a.status].cls)}>{STATUS[a.status].label}</span>
                                </div>
                                <p className="whitespace-pre-line break-words text-sm">{a.comentario}</p>
                                <p className="text-xs text-gray-500">
                                    {a.enviada_em ? new Date(a.enviada_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : ''}
                                    {a.servicos ? ` · ${a.servicos}` : ''}
                                    {a.nome_exibicao ? ` · no site aparece como "${a.nome_exibicao}"` : ''}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    {a.status !== 'APROVADA' && (
                                        <Button size="sm" className="h-10 sm:h-9" disabled={moderar.isPending} onClick={() => moderar.mutate({ id: a.id, status: 'APROVADA' })}>
                                            <Check className="mr-1.5 h-4 w-4" />Aprovar e mostrar no site
                                        </Button>
                                    )}
                                    {a.status !== 'REJEITADA' && (
                                        <Button size="sm" variant="outline" className="h-10 sm:h-9" disabled={moderar.isPending} onClick={() => moderar.mutate({ id: a.id, status: 'REJEITADA' })}>
                                            <X className="mr-1.5 h-4 w-4" />{a.status === 'APROVADA' ? 'Tirar do site' : 'Não mostrar'}
                                        </Button>
                                    )}
                                    <Button size="sm" variant="ghost" className="ml-auto h-10 text-red-600 hover:bg-red-50 sm:h-9" onClick={() => apagar(a)}>
                                        <Trash2 className="mr-1.5 h-4 w-4" />Apagar
                                    </Button>
                                </div>
                            </Card>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
