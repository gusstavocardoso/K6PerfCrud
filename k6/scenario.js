import http from 'k6/http';
import { check, sleep } from 'k6';

// Funções utilitárias para geração de dados dinâmicos nos testes
function getRandomString(length) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function getRandomNumber(min, max) {
  return Math.random() * (max - min) + min;
}

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const BASE_URL = 'http://127.0.0.1:3000/api';

// Estado local do VU (Virtual User). Cada thread do k6 possui seu próprio escopo.
const createdProductIds = [];

export function runScenario() {
  const rand = Math.random();
  const headers = { 'Content-Type': 'application/json' };

  if (rand < 0.60) {
    // 1. Listar Produtos (GET /products) - 60% de chance (navegação típica)
    const page = getRandomInt(1, 3);
    const res = http.get(`${BASE_URL}/products?page=${page}&limit=10`);
    check(res, {
      'status é 200': (r) => r.status === 200,
      'dados retornados com sucesso': (r) => r.json().data !== undefined,
    });
    
    // Alimenta o array do VU se estiver vazio para futuras consultas/alterações de detalhe
    if (createdProductIds.length === 0 && res.status === 200) {
      const body = res.json();
      if (body.data && body.data.length > 0) {
        const count = Math.min(body.data.length, 3);
        for (let i = 0; i < count; i++) {
          const item = body.data[Math.floor(Math.random() * body.data.length)];
          if (item && item.id && !createdProductIds.includes(item.id)) {
            createdProductIds.push(item.id);
          }
        }
      }
    }

  } else if (rand < 0.80) {
    // 2. Detalhar Produto (GET /products/:id) - 20% de chance
    if (createdProductIds.length > 0) {
      const idx = Math.floor(Math.random() * createdProductIds.length);
      const id = createdProductIds[idx];
      const res = http.get(`${BASE_URL}/products/${id}`);
      check(res, {
        'status é 200 ou 404': (r) => r.status === 200 || r.status === 404,
      });
      // Se o produto foi deletado por outro fluxo, removemos do escopo deste VU
      if (res.status === 404) {
        createdProductIds.splice(idx, 1);
      }
    } else {
      // Fallback para listagem se não houver ids conhecidos
      http.get(`${BASE_URL}/products?page=1&limit=5`);
    }

  } else if (rand < 0.90) {
    // 3. Criar Produto (POST /products) - 10% de chance (escritas)
    const payload = JSON.stringify({
      name: `Produto k6 ${getRandomString(8)}`,
      description: `Descrição gerada no teste de performance k6 - ${getRandomString(20)}`,
      price: Math.round(getRandomNumber(5, 1000) * 100) / 100,
      stock: getRandomInt(2, 500),
    });

    const res = http.post(`${BASE_URL}/products`, payload, { headers });
    const isOk = check(res, {
      'status é 201': (r) => r.status === 201,
      'ID de produto retornado': (r) => r.json().id !== undefined,
    });

    if (isOk && res.status === 201) {
      createdProductIds.push(res.json().id);
    }

  } else if (rand < 0.98) {
    // 4. Atualizar Produto (PUT /products/:id) - 8% de chance
    if (createdProductIds.length > 0) {
      const idx = Math.floor(Math.random() * createdProductIds.length);
      const id = createdProductIds[idx];
      const payload = JSON.stringify({
        name: `Produto k6 Atualizado ${getRandomString(8)}`,
        price: Math.round(getRandomNumber(5, 1000) * 100) / 100,
        stock: getRandomInt(2, 500),
      });

      const res = http.put(`${BASE_URL}/products/${id}`, payload, { headers });
      check(res, {
        'status é 200 ou 404': (r) => r.status === 200 || r.status === 404,
      });
      if (res.status === 404) {
        createdProductIds.splice(idx, 1);
      }
    } else {
      // Fallback
      http.get(`${BASE_URL}/products?page=1&limit=5`);
    }

  } else {
    // 5. Deletar Produto (DELETE /products/:id) - 2% de chance (limpeza eventual)
    if (createdProductIds.length > 0) {
      const idx = Math.floor(Math.random() * createdProductIds.length);
      const id = createdProductIds[idx];
      const res = http.del(`${BASE_URL}/products/${id}`);
      check(res, {
        'status é 204 ou 404': (r) => r.status === 204 || r.status === 404,
      });
      createdProductIds.splice(idx, 1);
    } else {
      // Fallback
      http.get(`${BASE_URL}/products?page=1&limit=5`);
    }
  }

  // Simular "tempo de reflexão" do usuário real (100ms a 300ms entre ações)
  sleep(getRandomNumber(0.1, 0.3));
}
