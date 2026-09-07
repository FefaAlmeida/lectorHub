-- Migration: Integridade e desempenho da tabela emprestimos
-- Data: 2026-09-07
-- Descrição: Dois ajustes independentes.
--
-- 1. Índice em `status`. A listagem do painel filtra por status com paginação
--    e `resumo()` faz três COUNT por status; sem índice cada um varre a tabela.
--
-- 2. A FK de `id_livro` era ON DELETE CASCADE: excluir um livro apagava junto
--    todo o histórico de empréstimos dele — as devoluções registradas, o
--    ranking de mais emprestados e a linha do tempo de cada leitor. Passa a
--    RESTRICT, como já é o vínculo entre livros e categorias. O controller
--    checa antes e explica o motivo, então o erro cru do MySQL não aparece.

USE lector_hub;

CREATE INDEX idx_emprestimos_status ON emprestimos (status);

ALTER TABLE emprestimos DROP FOREIGN KEY emprestimos_ibfk_1;

ALTER TABLE emprestimos
  ADD CONSTRAINT emprestimos_ibfk_1
  FOREIGN KEY (id_livro) REFERENCES livros (id_livro)
  ON DELETE RESTRICT ON UPDATE CASCADE;
