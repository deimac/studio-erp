-- Avaliações de clientes. A clínica cria um link único (código) para a cliente,
-- a partir do atendimento ou do cadastro, e manda pelo WhatsApp.
-- AGUARDANDO: link criado, cliente ainda não avaliou. PENDENTE: avaliou, falta aprovar.
-- APROVADA: aparece no site. REJEITADA: não aparece.
CREATE TABLE IF NOT EXISTS avaliacoes (
    id SERIAL PRIMARY KEY,
    id_unidade INT NOT NULL,
    id_pessoa INT NOT NULL,
    id_atendimento INT NULL,
    id_profissional INT NULL,
    codigo VARCHAR(40) NOT NULL,
    nota TINYINT NULL,
    comentario TEXT NULL,
    nome_exibicao VARCHAR(80) NULL,
    status ENUM('AGUARDANDO', 'PENDENTE', 'APROVADA', 'REJEITADA') NOT NULL DEFAULT 'AGUARDANDO',
    enviada_em TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE INDEX uq_avaliacoes_codigo (codigo),
    INDEX idx_avaliacoes_unidade_status (id_unidade, status),
    INDEX idx_avaliacoes_pessoa (id_pessoa)
);
