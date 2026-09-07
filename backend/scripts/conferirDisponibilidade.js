import 'dotenv/config';

import { getConnection } from '../config/database.js';

// Confere se `livros.disponivel` bate com a tabela de empréstimos.
//
// `disponivel` é um campo solto: nada no banco garante que ele acompanhe os
// empréstimos. Quem o move é sempre o código (aprovar tira da estante,
// devolver devolve), então em operação normal ele fica certo — mas some do
// prumo se alguém apagar linhas de `emprestimos` direto no banco, e é assim
// que ele já saiu do lugar aqui: doze linhas de teste foram removidas e a
// flag do livro ficou marcando "emprestado" sem ninguém com ele.
//
// Só relata; não corrige sozinho. `disponivel = 0` sem empréstimo também é um
// estado legítimo — livro em manutenção, extraviado, fora de circulação — e
// não há como distinguir os dois casos olhando o banco. Quem decide é a
// bibliotecária, pela ficha do livro no painel.
//
//   npm run conferir:disponibilidade

async function consultar(sql) {
    const connection = await getConnection();
    try {
        const [rows] = await connection.execute(sql);
        return rows;
    } finally {
        connection.release();
    }
}

async function conferir() {
    // Grave: o livro está na estante para os leitores, mas alguém está com ele.
    // Dois leitores podem acabar com o mesmo exemplar.
    const naEstanteMasEmprestado = await consultar(`
        SELECT l.id_livro, l.titulo
        FROM livros l
        WHERE l.disponivel = 1
          AND EXISTS (SELECT 1 FROM emprestimos e
                       WHERE e.id_livro = l.id_livro AND e.status = 'EMPRESTADO')
        ORDER BY l.titulo
    `);

    // Suspeito: ninguém está com o livro, mas ele não aparece para empréstimo.
    // Livro excluído (migration 013) é indisponível de propósito e fica de fora.
    const foraSemEmprestimo = await consultar(`
        SELECT l.id_livro, l.titulo,
               (SELECT COUNT(*) FROM emprestimos e
                 WHERE e.id_livro = l.id_livro AND e.status = 'PENDENTE') AS pendentes
        FROM livros l
        WHERE l.disponivel = 0
          AND l.excluido_em IS NULL
          AND NOT EXISTS (SELECT 1 FROM emprestimos e
                           WHERE e.id_livro = l.id_livro AND e.status = 'EMPRESTADO')
        ORDER BY l.titulo
    `);

    // Não deveria mais acontecer: aprovar recusa os outros pendentes do livro,
    // e tirar de circulação pela ficha recusa todos. Se aparecer, é sinal de
    // escrita fora do sistema.
    const pendentesPresos = await consultar(`
        SELECT e.id_emprestimo, u.nome AS leitor, l.titulo
        FROM emprestimos e
        JOIN livros l ON l.id_livro = e.id_livro
        JOIN usuarios u ON u.id_usuario = e.id_usuario
        WHERE e.status = 'PENDENTE' AND l.disponivel = 0
        ORDER BY e.id_emprestimo
    `);

    console.log('\n=== Disponibilidade dos livros ===\n');

    if (naEstanteMasEmprestado.length === 0) {
        console.log('OK  Nenhum livro marcado como disponível está na mão de alguém.');
    } else {
        console.log('ERRO  Livros na estante que estão emprestados:');
        naEstanteMasEmprestado.forEach((l) => console.log(`      #${l.id_livro} ${l.titulo}`));
        console.log('      Registre a devolução ou corrija a ficha no painel.\n');
    }

    if (foraSemEmprestimo.length === 0) {
        console.log('OK  Nenhum livro fora da estante sem empréstimo ativo.');
    } else {
        console.log('\nATENÇÃO  Fora da estante sem ninguém com eles:');
        foraSemEmprestimo.forEach((l) =>
            console.log(
                `      #${l.id_livro} ${l.titulo}` +
                (l.pendentes > 0 ? `  (${l.pendentes} pedido(s) pendente(s) travado(s))` : '')
            )
        );
        console.log('      Pode ser proposital (manutenção, extravio). Se não for,');
        console.log('      marque como disponível na ficha do livro.');
    }

    if (pendentesPresos.length > 0) {
        console.log('\nERRO  Pedidos pendentes que não podem ser aprovados:');
        pendentesPresos.forEach((e) =>
            console.log(`      #${e.id_emprestimo} ${e.leitor} — ${e.titulo}`)
        );
        console.log('      Cada um ocupa uma vaga do leitor. Recuse ou libere o livro.');
    }

    console.log('');
}

try {
    await conferir();
    process.exit(0);
} catch (error) {
    console.error('Falha ao conferir disponibilidade:', error.message);
    process.exit(1);
}
