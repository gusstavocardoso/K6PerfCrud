import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'database.db');

let db;

export async function initDb() {
  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  // Ativar modo WAL para permitir leituras concorrentes durante escritas
  await db.exec(`PRAGMA journal_mode = WAL;`);
  
  // Ajustar sincronia para NORMAL, o que reduz acessos síncronos ao disco e melhora a velocidade das escritas
  await db.exec(`PRAGMA synchronous = NORMAL;`);
  
  // Definir timeout para evitar erros imediatos de "SQLITE_BUSY" sob concorrência intensa
  await db.exec(`PRAGMA busy_timeout = 5000;`);

  // Criar tabela de produtos
  await db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      stock INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Indexar campo de ordenação para consultas paginadas mais rápidas
  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at);
  `);

  console.log('SQLite inicializado com sucesso em modo WAL.');
  return db;
}

export function getDb() {
  if (!db) {
    throw new Error('Banco de dados não inicializado. Chame initDb() primeiro.');
  }
  return db;
}
