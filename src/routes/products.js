import { getDb } from '../db.js';
import crypto from 'crypto';

// Esquemas do Fastify para validação rápida de entrada e saída
const productSchema = {
  type: 'object',
  required: ['name', 'price', 'stock'],
  properties: {
    name: { type: 'string', minLength: 1 },
    description: { type: 'string' },
    price: { type: 'number', minimum: 0 },
    stock: { type: 'integer', minimum: 0 }
  }
};

const productUpdateSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1 },
    description: { type: 'string' },
    price: { type: 'number', minimum: 0 },
    stock: { type: 'integer', minimum: 0 }
  }
};

export default async function productRoutes(fastify, options) {
  
  // POST /api/products
  fastify.post('/products', {
    schema: {
      body: productSchema
    }
  }, async (request, reply) => {
    const { name, description, price, stock } = request.body;
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    
    const db = getDb();
    await db.run(
      `INSERT INTO products (id, name, description, price, stock, created_at) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, name, description || null, price, stock, createdAt]
    );
    
    reply.code(201);
    return { id, name, description, price, stock, created_at: createdAt };
  });

  // GET /api/products (Listagem paginada)
  fastify.get('/products', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', default: 1, minimum: 1 },
          limit: { type: 'integer', default: 10, minimum: 1, maximum: 100 }
        }
      }
    }
  }, async (request, reply) => {
    const { page, limit } = request.query;
    const offset = (page - 1) * limit;
    
    const db = getDb();
    
    // Executa as duas consultas concorrentemente para máxima eficiência
    const [countResult, items] = await Promise.all([
      db.get('SELECT COUNT(*) as total FROM products'),
      db.all(
        'SELECT * FROM products ORDER BY created_at DESC LIMIT ? OFFSET ?',
        [limit, offset]
      )
    ]);
    
    const total = countResult ? countResult.total : 0;
    
    return {
      metadata: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      },
      data: items
    };
  });

  // GET /api/products/:id
  fastify.get('/products/:id', async (request, reply) => {
    const { id } = request.params;
    const db = getDb();
    
    const product = await db.get('SELECT * FROM products WHERE id = ?', [id]);
    if (!product) {
      reply.code(404);
      return { error: 'Produto não encontrado' };
    }
    
    return product;
  });

  // PUT /api/products/:id
  fastify.put('/products/:id', {
    schema: {
      body: productUpdateSchema
    }
  }, async (request, reply) => {
    const { id } = request.params;
    const updates = request.body;
    
    if (!updates || Object.keys(updates).length === 0) {
      reply.code(400);
      return { error: 'Nenhum campo para atualizar informado' };
    }
    
    const db = getDb();
    
    // Primeiro verifica a existência do produto
    const product = await db.get('SELECT * FROM products WHERE id = ?', [id]);
    if (!product) {
      reply.code(404);
      return { error: 'Produto não encontrado' };
    }
    
    // Constrói query dinâmica filtrando apenas chaves permitidas para evitar SQL injection
    const allowedKeys = ['name', 'description', 'price', 'stock'];
    const fields = [];
    const values = [];
    
    for (const key of allowedKeys) {
      if (updates[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(updates[key]);
      }
    }
    
    if (fields.length === 0) {
      reply.code(400);
      return { error: 'Nenhum campo válido para atualizar informado' };
    }
    
    values.push(id);
    await db.run(
      `UPDATE products SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
    
    // Retorna o produto atualizado
    const updatedProduct = await db.get('SELECT * FROM products WHERE id = ?', [id]);
    return updatedProduct;
  });

  // DELETE /api/products/:id
  fastify.delete('/products/:id', async (request, reply) => {
    const { id } = request.params;
    const db = getDb();
    
    const result = await db.run('DELETE FROM products WHERE id = ?', [id]);
    
    if (result.changes === 0) {
      reply.code(404);
      return { error: 'Produto não encontrado' };
    }
    
    reply.code(204);
    return;
  });
}
