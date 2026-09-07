import { getConnection } from '../config/database.js';

// Tabela `emprestimos` (migration 20260804_004):
//   id_emprestimo INT PK AI | id_livro FK | id_usuario FK
//   data_solicitacao | data_emprestimo | data_devolucao_prevista | data_devolucao_real
//   status ENUM('PENDENTE','EMPRESTADO','DEVOLVIDO','RECUSADO','CANCELADO')

// --- REGRAS DE EMPRÉSTIMO ---
// Um pedido PENDENTE já reserva uma vaga: se ele for aprovado vira empréstimo,
// então contá-lo evita que o usuário abra 10 pedidos e estoure o limite.
export const STATUS_ATIVOS = ['PENDENTE', 'EMPRESTADO'];
export const LIMITE_EMPRESTIMOS = 2;
export const PRAZO_DIAS = 14;

// Atraso é contado por DIA (não por hora): no dia do vencimento ainda não
// está atrasado; no dia seguinte, está. DATEDIFF e CURDATE() usam a mesma régua.
const SELECT_COM_LIVRO = `
    SELECT
        e.id_emprestimo,
        e.id_livro,
        e.id_usuario,
        e.data_solicitacao,
        e.data_emprestimo,
        e.data_devolucao_prevista,
        e.data_devolucao_real,
        e.status,
        DATEDIFF(DATE(e.data_devolucao_prevista), CURDATE()) AS dias_restantes,
        l.titulo,
        l.autor,
        l.categoria_id,
        cat.nome AS categoria,
        l.ano_publicacao,
        l.capa_url,
        l.excluido_em AS livro_excluido_em,
        u.nome AS usuario_nome,
        u.email AS usuario_email,
        u.telefone AS usuario_telefone
    FROM emprestimos e
    -- Sem filtro de excluido_em: livro tirado do acervo (migration 013)
    -- continua aparecendo no histórico de quem o pegou emprestado, com título
    -- e capa. É exatamente para isso que a linha do livro não é apagada.
    INNER JOIN livros l ON e.id_livro = l.id_livro
    INNER JOIN categorias cat ON cat.id_categoria = l.categoria_id
    INNER JOIN usuarios u ON e.id_usuario = u.id_usuario
`;

// `atrasado` só faz sentido para quem está com o livro na mão.
function normalizar(emprestimo) {
    if (!emprestimo) return null;

    const diasRestantes =
        emprestimo.dias_restantes === null
            ? null
            : Number(emprestimo.dias_restantes);

    return {
        ...emprestimo,
        dias_restantes: diasRestantes,
        // O livro saiu do acervo, mas o empréstimo continua aqui. A tela usa
        // isso para marcar a linha e não oferecer a ficha, que não existe mais.
        livro_excluido: Boolean(emprestimo.livro_excluido_em),
        atrasado:
            emprestimo.status === 'EMPRESTADO' &&
            diasRestantes !== null &&
            diasRestantes < 0
    };
}

async function consultar(sql, valores = []) {
    const connection = await getConnection();
    try {
        const [rows] = await connection.execute(sql, valores);
        return rows;
    } finally {
        connection.release();
    }
}

class EmprestimoModel {

    // --- CONSULTAS DE REGRA ---

    // Quantos empréstimos ocupam vaga hoje (pendentes + em mãos)
    static async contarAtivos(idUsuario) {
        const rows = await consultar(
            `SELECT COUNT(*) AS total FROM emprestimos
             WHERE id_usuario = ? AND status IN ('PENDENTE', 'EMPRESTADO')`,
            [idUsuario]
        );
        return Number(rows[0].total);
    }

    // O livro está na mão de alguém agora?
    static async livroEstaEmprestado(idLivro) {
        const rows = await consultar(
            `SELECT COUNT(*) AS total FROM emprestimos
             WHERE id_livro = ? AND status = 'EMPRESTADO'`,
            [idLivro]
        );
        return Number(rows[0].total) > 0;
    }

    // Empréstimos com prazo vencido e livro ainda não devolvido
    static async listarAtrasados(idUsuario) {
        const rows = await consultar(
            `${SELECT_COM_LIVRO}
             WHERE e.id_usuario = ?
               AND e.status = 'EMPRESTADO'
               AND DATE(e.data_devolucao_prevista) < CURDATE()
             ORDER BY e.data_devolucao_prevista ASC`,
            [idUsuario]
        );
        return rows.map(normalizar);
    }

    // Impede pedir de novo um livro que o usuário já tem ou já solicitou
    static async possuiAtivoDoLivro(idUsuario, idLivro) {
        const rows = await consultar(
            `SELECT id_emprestimo, status FROM emprestimos
             WHERE id_usuario = ? AND id_livro = ? AND status IN ('PENDENTE', 'EMPRESTADO')
             LIMIT 1`,
            [idUsuario, idLivro]
        );
        return rows[0] || null;
    }

    // --- LEITURA ---

    static async listarPorUsuario(idUsuario) {
        const rows = await consultar(
            `${SELECT_COM_LIVRO} WHERE e.id_usuario = ? ORDER BY e.data_solicitacao DESC`,
            [idUsuario]
        );
        return rows.map(normalizar);
    }

    static async buscarPorId(idEmprestimo) {
        const rows = await consultar(
            `${SELECT_COM_LIVRO} WHERE e.id_emprestimo = ?`,
            [idEmprestimo]
        );
        return normalizar(rows[0]);
    }

    static async listarTodos({ status = '', pagina = 1, limite = 20 } = {}) {
        // LIMIT/OFFSET não aceitam placeholder em prepared statement no MySQL.
        const limiteSeguro = Math.min(Math.max(parseInt(limite) || 20, 1), 100);
        const paginaSegura = Math.max(parseInt(pagina) || 1, 1);
        const offset = (paginaSegura - 1) * limiteSeguro;

        const where = status ? 'WHERE e.status = ?' : '';
        const valores = status ? [status] : [];

        const rows = await consultar(
            `${SELECT_COM_LIVRO} ${where}
             ORDER BY e.data_solicitacao DESC
             LIMIT ${limiteSeguro} OFFSET ${offset}`,
            valores
        );

        const totalRows = await consultar(
            `SELECT COUNT(*) AS total FROM emprestimos e ${where}`,
            valores
        );

        const total = Number(totalRows[0].total);

        return {
            emprestimos: rows.map(normalizar),
            total,
            pagina: paginaSegura,
            limite: limiteSeguro,
            totalPaginas: Math.ceil(total / limiteSeguro)
        };
    }

    // Números do painel admin
    static async resumo() {
        const rows = await consultar(`
            SELECT
                (SELECT COUNT(*) FROM livros WHERE excluido_em IS NULL) AS livros,
                (SELECT COUNT(*) FROM livros
                   WHERE disponivel = 1 AND excluido_em IS NULL) AS livros_disponiveis,
                (SELECT COUNT(*) FROM usuarios WHERE tipo = 'cliente') AS usuarios,
                (SELECT COUNT(*) FROM emprestimos WHERE status = 'PENDENTE') AS pendentes,
                (SELECT COUNT(*) FROM emprestimos WHERE status = 'EMPRESTADO') AS emprestados,
                (SELECT COUNT(*) FROM emprestimos
                   WHERE status = 'EMPRESTADO'
                     AND DATE(data_devolucao_prevista) < CURDATE()) AS atrasados
        `);

        const r = rows[0];
        return {
            livros: Number(r.livros),
            livros_disponiveis: Number(r.livros_disponiveis),
            usuarios: Number(r.usuarios),
            pendentes: Number(r.pendentes),
            emprestados: Number(r.emprestados),
            atrasados: Number(r.atrasados)
        };
    }

    // Ranking de livros por número de empréstimos já concedidos.
    // Conta EMPRESTADO e DEVOLVIDO: pedido recusado ou cancelado nunca virou
    // empréstimo, e contá-lo inflaria a popularidade do livro.
    // Livro excluído fica de fora: o painel usa este ranking para decidir o que
    // repor, e não há o que repor num título que saiu do acervo.
    static async maisEmprestados(limite = 5) {
        const limiteSeguro = Math.min(Math.max(parseInt(limite) || 5, 1), 20);

        const rows = await consultar(`
            SELECT
                l.id_livro AS id,
                l.titulo,
                l.autor,
                l.capa_url,
                COUNT(*) AS total
            FROM emprestimos e
            INNER JOIN livros l ON l.id_livro = e.id_livro
            WHERE e.status IN ('EMPRESTADO', 'DEVOLVIDO')
              AND l.excluido_em IS NULL
            GROUP BY l.id_livro, l.titulo, l.autor, l.capa_url
            ORDER BY total DESC, l.titulo ASC
            LIMIT ${limiteSeguro}
        `);

        return rows.map((linha) => ({ ...linha, total: Number(linha.total) }));
    }

    // Empréstimos concedidos por mês, do mais antigo ao mais recente.
    // A série sai completa (meses sem empréstimo entram com zero) para o
    // gráfico não "pular" períodos e dar impressão errada de continuidade.
    //
    // O corte é o PRIMEIRO DIA do mês mais antigo, não "hoje menos N meses".
    // Com CURDATE() a janela começava no dia 7 (por exemplo), enquanto a série
    // exibia o mês de abril inteiro: a barra mais antiga do gráfico saía
    // sempre subcontada, faltando os empréstimos do começo daquele mês.
    static async porMes(meses = 6) {
        const mesesSeguro = Math.min(Math.max(parseInt(meses) || 6, 1), 24);

        const rows = await consultar(`
            SELECT
                DATE_FORMAT(data_emprestimo, '%Y-%m') AS mes,
                COUNT(*) AS total
            FROM emprestimos
            WHERE data_emprestimo IS NOT NULL
              AND data_emprestimo >= DATE_SUB(
                    DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                    INTERVAL ${mesesSeguro - 1} MONTH
                  )
            GROUP BY mes
        `);

        const contagem = new Map(rows.map((r) => [r.mes, Number(r.total)]));
        const serie = [];
        const hoje = new Date();

        for (let i = mesesSeguro - 1; i >= 0; i--) {
            const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
            const chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            serie.push({ mes: chave, total: contagem.get(chave) || 0 });
        }

        return serie;
    }

    // --- ESCRITA ---

    // O INSERT só grava se as três regras continuarem valendo no instante da
    // escrita: vaga livre, nenhum pedido ativo do mesmo livro e livro na
    // estante. O controller já checa antes para dar mensagem boa, mas entre a
    // checagem e a gravação cabe outra requisição do mesmo usuário — dois
    // pedidos simultâneos passavam pela verificação e estouravam o limite.
    // Devolve null quando a condição falhou; o controller traduz para 409.
    static async criarSolicitacao(idUsuario, idLivro) {
        const connection = await getConnection();
        try {
            const [result] = await connection.execute(
                `INSERT INTO emprestimos (id_livro, id_usuario, status)
                 SELECT ?, ?, 'PENDENTE' FROM DUAL
                 WHERE (SELECT COUNT(*) FROM emprestimos
                          WHERE id_usuario = ? AND status IN ('PENDENTE', 'EMPRESTADO')) < ?
                   AND NOT EXISTS (SELECT 1 FROM emprestimos
                                     WHERE id_usuario = ? AND id_livro = ?
                                       AND status IN ('PENDENTE', 'EMPRESTADO'))
                   AND EXISTS (SELECT 1 FROM livros
                                 WHERE id_livro = ? AND disponivel = 1
                                   AND excluido_em IS NULL)`,
                [idLivro, idUsuario, idUsuario, LIMITE_EMPRESTIMOS, idUsuario, idLivro, idLivro]
            );
            return result.affectedRows > 0 ? result.insertId : null;
        } finally {
            connection.release();
        }
    }

    // Aprovar é uma operação só: o pedido vira empréstimo, o livro sai da
    // estante e os OUTROS pedidos pendentes do mesmo livro são recusados.
    //
    // Sem essa recusa em cascata eles ficavam presos para sempre: o livro já
    // não está disponível, então aprovar devolve 409, e enquanto isso cada um
    // continua ocupando uma das vagas do leitor que pediu.
    //
    // Tudo numa transação porque os três passos precisam valer juntos — antes
    // o status e a disponibilidade eram dois UPDATEs soltos no controller.
    static async aprovar(idEmprestimo, prazoDias = PRAZO_DIAS) {
        const connection = await getConnection();

        try {
            await connection.beginTransaction();

            // O JOIN com livros faz a checagem de disponibilidade acontecer na
            // própria escrita: se outro pedido do mesmo livro foi aprovado no
            // meio do caminho, esta linha simplesmente não é afetada.
            const [aprovado] = await connection.execute(
                `UPDATE emprestimos e
                   JOIN livros l ON l.id_livro = e.id_livro
                    SET e.status = 'EMPRESTADO',
                        e.data_emprestimo = NOW(),
                        e.data_devolucao_prevista = DATE_ADD(NOW(), INTERVAL ? DAY),
                        e.data_devolucao_real = NULL
                  WHERE e.id_emprestimo = ?
                    AND e.status = 'PENDENTE'
                    AND l.disponivel = 1`,
                [prazoDias, idEmprestimo]
            );

            if (aprovado.affectedRows === 0) {
                await connection.rollback();
                return { ok: false, recusados: 0 };
            }

            const [[linha]] = await connection.execute(
                'SELECT id_livro FROM emprestimos WHERE id_emprestimo = ?',
                [idEmprestimo]
            );

            await connection.execute(
                'UPDATE livros SET disponivel = 0 WHERE id_livro = ?',
                [linha.id_livro]
            );

            const [recusa] = await connection.execute(
                `UPDATE emprestimos SET status = 'RECUSADO'
                  WHERE id_livro = ? AND status = 'PENDENTE' AND id_emprestimo <> ?`,
                [linha.id_livro, idEmprestimo]
            );

            await connection.commit();
            return { ok: true, recusados: recusa.affectedRows };

        } catch (erro) {
            await connection.rollback();
            throw erro;
        } finally {
            connection.release();
        }
    }

    // Devolver também é atômico: o livro volta para a estante no mesmo passo
    // em que o empréstimo é encerrado.
    static async registrarDevolucao(idEmprestimo) {
        const connection = await getConnection();

        try {
            await connection.beginTransaction();

            const [devolvido] = await connection.execute(
                `UPDATE emprestimos
                    SET status = 'DEVOLVIDO', data_devolucao_real = NOW()
                  WHERE id_emprestimo = ? AND status = 'EMPRESTADO'`,
                [idEmprestimo]
            );

            if (devolvido.affectedRows === 0) {
                await connection.rollback();
                return false;
            }

            const [[linha]] = await connection.execute(
                'SELECT id_livro FROM emprestimos WHERE id_emprestimo = ?',
                [idEmprestimo]
            );

            await connection.execute(
                'UPDATE livros SET disponivel = 1 WHERE id_livro = ?',
                [linha.id_livro]
            );

            await connection.commit();
            return true;

        } catch (erro) {
            await connection.rollback();
            throw erro;
        } finally {
            connection.release();
        }
    }

    // Recusa todos os pedidos pendentes de um livro. Usado quando o admin tira
    // o livro de circulação pela ficha: sem isso os pendentes viram pedidos
    // impossíveis de aprovar, segurando vaga de quem pediu.
    static async recusarPendentesDoLivro(idLivro) {
        const connection = await getConnection();
        try {
            const [result] = await connection.execute(
                `UPDATE emprestimos SET status = 'RECUSADO'
                  WHERE id_livro = ? AND status = 'PENDENTE'`,
                [idLivro]
            );
            return result.affectedRows;
        } finally {
            connection.release();
        }
    }

    // Mudança simples de status (recusar, cancelar). Aprovar e devolver têm
    // método próprio porque mexem também no livro.
    //
    // `statusEsperado` trava a transição: a linha só muda se ainda estiver no
    // status que o controller leu. Sem isso, dois cliques em Recusar/Cancelar
    // sobre a mesma linha aplicavam a mudança duas vezes.
    static async atualizarStatus(idEmprestimo, status, statusEsperado = null) {
        const connection = await getConnection();
        try {
            const [result] = statusEsperado
                ? await connection.execute(
                    'UPDATE emprestimos SET status = ? WHERE id_emprestimo = ? AND status = ?',
                    [status, idEmprestimo, statusEsperado]
                )
                : await connection.execute(
                    'UPDATE emprestimos SET status = ? WHERE id_emprestimo = ?',
                    [status, idEmprestimo]
                );
            return result.affectedRows > 0;
        } finally {
            connection.release();
        }
    }

    // Soma dias ao prazo atual (só faz sentido em EMPRESTADO)
    static async estenderPrazo(idEmprestimo, dias) {
        const connection = await getConnection();
        try {
            const [result] = await connection.execute(
                `UPDATE emprestimos
                 SET data_devolucao_prevista = DATE_ADD(data_devolucao_prevista, INTERVAL ? DAY)
                 WHERE id_emprestimo = ?`,
                [dias, idEmprestimo]
            );
            return result.affectedRows > 0;
        } finally {
            connection.release();
        }
    }
}

export default EmprestimoModel;
