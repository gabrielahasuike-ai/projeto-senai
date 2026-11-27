const express = require('express');
const router = express.Router();
const pool = require('../db');

function verificarAdmin(req, res, next) {
    if (req.session && req.session.usuario) {
        return next();
    }
    return res.redirect('/admin/login');
}

// 1. Listar Categorias (GET /categorias)
router.get('/', verificarAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM Categorias WHERE Status = 'Ativo' ORDER BY id ASC"
        );
        res.render('categorias', { categorias: result.rows });
    } catch (err) {
        console.error('Erro ao carregar categorias:', err);
        res.status(500).send('Erro ao carregar categorias.');
    }
});

// 2. Criar Nova Categoria (POST /categorias/criar)
router.post('/criar', verificarAdmin, async (req, res) => {
    const { conteudo, status, imagem } = req.body;
    const imgFinal = imagem && imagem.trim() !== '' ? imagem.trim() : null;

    try {
        await pool.query(
            'INSERT INTO Categorias (Conteudo, Status, Imagem) VALUES ($1, $2, $3)',
            [conteudo.trim(), status || 'Ativo', imgFinal]
        );
        res.redirect('/categorias');
    } catch (err) {
        console.error('Erro ao criar categoria:', err);
        res.status(500).send('Erro ao cadastrar categoria.');
    }
});

// 3. Editar Categoria (POST /categorias/editar/:id)
router.post('/editar/:id', verificarAdmin, async (req, res) => {
    const { conteudo, status, imagem } = req.body;
    const imgFinal = imagem && imagem.trim() !== '' ? imagem.trim() : null;

    try {
        await pool.query(
            'UPDATE Categorias SET Conteudo = $1, Status = $2, Imagem = $3 WHERE id = $4',
            [conteudo.trim(), status || 'Ativo', imgFinal, req.params.id]
        );
        res.redirect('/categorias');
    } catch (err) {
        console.error('Erro ao editar categoria:', err);
        res.status(500).send('Erro ao atualizar categoria.');
    }
});

// 4. Excluir Categoria (POST /categorias/excluir/:id)
router.post('/excluir/:id', verificarAdmin, async (req, res) => {
    try {
        await pool.query('DELETE FROM Categorias WHERE id = $1', [req.params.id]);
        res.redirect('/categorias');
    } catch (err) {
        console.error('Erro ao excluir categoria:', err);
        res.status(500).send('Erro ao excluir categoria.');
    }
});

module.exports = router;