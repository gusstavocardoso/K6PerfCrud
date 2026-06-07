import Fastify from 'fastify';
import { initDb } from './db.js';
import productRoutes from './routes/products.js';

// Configurar o logger de acordo com o ambiente.
// Em testes de performance, logs de console em excesso podem gargalar a CPU do Node.js.
const isPerfTest = process.env.PERF_TEST === 'true';

const fastify = Fastify({
  logger: isPerfTest 
    ? { level: 'warn' } 
    : { level: 'info' }
});

// Registrar as rotas do CRUD de produtos sob o prefixo /api
fastify.register(productRoutes, { prefix: '/api' });

// Rota de Health Check rápida para verificar o estado da API
fastify.get('/health', async (request, reply) => {
  return { status: 'ok', perfMode: isPerfTest };
});

const PORT = process.env.PORT || 3000;
const HOST = '127.0.0.1'; // Porta local estável

const start = async () => {
  try {
    // Inicializar o Banco de Dados SQLite
    await initDb();
    
    // Iniciar escuta HTTP
    await fastify.listen({ port: PORT, host: HOST });
    console.log(`Servidor rodando em http://${HOST}:${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
