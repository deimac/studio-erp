import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Star } from 'lucide-react';
import type { ProtocoloResumo } from '@/lib/catalogo';
import { useReveal } from '@/lib/useReveal';
import { formatDuracoes } from '@/lib/format';
import { useWhatsapp } from '@/lib/contato';
import { useAvaliacoes } from '@/lib/avaliacoes';

export default function ValePresente({ protocolo }: { protocolo?: ProtocoloResumo }) {
    const whatsappUrl = useWhatsapp();
    const ref = useReveal<HTMLElement>();
    // Avaliações reais, aprovadas no admin. Sem nenhuma, a caixa some.
    const avaliacoes = useAvaliacoes();
    const [i, setI] = useState(0);
    const d = avaliacoes.length ? avaliacoes[i % avaliacoes.length] : null;
    const mover = (n: number) => setI((i + n + avaliacoes.length) % avaliacoes.length);
    return (
        <section className={`offer reveal${d ? '' : ' solo'}`} id="vale-presente" ref={ref}>
            <div>
                <span className="eyebrow">Vale-presente</span>
                <h2>Presenteie com uma<br /><em>pausa de verdade</em></h2>
                <ul className="checks">
                    {protocolo && <li><i><Check /></i>{protocolo.nome}{protocolo.duracoes.length ? ` · ${formatDuracoes(protocolo.duracoes)}` : ''}</li>}
                    <li><i><Check /></i>Chá, escalda-pés e massagens</li>
                    <li><i><Check /></i>Vale enviado pelo WhatsApp</li>
                </ul>
                <a className="pill" href={whatsappUrl({ protocolo: protocolo?.nome, valePresente: true })} target="_blank" rel="noreferrer">Quero presentear<ArrowRight /></a>
            </div>
            {d && (
                <figure className="quote" aria-live="polite">
                    <div className="q" aria-hidden="true">“</div>
                    <span className="estrelas" role="img" aria-label={`${d.nota} de 5 estrelas`}>
                        {Array.from({ length: d.nota ?? 0 }, (_, k) => <Star key={k} aria-hidden="true" />)}
                    </span>
                    <p>{d.comentario}</p>
                    <small>— {d.nome}</small>
                    {avaliacoes.length > 1 && (
                        <span className="arrows">
                            <button className="circle-btn" aria-label="Avaliação anterior" onClick={() => mover(-1)}><ArrowLeft /></button>
                            <button className="circle-btn" aria-label="Próxima avaliação" onClick={() => mover(1)}><ArrowRight /></button>
                        </span>
                    )}
                </figure>
            )}
        </section>
    );
}
