import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Star } from 'lucide-react';
import { trpc } from '@/services/trpc';
import NotFound from '@/pages/NotFound';

const api = trpc as any;
const ROTULOS = ['', 'Ruim', 'Regular', 'Bom', 'Muito bom', 'Excelente'];

/** Página do link enviado pelo WhatsApp: o código identifica a cliente; ela só dá a nota e escreve. */
export default function AvaliarPage() {
    const { codigo = '' } = useParams();
    const q = api.public.getAvaliacao.useQuery({ codigo }, { enabled: codigo.length >= 8, retry: false });
    const enviar = api.public.enviarAvaliacao.useMutation();
    const [nota, setNota] = useState(0);
    const [passando, setPassando] = useState(0);
    const [comentario, setComentario] = useState('');
    const [erro, setErro] = useState('');

    useEffect(() => { document.title = 'Avaliar atendimento — Tayna Santos'; }, []);

    const dados = q.data as { primeiroNome: string; enviada: boolean } | null | undefined;
    if (codigo.length < 8 || (q.isFetched && !dados) || q.isError) {
        return <NotFound titulo="Link não encontrado" texto="Confira se o link está completo, ou peça um novo pelo WhatsApp." />;
    }
    if (q.isLoading) return <section className="rate" aria-busy="true" />;

    if (dados!.enviada || enviar.isSuccess) {
        return (
            <section className="rate rate-ok">
                <span className="mono" aria-hidden="true" />
                <h1>Obrigada, <em>{dados!.primeiroNome}</em>!</h1>
                <p>Sua avaliação foi recebida. Ela aparece no site depois de uma conferência rápida.</p>
                <Link className="pill" to="/">Ir para o site<ArrowRight /></Link>
            </section>
        );
    }

    function enviarAvaliacao(e: React.FormEvent) {
        e.preventDefault();
        setErro('');
        if (!nota) return setErro('Escolha de 1 a 5 estrelas.');
        if (comentario.trim().length < 10) return setErro('Conte um pouco mais (pelo menos 10 letras).');
        enviar.mutate({ codigo, nota, comentario: comentario.trim() }, { onError: (err: any) => setErro(err.message) });
    }

    const ativa = passando || nota;
    return (
        <section className="rate">
            <span className="eyebrow">Sua avaliação</span>
            <h1>Olá, <em>{dados!.primeiroNome}</em>! Como foi o seu atendimento?</h1>
            <form onSubmit={enviarAvaliacao} noValidate>
                <fieldset className="stars" onMouseLeave={() => setPassando(0)}>
                    <legend>Sua nota</legend>
                    {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" aria-label={`${n} de 5 estrelas`} aria-pressed={nota === n}
                            className={n <= ativa ? 'on' : ''} onMouseEnter={() => setPassando(n)} onClick={() => { setNota(n); setErro(''); }}>
                            <Star />
                        </button>
                    ))}
                    <span className="rotulo" aria-live="polite">{ROTULOS[ativa]}</span>
                </fieldset>
                <label htmlFor="comentario">Conte como foi</label>
                <textarea id="comentario" rows={5} maxLength={2000} value={comentario} onChange={(e) => setComentario(e.target.value)}
                    placeholder="O que você sentiu, o que mais gostou…" />
                <p className="aviso">No site aparece só o seu primeiro nome e a inicial do sobrenome.</p>
                {erro && <p className="erro" role="alert">{erro}</p>}
                <button className="pill" type="submit" disabled={enviar.isPending}>
                    {enviar.isPending ? 'Enviando…' : 'Enviar avaliação'}<ArrowRight />
                </button>
            </form>
        </section>
    );
}
