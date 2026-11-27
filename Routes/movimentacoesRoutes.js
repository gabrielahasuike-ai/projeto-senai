const express = require('express');
const router = express.Router();
const pool = require('../db');

function verificarAdmin(req, res, next) {
    if (req.session && req.session.usuario) {
        return next();
    }
    return res.redirect('/admin/login');
}

// 1. Listar Movimentações (GET /movimentacoes)
router.get('/', verificarAdmin, async (req, res) => {
    try {
        const movs = await pool.query(`
            SELECT m.id, m.produto_id, m.tipo, m.quantidade, m.descricao, m.data, m.usuario_nome, p.nome_do_produto
            FROM Movimentacoes m
            LEFT JOIN Produtos p ON m.produto_id = p.id
            ORDER BY m.id ASC
        `);
        const produtos = await pool.query(
            'SELECT id, nome_do_produto FROM Produtos ORDER BY nome_do_produto ASC'
        );

        res.render('movimentacoes', {
            movimentacoes: movs.rows,
            produtos: produtos.rows
        });
    } catch (err) {
        console.error('Erro ao carregar movimentações:', err);
        res.status(500).send('Erro ao carregar movimentações.');
    }
});

// 2. Registrar Nova Movimentação (POST /movimentacoes/registrar)
router.post('/registrar', verificarAdmin, async (req, res) => {
    const { produto_id, tipo, quantidade } = req.body;
    const usuarioNome = req.session.usuario ? req.session.usuario.nome : 'Administrador';
    const qtd = parseInt(quantidade);

    try {
        const prodRes = await pool.query('SELECT nome_do_produto FROM Produtos WHERE id = $1', [produto_id]);
        const nomeProduto = prodRes.rows.length ? prodRes.rows[0].nome_do_produto : null;

        await pool.query(
            'INSERT INTO Movimentacoes (Produto_id, Tipo, Quantidade, Descricao, Usuario_nome) VALUES ($1, $2, $3, $4, $5)',
            [produto_id, tipo, qtd, nomeProduto, usuarioNome]
        );

        if (tipo === 'Entrada') {
            await pool.query(
                'UPDATE Produtos SET Quantidade_em_estoque = Quantidade_em_estoque + $1 WHERE id = $2',
                [qtd, produto_id]
            );
        } else {
            await pool.query(
                'UPDATE Produtos SET Quantidade_em_estoque = GREATEST(0, Quantidade_em_estoque - $1) WHERE id = $2',
                [qtd, produto_id]
            );
        }

        res.redirect('/movimentacoes');
    } catch (err) {
        console.error('Erro ao registrar movimentação:', err);
        res.status(500).send('Erro ao registrar movimentação.');
    }
});

// 3. Editar Movimentação (POST /movimentacoes/editar/:id)
router.post('/editar/:id', verificarAdmin, async (req, res) => {
    const { produto_id, tipo, quantidade } = req.body;
    try {
        const prodRes = await pool.query('SELECT nome_do_produto FROM Produtos WHERE id = $1', [produto_id]);
        const nomeProduto = prodRes.rows.length ? prodRes.rows[0].nome_do_produto : null;

        await pool.query(
            'UPDATE Movimentacoes SET Produto_id = $1, Tipo = $2, Quantidade = $3, Descricao = $4 WHERE id = $5',
            [produto_id, tipo, parseInt(quantidade), nomeProduto, req.params.id]
        );
        res.redirect('/movimentacoes');
    } catch (err) {
        console.error('Erro ao editar movimentação:', err);
        res.status(500).send('Erro ao editar movimentação.');
    }
});

// 4. Excluir Movimentação (POST /movimentacoes/excluir/:id)
router.post('/excluir/:id', verificarAdmin, async (req, res) => {
    try {
        await pool.query('DELETE FROM Movimentacoes WHERE id = $1', [req.params.id]);
        res.redirect('/movimentacoes');
    } catch (err) {
        console.error('Erro ao excluir movimentação:', err);
        res.status(500).send('Erro ao excluir movimentação.');
    }
});

module.exports = router;