const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const cors = require('cors');
require('dotenv').config();

const app = express();

// ── Middleware Global ──────────────────────────────────────
app.use(cors());
app.use(express.json());

const { logger } = require('./Middleware/Validation');
app.use(logger);

// ── REST API Routes ────────────────────────────────────────
const mainRoutes = require('./Controller/Routes');
app.use('/api', mainRoutes);

// ── GraphQL ────────────────────────────────────────────────
const schema = require('./GraphQL/schemas/index');
const rootResolver = require('./GraphQL/resolvers/index');

app.use('/graphql', graphqlHTTP({
    schema: schema,
    rootValue: rootResolver,
    graphiql: true,   // aktifkan Playground di browser
}));

// ── Health Check ───────────────────────────────────────────
app.get('/', (req, res) => {
    res.json({
        status: 'OK',
        message: 'M-Banking API (REST + GraphQL) berjalan',
        endpoints: {
            rest: '/api',
            graphql: '/graphql'
        }
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`REST API M-Banking jalan di port ${PORT}`);
    console.log(`GraphQL Playground tersedia di http://localhost:${PORT}/graphql`);
});
