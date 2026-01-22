import Database from 'better-sqlite3';
import { join } from 'node:path';
import fs from 'node:fs';

// Initialize DB
const isVercel = process.env['VERCEL'] === '1';
const dbPath = isVercel ? join('/tmp', 'pos.db') : join(process.cwd(), 'pos.db');

if (isVercel && !fs.existsSync(dbPath)) {
  console.log('Running on Vercel, ensuring /tmp/pos.db exists...');
  // Optional: You could copy a template db from the project root if it exists
  // For now, let better-sqlite3 create it and we'll rely on initDB() seeding.
}

const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

export function initDB() {
  console.log('Initializing Database at:', dbPath);

  // Products Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      barcode TEXT UNIQUE,
      price REAL NOT NULL,
      stock INTEGER DEFAULT 0,
      category TEXT,
      is_weighted BOOLEAN DEFAULT 0
    );
  `);

  // Customers Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      credit_limit REAL DEFAULT 0,
      current_debt REAL DEFAULT 0
    );
  `);

  // Sales Table - Re-creating or checking columns would be ideal. 
  // For this dev environment, we assume if it exists we might need to patch it or it's fine.
  // We'll add columns if they don't exist via ALTER TABLE inside a try-catch
  db.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      total REAL NOT NULL,
      type TEXT DEFAULT 'cash', -- 'cash', 'credit'
      status TEXT DEFAULT 'paid', -- 'paid', 'pending'
      remaining_balance REAL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );
  `);

  // Try to add columns if table existed but without new fields (Migration shim)
  try { db.exec("ALTER TABLE products ADD COLUMN is_weighted BOOLEAN DEFAULT 0"); } catch { }
  try { db.exec("ALTER TABLE sales ADD COLUMN customer_id INTEGER REFERENCES customers(id)"); } catch { }
  try { db.exec("ALTER TABLE sales ADD COLUMN type TEXT DEFAULT 'cash'"); } catch { }
  try { db.exec("ALTER TABLE sales ADD COLUMN status TEXT DEFAULT 'paid'"); } catch { }
  try { db.exec("ALTER TABLE sales ADD COLUMN remaining_balance REAL DEFAULT 0"); } catch { }

  db.exec(`
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY(sale_id) REFERENCES sales(id),
      FOREIGN KEY(product_id) REFERENCES products(id)
    );
  `);

  // Payments / Abonos Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER,
      customer_id INTEGER,
      amount REAL NOT NULL,
      date TEXT DEFAULT CURRENT_TIMESTAMP,
      method TEXT DEFAULT 'cash',
      FOREIGN KEY(sale_id) REFERENCES sales(id),
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );
  `);

  // Users Table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'cashier', -- 'admin', 'cashier'
      name TEXT
    );
  `);

  // Seed data if empty
  const count = db.prepare('SELECT count(*) as count FROM products').get() as { count: number };
  if (count.count === 0) {
    const insert = db.prepare('INSERT INTO products (name, barcode, price, stock, category) VALUES (?, ?, ?, ?, ?)');
    insert.run('Coca Cola 600ml', '7501055300075', 18.00, 100, 'Bebidas');
    insert.run('Sabritas Sal 45g', '7501011115689', 15.00, 50, 'Botanas');
    insert.run('Galletas Marias', '7501000673209', 12.50, 80, 'Abarrotes');
    console.log('Seed products inserted');
  }

  const userCount = db.prepare('SELECT count(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const insert = db.prepare('INSERT INTO users (username, password, role, name) VALUES (?, ?, ?, ?)');
    insert.run('admin', '1234', 'admin', 'Administrador');
    insert.run('cajero', '1234', 'cashier', 'Cajero Principal');
    console.log('Seed users inserted');
  }

  const customerCount = db.prepare('SELECT count(*) as count FROM customers').get() as { count: number };
  if (customerCount.count === 0) {
    const insert = db.prepare('INSERT INTO customers (name, phone, credit_limit) VALUES (?, ?, ?)');
    insert.run('Cliente General', '0000000000', 0);
    insert.run('Juan Pérez', '5551234567', 5000);
    console.log('Seed customers inserted');
  }
}

export default db;
