-- Migration: Exclusão lógica de livros
-- Data: 2026-09-07
-- Descrição: Excluir um livro apagava a linha, e a FK ON DELETE RESTRICT
-- (migration 012) existia justamente para impedir isso quando havia empréstimo
-- registrado — o preço era que livro com histórico nunca podia sair do acervo,
-- nem depois de um pedido recusado.
--
-- Agora a exclusão marca `excluido_em`. O livro some do catálogo, da busca, da
-- vitrine e das contagens do painel, mas a linha continua existindo: o
-- histórico de cada leitor, as devoluções e o ranking seguem apontando para um
-- título de verdade, sem FK travando nada.
--
-- `disponivel = 0` é gravado junto na exclusão: todas as regras de empréstimo
-- já olham essa coluna, então nenhum pedido novo escapa por um caminho antigo.

USE lector_hub;

ALTER TABLE livros
  ADD COLUMN excluido_em DATETIME NULL DEFAULT NULL AFTER capa_url;

-- Toda leitura do acervo filtra por esta coluna.
CREATE INDEX idx_livros_excluido_em ON livros (excluido_em);
