const express = require('express');
const router = express.Router();
const pool = require('../db');

function verificarAdmin(req, res, next) {
    if (req.session && req.session.usuario) {
        return next();
    }
    return res.redirect('/admin/login');
}

// 1. Listar Produtos com Busca e Ordenação (GET /produtos)
router.get('/', verificarAdmin, async (req, res) => {
    const busca = (req.query.busca || '').trim();
    const ordenar = req.query.ordenar || 'padrao';

    let orderBy = `
        CASE id
            WHEN 28 THEN 1
            WHEN 18 THEN 2
            WHEN 14 THEN 3
            ELSE 4
        END ASC, id ASC
    `;

    if (ordenar === 'nome') {
        orderBy = 'Nome_do_produto ASC';
    } else if (ordenar === 'valor') {
        orderBy = 'Valor ASC';
    } else if (ordenar === 'estoque') {
        orderBy = 'Quantidade_em_estoque DESC';
    }

    try {
        let query = 'SELECT * FROM Produtos';
        const params = [];

        if (busca) {
            query += " WHERE LOWER(Nome_do_produto) LIKE LOWER($1) OR LOWER(COALESCE(Descricao, '')) LIKE LOWER($1)";
            params.push(`%${busca}%`);
        }

        query += ` ORDER BY ${orderBy}`;

        const result = await pool.query(query, params);

        res.render('produtos', {
            produtos: result.rows,
            busca,
            ordenar
        });
    } catch (err) {
        console.error('Erro ao listar produtos:', err);
        res.status(500).send('Erro ao carregar lista de produtos.');
    }
});

// 2. Criar Novo Produto (POST /produtos/criar)
router.post('/criar', verificarAdmin, async (req, res) => {
    const { id, nome_do_produto, descricao, quantidade_em_estoque, estoque_minimo, valor, adicionar_imagem, status } = req.body;
    try {
        let produtoId = parseInt(id);
        if (!produtoId) {
            const maxRes = await pool.query('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM Produtos');
            produtoId = maxRes.rows[0].next_id;
        }

        await pool.query(
            `INSERT INTO Produtos (id, Nome_do_produto, Descricao, Quantidade_em_estoque, Estoque_minimo, Valor, Adicionar_imagem, Status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
                produtoId,
                nome_do_produto.trim(),
                descricao || 'Livros',
                parseInt(quantidade_em_estoque) || 0,
                parseInt(estoque_minimo) || 5,
                parseFloat(String(valor).replace(',', '.')) || 0,
                adicionar_imagem || 'livro1.png',
                status || 'Ativo'
            ]
        );
        res.redirect('/produtos');
    } catch (err) {
        console.error('Erro ao criar produto:', err);
        res.status(500).send('Erro ao cadastrar produto: ' + err.message);
    }
});

// 3. Editar Produto (POST /produtos/editar/:id)
router.post('/editar/:id', verificarAdmin, async (req, res) => {
    const { nome_do_produto, descricao, quantidade_em_estoque, estoque_minimo, valor, adicionar_imagem, status } = req.body;
    try {
        await pool.query(
            `UPDATE Produtos
             SET Nome_do_produto = $1,
                 Descricao = $2,
                 Quantidade_em_estoque = $3,
                 Estoque_minimo = $4,
                 Valor = $5,
                 Adicionar_imagem = $6,
                 Status = $7
             WHERE id = $8`,
            [
                nome_do_produto.trim(),
                descricao || 'Livros',
                parseInt(quantidade_em_estoque) || 0,
                parseInt(estoque_minimo) || 5,
                parseFloat(String(valor).replace(',', '.')) || 0,
                adicionar_imagem || 'livro1.png',
                status || 'Ativo',
                req.params.id
            ]
        );
        res.redirect('/produtos');
    } catch (err) {
        console.error('Erro ao editar produto:', err);
        res.status(500).send('Erro ao atualizar produto.');
    }
});

// 4. Excluir Produto (POST /produtos/excluir/:id)
router.post('/excluir/:id', verificarAdmin, async (req, res) => {
    try {
        await pool.query('DELETE FROM Produtos WHERE id = $1', [req.params.id]);
        res.redirect('/produtos');
    } catch (err) {
        console.error('Erro ao excluir produto:', err);
        res.status(500).send('Erro ao excluir produto.');
    }
});


// ROTA PÚBLICA: Catálogo de Produtos para os usuários (GET /produtos/catalogo)
router.get('/catalogo', async (req, res) => {
    const busca = (req.query.busca || '').trim();
    try {
        let query = "SELECT * FROM Produtos WHERE Status = 'Ativo'";
        const params = [];

        if (busca) {
            query += " AND LOWER(Nome_do_produto) LIKE LOWER($1)";
            params.push(`%${busca}%`);
        }

        query += `
            ORDER BY CASE id
                WHEN 28 THEN 1
                WHEN 18 THEN 2
                WHEN 14 THEN 3
                WHEN 29 THEN 4
                WHEN 30 THEN 5
                WHEN 31 THEN 6
                ELSE 7
            END ASC, id ASC
        `;

        const result = await pool.query(query, params);
        res.render('catalogo', { produtos: result.rows, busca });
    } catch (err) {
        console.error('Erro ao carregar catálogo público:', err);
        res.status(500).send('Erro ao carregar catálogo de produtos.');
    }
});

module.exports = router;