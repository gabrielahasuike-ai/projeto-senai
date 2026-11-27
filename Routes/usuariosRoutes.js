const express = require('express');
const router = express.Router();
const pool = require('../db');

// Middleware para proteger as rotas do painel
function verificarAdmin(req, res, next) {
    if (req.session.usuario) {
        return next();
    }
    return res.redirect('/admin/login');
}

// 1. Exibir a tela de Login Admin (GET /admin/login)
router.get('/login', (req, res) => {
    res.render('login', { erro: null });
});

// 2. Processar o Login (POST /admin/login)
router.post('/login', async (req, res) => {
    const { email, senha } = req.body;
    console.log(req.body)
    try {
        const resultado = await pool.query(
            `SELECT * FROM usuarios WHERE email = $1 AND senha = $2`
            , [email, senha]);

        if (resultado.rows.length === 0) {
            return res.render('login', { erro: 'E-mail ou senha inválidos.' });
        }
        const usuario = resultado.rows[0];
        req.session.usuario = {
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            status: usuario.status
        };
        // Garante que a sessão seja salva antes de redirecionar
        req.session.save((err) => {
            if (err) {
                console.error('Erro ao salvar sessão:', err);
                return res.render('login', { erro: 'Erro ao iniciar sessão.' });
            }
            return res.redirect('/admin/dashboard');
        });
    } catch (err) {
        console.error('Erro no login:', err);
        return res.render('login', { erro: 'Erro interno no servidor.' });
    }
});

// 3. Rota Protegida do Dashboard (GET /admin/dashboard)
router.get('/dashboard', verificarAdmin, async (req, res) => {
    try {
        const resAtivos = await pool.query(

            "SELECT COUNT(*) AS total FROM Produtos WHERE Status = 'Ativo'"
        );
        const produtosAtivos = parseInt(resAtivos.rows[0].total) || 0;

        const resItens = await pool.query(
            "SELECT COALESCE(SUM(Quantidade_em_estoque), 0) AS total FROM Produtos WHERE Status = 'Ativo'"
        );
        const itensEstoque = parseInt(resItens.rows[0].total) || 0;

        const resAbaixoMinimo = await pool.query(
            "SELECT COUNT(*) AS total FROM Produtos WHERE Quantidade_em_estoque <= Estoque_minimo"
        );
        const abaixoMinimo = parseInt(resAbaixoMinimo.rows[0].total) || 0;

        const resValorTotal = await pool.query(
            "SELECT COALESCE(SUM(Quantidade_em_estoque * Valor), 0) AS total FROM Produtos WHERE Status = 'Ativo'"
        );
        const valorTotal = parseFloat(resValorTotal.rows[0].total).toFixed(2).replace('.', ',');

        const resListaBaixoEstoque = await pool.query(`
            SELECT id, Nome_do_produto, Quantidade_em_estoque, Estoque_minimo
            FROM Produtos
            WHERE Quantidade_em_estoque <= Estoque_minimo
            ORDER BY Quantidade_em_estoque ASC
            LIMIT 6
        `);

        const resCategorias = await pool.query(
            "SELECT id, Conteudo FROM Categorias WHERE Status = 'Ativo' LIMIT 5"
        );

        res.render('index', {
            produtosAtivos,
            itensEstoque,
            abaixoMinimo,
            valorTotal,
            baixoEstoqueLista: resListaBaixoEstoque.rows,
            categoriasGrafico: resCategorias.rows
        });

    } catch (err) {
        console.error('Erro ao carregar Dashboard:', err);
        res.status(500).send('Erro ao carregar os dados do Dashboard.');
    }
});

// 4. Rota da Lista de Usuários (GET /usuarios)
router.get('/usuarios', verificarAdmin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM Usuarios ORDER BY id ASC');
        res.render('usuarios', { usuarios: result.rows });
    } catch (err) {
        console.error('Erro ao listar usuários:', err);
        res.status(500).send('Erro ao carregar usuários.');
    }
});

// 5. Rota de Logout (GET /admin/logout)
router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/admin/login');
});


// Listar Usuários (GET /usuarios)
router.get('/', verificarAdmin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM Usuarios ORDER BY id ASC');
        res.render('usuarios', { usuarios: result.rows });
    } catch (err) {
        console.error('Erro ao listar usuários:', err);
        res.status(500).send('Erro ao carregar usuários.');
    }
});

// Criar Novo Usuário (POST /usuarios/criar)
router.post('/criar', verificarAdmin, async (req, res) => {
    const { nome, email, senha, status } = req.body;
    try {
        await pool.query(
            'INSERT INTO Usuarios (Nome, Email, Senha, status) VALUES ($1, $2, $3, $4)',
            [nome, email, senha, status || 'Ativo']
        );
        res.redirect('/usuarios');
    } catch (err) {
        console.error('Erro ao criar usuário:', err);
        res.status(500).send('Erro ao cadastrar usuário.');
    }
});

// Editar Usuário Existente (POST /usuarios/editar/:id)
router.post('/editar/:id', verificarAdmin, async (req, res) => {
    const { nome, email, senha, status } = req.body;
    try {
        await pool.query(
            'UPDATE Usuarios SET Nome = $1, Email = $2, Senha = $3, status = $4 WHERE id = $5',
            [nome, email, senha, status, req.params.id]
        );
        res.redirect('/usuarios');
    } catch (err) {
        console.error('Erro ao editar usuário:', err);
        res.status(500).send('Erro ao atualizar usuário.');
    }
});

// Excluir Usuário
router.post('/excluir/:id', verificarAdmin, async (req, res) => {
    const idExcluir = parseInt(req.params.id);

    try {
        // Evita que o administrador logado exclua a própria conta em uso
        if (req.session.usuario && req.session.usuario.id === idExcluir) {
            return res.redirect('/usuarios');
        }

        await pool.query('DELETE FROM Usuarios WHERE id = $1', [idExcluir]);
        res.redirect('/usuarios');
    } catch (err) {
        console.error('Erro ao excluir usuário:', err);
        res.status(500).send('Erro ao excluir usuário. Verifique se ele possui movimentações vinculadas.');
    }
});

module.exports = router;