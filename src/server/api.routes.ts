import { Router } from 'express';
import db from './db';

const apiRouter = Router();

// --- AUTH ---
apiRouter.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  try {
    const user = db.prepare('SELECT id, username, role, name FROM users WHERE username = ? AND password = ?')
      .get(username, password);

    if (user) {
      return res.json(user);
    } else {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
  } catch (error) {
    return res.status(500).json({ error: 'Login failed' });
  }
});

// --- PRODUCTS ---
apiRouter.get('/products', (req, res) => {
  try {
    const products = db.prepare('SELECT * FROM products ORDER BY name').all();
    return res.json(products);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch products' });
  }
});

apiRouter.post('/products', (req, res) => {
  const { name, barcode, price, stock, category, is_weighted } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: 'Name and Price are required' });
  }
  try {
    const result = db.prepare('INSERT INTO products (name, barcode, price, stock, category, is_weighted) VALUES (?, ?, ?, ?, ?, ?)')
      .run(name, barcode, price, stock || 0, category || 'General', is_weighted ? 1 : 0);
    return res.json({ id: result.lastInsertRowid, name, barcode, price, stock, category, is_weighted });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Barcode already exists' });
    }
    return res.status(500).json({ error: 'Failed to create product' });
  }
});

apiRouter.put('/products/:id', (req, res) => {
  const { id } = req.params;
  const { name, barcode, price, stock, category, is_weighted } = req.body;
  try {
    db.prepare(`
      UPDATE products 
      SET name = ?, barcode = ?, price = ?, stock = ?, category = ?, is_weighted = ?
      WHERE id = ?
    `).run(name, barcode, price, stock, category, is_weighted ? 1 : 0, id);
    return res.json({ id, name, barcode, price, stock, category, is_weighted });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Barcode already exists' });
    }
    return res.status(500).json({ error: 'Failed to update product' });
  }
});

apiRouter.get('/products/search', (req, res) => {
  const q = req.query['q'] as string;
  if (!q) return res.json([]);
  try {
    const products = db.prepare(`
      SELECT * FROM products 
      WHERE name LIKE ? OR barcode = ?
      LIMIT 20
    `).all(`%${q}%`, q);
    return res.json(products);
  } catch (error) {
    return res.status(500).json({ error: 'Search failed' });
  }
});

// --- CUSTOMERS ---
apiRouter.get('/customers', (req, res) => {
  try {
    const customers = db.prepare('SELECT * FROM customers ORDER BY name').all();
    return res.json(customers);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

apiRouter.post('/customers', (req, res) => {
  const { name, phone, creditLimit } = req.body;
  try {
    const result = db.prepare('INSERT INTO customers (name, phone, credit_limit) VALUES (?, ?, ?)')
      .run(name, phone, creditLimit || 0);
    return res.json({ id: result.lastInsertRowid, name, phone, creditLimit });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create customer' });
  }
});

apiRouter.put('/customers/:id', (req, res) => {
  const { id } = req.params;
  const { name, phone, creditLimit } = req.body;
  try {
    db.prepare(`
      UPDATE customers 
      SET name = ?, phone = ?, credit_limit = ?
      WHERE id = ?
    `).run(name, phone, creditLimit, id);
    return res.json({ id, name, phone, creditLimit });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update customer' });
  }
});

apiRouter.get('/customers/:id', (req, res) => {
  try {
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    if (!customer) return res.status(404).json({ error: 'Customer not found' });
    return res.json(customer);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch customer' });
  }
});

apiRouter.get('/customers/:id/history', (req, res) => {
  try {
    const sales = db.prepare(`
      SELECT * FROM sales WHERE customer_id = ? ORDER BY date DESC
    `).all(req.params.id);

    const payments = db.prepare(`
      SELECT * FROM payments WHERE customer_id = ? ORDER BY date DESC
    `).all(req.params.id);

    return res.json({ sales, payments });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// --- SALES ---
apiRouter.post('/sales', (req, res) => {
  const { items, paymentMethod, customerId, type } = req.body; // type: 'cash' | 'credit'

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'No items in sale' });
  }

  const isCredit = type === 'credit';
  const status = isCredit ? 'pending' : 'paid';

  const transaction = db.transaction((items) => {
    let total = 0;
    for (const item of items) {
      total += item.price * item.quantity;
    }

    const remainingBalance = isCredit ? total : 0;

    // Insert Sale
    const insertSale = db.prepare(`
      INSERT INTO sales (customer_id, total, type, status, remaining_balance, payment_method) 
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const info = insertSale.run(customerId || null, total, type, status, remainingBalance, paymentMethod || 'cash');
    const saleId = info.lastInsertRowid;

    // Update Customer Debt if Credit
    if (isCredit && customerId) {
      db.prepare('UPDATE customers SET current_debt = current_debt + ? WHERE id = ?').run(total, customerId);
    }

    // Insert Items & Update Stock
    const insertItem = db.prepare('INSERT INTO sale_items (sale_id, product_id, quantity, price) VALUES (?, ?, ?, ?)');
    const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

    for (const item of items) {
      insertItem.run(saleId, item.id, item.quantity, item.price);
      updateStock.run(item.quantity, item.id);
    }

    return { id: saleId, total, itemsCount: items.length };
  });

  try {
    const result = transaction(items);
    return res.json(result);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Transaction failed' });
  }
});

// --- PAYMENTS (Abonos) ---
apiRouter.post('/payments', (req, res) => {
  const { customerId, amount, method, saleId } = req.body; // saleId optional, if null pays general debt or oldest

  try {
    const transaction = db.transaction(() => {
      // Record Payment
      const result = db.prepare('INSERT INTO payments (customer_id, sale_id, amount, method) VALUES (?, ?, ?, ?)')
        .run(customerId, saleId || null, amount, method || 'cash');

      // Reduce Customer Debt
      db.prepare('UPDATE customers SET current_debt = current_debt - ? WHERE id = ?').run(amount, customerId);

      // If specific sale, update its balance
      if (saleId) {
        db.prepare('UPDATE sales SET remaining_balance = remaining_balance - ? WHERE id = ?').run(amount, saleId);
        // Check if fully paid
        const sale = db.prepare('SELECT remaining_balance FROM sales WHERE id = ?').get(saleId) as any;
        if (sale && sale.remaining_balance <= 0) {
          db.prepare("UPDATE sales SET status = 'paid' WHERE id = ?").run(saleId);
        }
      } else {
        // Logic to distribute payment across pending sales could go here (FIFO)
        // For now, simpler implementation: just reduce global debt.
      }

      return { id: result.lastInsertRowid, amount };
    });

    return res.json(transaction());
  } catch (error) {
    return res.status(500).json({ error: 'Payment failed' });
  }
});

// --- REPORTS ---
apiRouter.get('/reports/daily', (req, res) => {
  try {
    // Get date in YYYY-MM-DD format (UTC)
    const today = new Date().toISOString().split('T')[0];

    // Use coalesce or handle null in code. 
    // SQLite sum() returns NULL if no rows found.
    const sales = db.prepare("SELECT COALESCE(sum(total), 0) as total, count(*) as count FROM sales WHERE date(date) = ? AND status = 'paid'").get(today);
    const creditSales = db.prepare("SELECT COALESCE(sum(total), 0) as total, count(*) as count FROM sales WHERE date(date) = ? AND type = 'credit'").get(today);
    const payments = db.prepare("SELECT COALESCE(sum(amount), 0) as total FROM payments WHERE date(date) = ?").get(today);

    return res.json({
      date: today,
      cashSales: sales || { total: 0, count: 0 },
      creditSales: creditSales || { total: 0, count: 0 },
      payments: payments || { total: 0 }
    });
  } catch (error) {
    console.error('Report Error:', error);
    return res.status(500).json({ error: 'Report failed' });
  }
});

apiRouter.get('/reports/weekly', (req, res) => {
  try {
    const start = new Date();
    start.setDate(start.getDate() - 7);
    const startDate = start.toISOString().split('T')[0];

    const sales = db.prepare("SELECT COALESCE(sum(total), 0) as total, count(*) as count FROM sales WHERE date(date) >= ? AND status = 'paid'").get(startDate);
    const creditSales = db.prepare("SELECT COALESCE(sum(total), 0) as total, count(*) as count FROM sales WHERE date(date) >= ? AND type = 'credit'").get(startDate);
    const payments = db.prepare("SELECT COALESCE(sum(amount), 0) as total FROM payments WHERE date(date) >= ?").get(startDate);

    return res.json({
      period: 'Last 7 Days',
      startDate,
      cashSales: sales || { total: 0, count: 0 },
      creditSales: creditSales || { total: 0, count: 0 },
      payments: payments || { total: 0 }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Report failed' });
  }
});

apiRouter.get('/reports/monthly', (req, res) => {
  try {
    const date = new Date();
    const startDate = new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];

    const sales = db.prepare("SELECT COALESCE(sum(total), 0) as total, count(*) as count FROM sales WHERE date(date) >= ? AND status = 'paid'").get(startDate);
    const creditSales = db.prepare("SELECT COALESCE(sum(total), 0) as total, count(*) as count FROM sales WHERE date(date) >= ? AND type = 'credit'").get(startDate);
    const payments = db.prepare("SELECT COALESCE(sum(amount), 0) as total FROM payments WHERE date(date) >= ?").get(startDate);

    return res.json({
      period: 'Current Month',
      startDate,
      cashSales: sales || { total: 0, count: 0 },
      creditSales: creditSales || { total: 0, count: 0 },
      payments: payments || { total: 0 }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Report failed' });
  }
});

// --- USERS ---
apiRouter.get('/users', (req, res) => {
  try {
    const users = db.prepare('SELECT id, username, role, name FROM users ORDER BY name').all();
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
});

apiRouter.post('/users', (req, res) => {
  const { username, password, role, name } = req.body;
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  try {
    const result = db.prepare('INSERT INTO users (username, password, role, name) VALUES (?, ?, ?, ?)')
      .run(username, password, role, name);
    return res.json({ id: result.lastInsertRowid, username, role, name });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Username already exists' });
    }
    return res.status(500).json({ error: 'Failed to create user' });
  }
});

apiRouter.put('/users/:id', (req, res) => {
  const { id } = req.params;
  const { username, password, role, name } = req.body;

  try {
    if (password) {
      db.prepare('UPDATE users SET username = ?, password = ?, role = ?, name = ? WHERE id = ?')
        .run(username, password, role, name, id);
    } else {
      db.prepare('UPDATE users SET username = ?, role = ?, name = ? WHERE id = ?')
        .run(username, role, name, id);
    }
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update user' });
  }
});

apiRouter.delete('/users/:id', (req, res) => {
  const { id } = req.params;
  // Prevent deleting the main admin (id 1 usually) or check logic
  if (id === '1') {
    return res.status(403).json({ error: 'Cannot delete root admin' });
  }
  try {
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete user' });
  }
});

apiRouter.get('/reports/history', (req, res) => {
  try {
    const startDate = req.query['startDate'] as string;

    let sql = `
        SELECT 
          s.id, 
          s.date, 
          s.total as amount, 
          'Venta #' || s.id || ' - ' || (SELECT COUNT(*) FROM sale_items WHERE sale_id = s.id) || ' Artículos - ' || COALESCE(c.name, 'Cliente General') as description, 
          'VENTA' as kind,
          CASE WHEN s.type = 'credit' THEN 'warn' ELSE 'success' END as severity
        FROM sales s
        LEFT JOIN customers c ON s.customer_id = c.id
        WHERE 1=1 ${startDate ? "AND date(s.date) >= @startDate" : ""}
        UNION ALL
        SELECT 
          p.id, 
          p.date, 
          p.amount, 
          'Abono - ' || COALESCE(c.name, 'Cliente General') as description, 
          'ABONO' as kind,
          'info' as severity
        FROM payments p
        LEFT JOIN customers c ON p.customer_id = c.id
        WHERE 1=1 ${startDate ? "AND date(p.date) >= @startDate" : ""}
        ORDER BY date DESC
        LIMIT 100
    `;

    const movements = db.prepare(sql).all(startDate ? { startDate } : {});
    return res.json(movements);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'History failed' });
  }
});

export default apiRouter;