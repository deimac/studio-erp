import { ArrowRight, GraduationCap, HeartHandshake, Sparkles } from 'lucide-react';
import { useReveal } from '@/lib/useReveal';
import { resolveImageUrl } from '@/lib/media';
import { useWhatsapp } from '@/lib/contato';
import type { SiteConfig } from '@/lib/catalogo';

const ICONES = [Sparkles, GraduationCap, HeartHandshake];

/** Textos padrão: usados enquanto nada foi preenchido em Configurações → Site. */
const PADRAO = {
    etiqueta: 'Sobre mim',
    saudacao: 'Olá, eu sou a',
    nome: 'Tayna',
    texto: 'Sou massoterapeuta em Maringá e apaixonada por cuidar das pessoas. Há mais de 4 anos ofereço momentos de bem-estar, alívio e autoestima, com protocolos que respeitam o tempo e as necessidades de cada corpo.',
    seloNumero: '4+',
    seloTexto: 'anos de\nmassoterapia',
    botao: 'Conversar com a Tayna',
    destaques: [
        { titulo: 'Técnica em Estética', texto: 'Formação profissional em técnicas estéticas avançadas.' },
        { titulo: 'Biomedicina', texto: 'Cursando, com foco em estética avançada.' },
        { titulo: 'Paixão pelo cuidado', texto: 'Cada sessão pensada para o seu corpo e o seu momento.' },
    ],
};

function lerDestaques(json?: string): Array<{ titulo: string; texto: string }> {
    if (!json) return PADRAO.destaques;
    try {
        const lista = JSON.parse(json);
        if (!Array.isArray(lista)) return PADRAO.destaques;
        return lista.filter((d) => d && (d.titulo || d.texto)).slice(0, 3);
    } catch {
        return PADRAO.destaques;
    }
}

/** Quebra de linha vira <br />. */
function comQuebras(texto: string) {
    return texto.split('\n').map((linha, i) => (i === 0 ? linha : [<br key={i} />, linha]));
}

export default function Sobre({ imagem, config = {} }: { imagem?: string; config?: SiteConfig }) {
    const whatsappUrl = useWhatsapp();
    const ref = useReveal<HTMLElement>();
    const nome = config.sobre_nome || PADRAO.nome;
    const seloNumero = config.sobre_selo_numero || PADRAO.seloNumero;
    const paragrafos = (config.sobre_texto || PADRAO.texto).split(/\n\s*\n|\n/).filter((p) => p.trim());
    const destaques = lerDestaques(config.sobre_destaques);
    return (
        <section className="about reveal" id="sobre" ref={ref}>
            <div className="ph-wrap">
                <div className="ph"><img src={resolveImageUrl(imagem) || '/images/tayna_sobre.png'} alt={nome} loading="lazy" /></div>
                {seloNumero && <div className="badge"><b>{seloNumero}</b><span>{comQuebras(config.sobre_selo_texto || PADRAO.seloTexto)}</span></div>}
            </div>
            <div className="txt">
                <span className="eyebrow">{config.sobre_etiqueta || PADRAO.etiqueta}</span>
                <h2>{config.sobre_saudacao || PADRAO.saudacao} <em>{nome}</em>.</h2>
                {paragrafos.map((p, i) => <p key={i}>{p}</p>)}
                {destaques.length > 0 && (
                    <div className="creds">
                        {destaques.map(({ titulo, texto }, i) => {
                            const Icone = ICONES[i % ICONES.length];
                            return <div className="cred" key={i}><span className="ic"><Icone /></span><b>{titulo}</b><small>{texto}</small></div>;
                        })}
                    </div>
                )}
                <a className="pill" href={whatsappUrl({})} target="_blank" rel="noreferrer">{config.sobre_botao || PADRAO.botao}<ArrowRight /></a>
            </div>
        </section>
    );
}
