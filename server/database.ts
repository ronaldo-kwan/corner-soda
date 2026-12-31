import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { buildOrder, changeStatus, checkOrderRequest, checkProduct, checkStatus, newId } from '../shared/rules'
import { SAMPLE_PRODUCTS } from '../shared/sample-products'
import { ShopError, type CardBrand, type Fizz, type Fruit, type Order, type OrderStatus, type Product, type ShopDatabase } from '../shared/types'

const TABLES = `
  CREATE TABLE products (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, fruit TEXT NOT NULL, fizz TEXT NOT NULL,
    juice INTEGER NOT NULL, note_1 TEXT NOT NULL, note_2 TEXT NOT NULL, note_3 TEXT NOT NULL,
    ingredients TEXT NOT NULL, calories INTEGER NOT NULL, sugar INTEGER NOT NULL,
    price_cents INTEGER NOT NULL, stock INTEGER NOT NULL CHECK (stock >= 0)
  );
  CREATE TABLE orders (
    id TEXT PRIMARY KEY, placed_at TEXT NOT NULL, status TEXT NOT NULL,
    customer_name TEXT NOT NULL, customer_email TEXT NOT NULL, customer_address TEXT NOT NULL,
    card_brand TEXT NOT NULL, card_last4 TEXT NOT NULL, total_cents INTEGER NOT NULL
  );
  CREATE TABLE order_lines (
    order_id TEXT NOT NULL REFERENCES orders ON DELETE CASCADE, line_number INTEGER NOT NULL,
    product_id TEXT NOT NULL, name TEXT NOT NULL, price_cents INTEGER NOT NULL, quantity INTEGER NOT NULL,
    PRIMARY KEY (order_id, line_number)
  );
  CREATE TABLE order_cans (
    order_id TEXT NOT NULL REFERENCES orders ON DELETE CASCADE,
    product_id TEXT NOT NULL, quantity INTEGER NOT NULL,
    PRIMARY KEY (order_id, product_id)
  );`
type Row = Record<string, string & number>

export function openDatabase(path: string): ShopDatabase & { close(): void } {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys = ON')

  const all = (sql: string, ...values: SQLInputValue[]) => db.prepare(sql).all(...values) as Row[]
  const run = (sql: string, ...values: SQLInputValue[]) => db.prepare(sql).run(...values)
  function change<T>(work: () => T): T {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = work()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  const products = () => all('SELECT * FROM products ORDER BY rowid').map((r): Product => ({
    id: r.id, name: r.name, description: r.description, fruit: r.fruit as Fruit, fizz: r.fizz as Fizz, juice: r.juice,
    notes: [r.note_1, r.note_2, r.note_3], ingredients: r.ingredients, calories: r.calories, sugar: r.sugar, priceCents: r.price_cents, stock: r.stock
  }))
  const toOrder = (r: Row): Order => ({
    id: r.id, placedAt: r.placed_at, status: r.status as OrderStatus, totalCents: r.total_cents,
    customer: { name: r.customer_name, email: r.customer_email, address: r.customer_address },
    payment: { brand: r.card_brand as CardBrand, last4: r.card_last4 },
    lines: all('SELECT * FROM order_lines WHERE order_id = ? ORDER BY line_number', r.id)
      .map((l) => ({ productId: l.product_id, name: l.name, priceCents: l.price_cents, quantity: l.quantity })),
    cans: all('SELECT * FROM order_cans WHERE order_id = ? ORDER BY rowid', r.id).map((c) => ({ productId: c.product_id, quantity: c.quantity }))
  })
  const orders = () => all('SELECT * FROM orders ORDER BY rowid DESC').map(toOrder)
  const columns = (p: Product): SQLInputValue[] =>
    [p.name, p.description, p.fruit, p.fizz, p.juice, ...p.notes, p.ingredients, p.calories, p.sugar, p.priceCents, p.stock]
  const insert = (p: Product) => run('INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', p.id, ...columns(p))
  const saveStock = (list: Product[]) => list.forEach((p) => run('UPDATE products SET stock = ? WHERE id = ?', p.stock, p.id))

  if (all('PRAGMA user_version')[0].user_version === 0) {
    change(() => {
      db.exec(TABLES)
      SAMPLE_PRODUCTS.forEach(insert)
      db.exec('PRAGMA user_version = 1')
    })
  }
  return {
    async listProducts() { return products() },
    async saveProduct(input, id) {
      const product = { id: id ?? newId(), ...checkProduct(input) }
      return change(() => {
        if (id === undefined) insert(product)
        else if (!run(`UPDATE products SET name = ?, description = ?, fruit = ?, fizz = ?, juice = ?, note_1 = ?, note_2 = ?, note_3 = ?,
          ingredients = ?, calories = ?, sugar = ?, price_cents = ?, stock = ? WHERE id = ?`, ...columns(product), id).changes) {
          throw new ShopError('not_found', 'That drink no longer exists.')
        }
        return product
      })
    },
    async deleteProduct(id) {
      if (!run('DELETE FROM products WHERE id = ?', id).changes) throw new ShopError('not_found', 'That drink no longer exists.')
    },
    async placeOrder(input) {
      const request = checkOrderRequest(input)
      return change(() => {
        const { order, products: left } = buildOrder(products(), request, newId(), new Date().toISOString())
        const { name, email, address } = order.customer
        run('INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          order.id, order.placedAt, order.status, name, email, address, request.payment.brand, request.payment.last4, order.totalCents)
        order.lines.forEach((l, i) => run('INSERT INTO order_lines VALUES (?, ?, ?, ?, ?, ?)', order.id, i, l.productId, l.name, l.priceCents, l.quantity))
        order.cans.forEach((c) => run('INSERT INTO order_cans VALUES (?, ?, ?)', order.id, c.productId, c.quantity))
        saveStock(left)
        return order
      })
    },
    async listOrders() { return orders() },
    async getOrders(ids) { return orders().filter((order) => ids.includes(order.id)) },
    async setOrderStatus(id, status) {
      const wanted = checkStatus(status)
      return change(() => {
        const old = orders().find((order) => order.id === id)
        if (!old) throw new ShopError('not_found', 'That order no longer exists.')
        const { order, products: left } = changeStatus(old, wanted, products())
        run('UPDATE orders SET status = ? WHERE id = ?', order.status, id)
        saveStock(left)
        return order
      })
    },
    async reset() {
      change(() => {
        db.exec('DELETE FROM orders')
        db.exec('DELETE FROM products')
        SAMPLE_PRODUCTS.forEach(insert)
      })
    },
    close() { db.close() }
  }
}
