const express = require('express');
const path = require('path');
const session = require('express-session');
const app = express();

// Configura a View Engine (EJS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Ficheiros estáticos (CSS, Imagens)
app.use(express.static(path.join(__dirname, 'Public')));

// Middlewares para formulários
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));

// Configurar a Sessão (deve ficar ANTES das rotas)
app.use(session({
    secret: 'chave-secreta-biblioteca-siciliano',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 3600000 } // Duração de 1 hora
}));

// Disponibilizar os dados do admin logado em todas as views (.ejs)
app.use((req, res, next) => {
    res.locals.adminLogado = req.session.usuario || null;
    next();
});

// Importar Rotas
const produtosRoutes = require('./Routes/produtosRoutes');
app.use('/produtos', produtosRoutes);

const usuariosRoutes = require('./Routes/usuariosRoutes');
app.use('/usuarios', usuariosRoutes);

// Rota Landing Page
app.get('/', (req, res) => {
    res.render('Landing/index');
});

// Rota Página Sobre
app.get('/sobre', (req, res) => {
    res.render('Landing/sobre');
});

// Registrar rotas
app.use('/admin', usuariosRoutes);
app.use('/usuarios', usuariosRoutes); // <-- Linha adicionada para liberar o link do Dashboard
app.use('/produtos', produtosRoutes);

//Rotas movimentações
const movimentacoesRoutes = require('./Routes/movimentacoesRoutes');
app.use('/movimentacoes', movimentacoesRoutes);

//Rotas categorias
const categoriasRoutes = require('./Routes/categoriasRoutes');
app.use('/categorias', categoriasRoutes);


// Servidor
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});