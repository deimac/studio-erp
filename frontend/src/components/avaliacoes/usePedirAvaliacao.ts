import { trpc } from '@/services/trpc';
import { useToast } from '@/hooks/useToast';

/**
 * "Pedir avaliação": cria o link único da cliente e abre o WhatsApp com a mensagem pronta.
 * Sem telefone válido, copia a mensagem para colar onde quiser.
 */
export function usePedirAvaliacao() {
    const { toast } = useToast();
    const mut = trpc.avaliacoes.pedir.useMutation();

    async function pedir(input: { id_atendimento?: number; id_pessoa?: number }) {
        // A janela abre já no toque: aberta depois da resposta, o navegador do celular bloqueia
        const janela = window.open('', '_blank');
        try {
            const r = await mut.mutateAsync(input);
            if (r.whatsapp) {
                if (janela) janela.location.href = r.whatsapp;
                else window.location.href = r.whatsapp;
                return;
            }
            janela?.close();
            await navigator.clipboard?.writeText(r.mensagem).catch(() => undefined);
            toast({ title: 'Cliente sem telefone válido', description: 'Copiei a mensagem com o link: cole no WhatsApp dela.', variant: 'success' });
        } catch (e: any) {
            janela?.close();
            toast({ title: e.message ?? 'Não foi possível criar o link', variant: 'error' });
        }
    }

    /** Copia só o link, para enviar por outro meio (Instagram, SMS, outro WhatsApp). */
    async function copiarLink(input: { id_atendimento?: number; id_pessoa?: number }) {
        const promessa = mut.mutateAsync(input).then((r) => r.link);
        try {
            // ClipboardItem com promessa mantém o "toque" do usuário válido no Safari/iPhone
            if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
                await navigator.clipboard.write([
                    new ClipboardItem({ 'text/plain': promessa.then((l) => new Blob([l], { type: 'text/plain' })) }),
                ]);
            } else {
                await navigator.clipboard.writeText(await promessa);
            }
            toast({ title: 'Link copiado', description: 'Cole na conversa com a cliente.', variant: 'success' });
        } catch (e: any) {
            const link = await promessa.catch(() => null);
            if (link) window.prompt('Copie o link da avaliação:', link);
            else toast({ title: e?.message ?? 'Não foi possível criar o link', variant: 'error' });
        }
    }

    return { pedir, copiarLink, enviando: mut.isPending };
}
