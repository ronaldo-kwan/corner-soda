# Online Shop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a demo shop that saves to local storage when deployed as static files, and to a SQLite database when run with its own server.

**Architecture:** The React pages talk to one `ShopStore` interface with two versions: local storage and server. The rules for products and orders are plain functions in `shared/`, used by the local store and by the server's database code. The mode comes from `config.js`, which the server replaces with its own version.

**Tech Stack:** React 19, React Router 8, Vite 8, TypeScript 7, Express 5, Node's built-in SQLite, three.js 0.188 for 3D, Lenis 1.3 for gliding scroll, tsx 4, Vitest 5, Testing Library, happy-dom, supertest, Inter Tight font from `@fontsource-variable/inter-tight`.

**Spec:** `docs/superpowers/specs/2026-12-31-online-shop-design.md`. The look is in `docs/superpowers/specs/2026-12-31-shop-mockup.html`, and its readable source is in `docs/superpowers/specs/mockup/`.

## Global Constraints

- The project root is the folder that contains `docs/`. All paths below start there.
- Node.js 22.22 or newer. Set `"engines": { "node": ">=22.22.0" }`.
- **Never run `git commit` or `git push`.** The user's rule is that commits happen only when they ask. Each task ends with a checkpoint instead.
- No em dashes and no semicolons in code, comments, docs or page text, except where the language needs semicolons (CSS, for example).
- Prices are whole cents. Order status is `new`, `sent` or `cancelled`.
- The shop sells only soft drinks, in 330 ml cans, plus one mixed pack made of those cans. There is no search.
- Shop name "Corner Soda" and currency "AUD" are set only in `shared/shop.ts`.
- Page colours: background `#FAF1EA`, text and black buttons `#151316`, softer text `#4A4448`, cream `#F6EEDF`, error text `#B3261E`.
- Flavour looks, as colour, shade and text colour: Lemon `#FFC917`, `#FF9E0B`, `#151316`. Cherry `#E0163D`, `#9C0A28`, `#F8F1E2`. Lime `#8FD014`, `#4FA80C`, `#151316`. Blueberry `#2A3FD6`, `#18248C`, `#F8F1E2`.
- No MODE, CalmTech or Google DeepMind name, logo, text or artwork.
- Everything works without WebGL, before the 3D code has loaded, and with reduced motion on.
- User text is shown only through React. `dangerouslySetInnerHTML` and `innerHTML` are not used.
- Every control works by keyboard and has a visible focus ring. Pages work at 375px wide.

## Review Focus

1. Double-clicking "Place order" creates one order, not two. (Task 7)
2. A product in the cart is deleted or runs low before checkout: the cart says so and the customer can fix it. (Task 7)
3. Prices typed as `12,50`, `-1`, `1.999` or left empty are refused with a clear message, never saved as a wrong price. (Tasks 1 and 8)
4. The site is deployed on plain `http`, where `crypto.randomUUID` doesn't exist: orders still work. (Task 1)
5. Another website open in the same browser tries to change the local shop server, which has no login: the request is refused. (Task 3)

6. Single cans and mixed packs in one order together need more of a drink than is left: the order is refused and nothing changes. (Tasks 1 and 7)

## File Structure

| File | Responsibility |
|---|---|
| `shared/shop.ts` | Shop name, currency, the mixed pack's name and price, price formatting and parsing |
| `shared/types.ts` | Data types, `ShopStore`, `ShopError`, allowed fruits and fizz levels |
| `shared/card.ts` | The pretend card form: brand, checks, and reducing a card to its brand and last four digits |
| `shared/rules.ts` | Input checks, building orders, changing status, new IDs |
| `shared/sample-products.ts` | The four sample drinks |
| `src/store/local.ts`, `src/store/server.ts`, `src/store/index.ts` | The two stores, and choosing one |
| `server/database.ts`, `server/app.ts`, `server/server.ts` | SQLite, web routes, startup |
| `src/shop-context.tsx`, `src/cart-context.tsx` | Loaded products and errors, and the cart |
| `src/my-orders.ts` | IDs of orders placed from this browser |
| `src/components/` | Header, buy bar, ingredients panel, mixed pack, flavour switch, error panel, story panels, 3D scene, can picture, drink card |
| `src/three/can.ts`, `src/three/splash.ts`, `src/three/stage.ts`, `src/three/stills.ts` | The 3D can and fruit, the fruit pouring into the can, lights and camera, and still pictures |
| `src/motion/` | Reduced motion check, gliding scroll, scroll positions, and the flight to the cart |
| `src/pages/` | Shop, Product, Checkout, Orders, About, Admin, NotFound. The cart is a drawer in `src/components/CartDrawer.tsx` |

---

### Task 1: Project setup and shop rules

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `shared/shop.ts`, `shared/types.ts`, `shared/rules.ts`, `shared/sample-products.ts`
- Test: `tests/shop.test.ts`, `tests/rules.test.ts`

**Interfaces:**
- Produces, in `shared/types.ts`:

```ts
export const FRUITS = ['Lemon', 'Cherry', 'Lime', 'Blueberry'] as const
export const FIZZ = ['Soft', 'Medium', 'Big'] as const
export type Fruit = (typeof FRUITS)[number]
export type Fizz = (typeof FIZZ)[number]
export type NewProduct = {
  name: string, description: string, fruit: Fruit
  fizz: Fizz, juice: number, notes: [string, string, string]
  ingredients: string, calories: number, sugar: number
  priceCents: number, stock: number
}
export type Product = NewProduct & { id: string }
export type Customer = { name: string, email: string, address: string }
export type Payment = { brand: 'Visa' | 'Mastercard', last4: string }
export type OrderRequest = { customer: Customer, payment: Payment, lines: { productId: string, quantity: number }[] }
export type OrderStatus = 'new' | 'sent' | 'cancelled'
export type OrderLine = { productId: string, name: string, priceCents: number, quantity: number }
export type Order = {
  id: string, placedAt: string, customer: Customer, payment: Payment | null
  lines: OrderLine[], totalCents: number, status: OrderStatus
  cans: { productId: string, quantity: number }[]
}
export type ErrorCode = 'invalid' | 'not_found' | 'out_of_stock' | 'conflict'
  | 'storage_unavailable' | 'storage_damaged' | 'unreachable' | 'unexpected'
export class ShopError extends Error {
  code: ErrorCode
  constructor(code: ErrorCode, message: string)
}
export interface ShopStore {
  listProducts(): Promise<Product[]>
  saveProduct(input: NewProduct, id?: string): Promise<Product>
  deleteProduct(id: string): Promise<void>
  placeOrder(request: OrderRequest): Promise<Order>
  listOrders(): Promise<Order[]>
  getOrders(ids: string[]): Promise<Order[]>
  setOrderStatus(id: string, status: OrderStatus): Promise<Order>
  reset(): Promise<void>
}
```

- Products are listed in the order they were added. Orders are listed newest first. `getOrders` skips IDs it can't find.
- Produces, in `shared/shop.ts`: `SHOP_NAME`, `CURRENCY`, `PACK = { id: 'mixed-four', name: 'The Mixed Four', priceCents: 950 }`, `FRUIT_LOOK: Record<Fruit, { colour: string, shade: string, text: string }>`, `formatPrice(cents: number): string`, `parsePrice(text: string): number | null`
- Produces, in `shared/rules.ts`: `newId(): string`, `checkProduct(input: unknown): NewProduct`, `checkOrderRequest(input: unknown): OrderRequest`, `checkStatus(input: unknown): OrderStatus`, `buildOrder(products: Product[], request: OrderRequest, id: string, placedAt: string): { order: Order, products: Product[] }`, `changeStatus(order: Order, status: OrderStatus, products: Product[]): { order: Order, products: Product[] }`
- Also in `shared/rules.ts`: `packDrinks(products: Product[]): Product[] | null` and `roomFor(products: Product[], lines: { productId: string, quantity: number }[], productId: string): number`
- Produces, in `shared/sample-products.ts`: `SAMPLE_PRODUCTS: Product[]`

**How the mixed pack works.** It is not a `Product`. Orders and carts refer to it by `PACK.id`. `packDrinks` returns the first listed drink of each fruit that is in stock, in `FRUITS` order, or `null` if any fruit has none. `Order.cans` holds how many of each drink the whole order took, single cans and packs added together, and `changeStatus` returns stock from it. `roomFor` gives the largest quantity the line for `productId` could have while the other lines stay as they are, and 0 for a missing product or a pack that is sold out. `checkProduct` never creates a product with the ID `mixed-four`, because IDs come from `newId`.

- [ ] **Step 1: Set up the project**

Run `git init -b main` if there is no repository. Then install:

```bash
npm install react@19 react-dom@19 react-router@8 express@5 three@0.188 lenis@1.3 @fontsource-variable/inter-tight@6
npm install -D vite@8 @vitejs/plugin-react@6 typescript@7 tsx@4 vitest@5 happy-dom@21 @testing-library/react@16 @testing-library/dom@10 @testing-library/user-event@14 supertest@7 @types/react@19 @types/react-dom@19 @types/node@22 @types/express@5 @types/supertest@7 @types/three@0.188
```

`package.json`: name `online-shop`, `"private": true`, `"type": "module"`, and these scripts: `dev` = `vite`, `build` = `tsc && vite build`, `start` = `vite build && tsx server/server.ts`, `test` = `vitest run`, `typecheck` = `tsc`.

`tsconfig.json`: `strict`, `noEmit`, `target` ES2023, `lib` ES2023 and DOM, `module` ESNext, `moduleResolution` bundler, `jsx` react-jsx, `types` node and vite/client. Include `src`, `shared`, `server`, `tests`, `vite.config.ts`.

`vite.config.ts`: the React plugin and `base: './'`, so the built site also works in a subfolder such as GitHub Pages uses.

`.gitignore`: `node_modules/`, `dist/`, `data/`.

- [ ] **Step 2: Write the failing tests**

`tests/shop.test.ts`:

```ts
test.each([['12', 1200], ['12.5', 1250], ['12.50', 1250], [' 0.99 ', 99], ['0', 0]])('parses %s', (text, cents) => {
  expect(parsePrice(text)).toBe(cents)
})
test.each(['', '-1', '12,50', '1.999', 'abc', '1e3'])('refuses %s', (text) => {
  expect(parsePrice(text)).toBeNull()
})
test('formats cents', () => expect(formatPrice(123450)).toBe('$1,234.50'))
```

`tests/rules.test.ts`, using a `lemon` drink (Loud Lemon, stock 3, 250 cents) and a `cherry` drink (Very Cherry, stock 1, 275 cents):

```ts
test('building an order copies prices, totals them and lowers stock', () => {
  const { order, products } = buildOrder([lemon, cherry], request([['lemon', 2], ['cherry', 1]]), 'o1', now)
  expect(order.totalCents).toBe(775)
  expect(order.status).toBe('new')
  expect(order.lines[0]).toEqual({ productId: 'lemon', name: 'Loud Lemon', priceCents: 250, quantity: 2 })
  expect(products.map((p) => p.stock)).toEqual([1, 0])
  expect(lemon.stock).toBe(3)
})
test('an order for too many is refused', () => {
  expect(() => buildOrder([lemon], request([['lemon', 4]]), 'o1', now))
    .toThrow(expect.objectContaining({ code: 'out_of_stock', message: 'Only 3 of Loud Lemon left.' }))
})
test('an order for a missing product is refused', () => {
  expect(() => buildOrder([], request([['lemon', 1]]), 'o1', now)).toThrow(expect.objectContaining({ code: 'not_found' }))
})
test('the same product on two lines counts once', () => {
  expect(checkOrderRequest(request([['lemon', 1], ['lemon', 2]])).lines).toEqual([{ productId: 'lemon', quantity: 3 }])
})
test('a mixed pack takes one of each drink, and cancelling returns them', () => {
  const placed = buildOrder(SAMPLE_PRODUCTS, request([['mixed-four', 1], ['loud-lemon', 1]]), 'o1', now)
  expect(placed.order.totalCents).toBe(1200)
  expect(placed.order.lines[0]).toEqual({ productId: 'mixed-four', name: 'The Mixed Four', priceCents: 950, quantity: 1 })
  expect(placed.products.map((p) => p.stock)).toEqual([46, 35, 2, 23])
  expect(changeStatus(placed.order, 'cancelled', placed.products).products).toEqual(SAMPLE_PRODUCTS)
})
test('packs and single cans share the same stock', () => {
  expect(() => buildOrder(SAMPLE_PRODUCTS, request([['mixed-four', 1], ['super-lime', 3]]), 'o1', now))
    .toThrow(expect.objectContaining({ code: 'out_of_stock', message: 'Only 3 of Super Lime left.' }))
  expect(roomFor(SAMPLE_PRODUCTS, [{ productId: 'super-lime', quantity: 3 }], 'mixed-four')).toBe(0)
  expect(roomFor(SAMPLE_PRODUCTS, [{ productId: 'mixed-four', quantity: 1 }], 'super-lime')).toBe(2)
  expect(roomFor(SAMPLE_PRODUCTS, [], 'mixed-four')).toBe(3)
  expect(roomFor(SAMPLE_PRODUCTS, [], 'missing')).toBe(0)
})
test('a pack is sold out when a flavour is', () => {
  const short = SAMPLE_PRODUCTS.map((p) => p.fruit === 'Lime' ? { ...p, stock: 0 } : p)
  expect(packDrinks(short)).toBeNull()
  expect(roomFor(short, [], 'mixed-four')).toBe(0)
  expect(() => buildOrder(short, request([['mixed-four', 1]]), 'o1', now))
    .toThrow(expect.objectContaining({ code: 'out_of_stock', message: 'The Mixed Four is sold out.' }))
})
test('cancelling returns stock, and skips products that were deleted', () => {
  const placed = buildOrder([lemon, cherry], request([['lemon', 2], ['cherry', 1]]), 'o1', now)
  const left = placed.products.filter((p) => p.id === 'lemon')
  const result = changeStatus(placed.order, 'cancelled', left)
  expect(result.order.status).toBe('cancelled')
  expect(result.products.map((p) => p.stock)).toEqual([3])
})
test('a cancelled order cannot be reopened', () => {
  expect(() => changeStatus({ ...anOrder, status: 'cancelled' }, 'new', [])).toThrow(expect.objectContaining({ code: 'conflict' }))
})
test('setting the same status twice changes nothing', () => {
  expect(changeStatus({ ...anOrder, status: 'cancelled' }, 'cancelled', [lemon]).products).toEqual([lemon])
})
test('IDs work without crypto.randomUUID', () => {
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
  expect(newId()).toMatch(/^[0-9a-f]{32}$/)
  vi.unstubAllGlobals()
})
test('there is one valid sample drink for each fruit', () => {
  expect(SAMPLE_PRODUCTS.map((p) => p.fruit)).toEqual([...FRUITS])
  SAMPLE_PRODUCTS.forEach(({ id, ...rest }) => expect(checkProduct(rest)).toEqual(rest))
})
```

Also use `test.each` to check that each of these throws `code: 'invalid'`:
- Products: `null`, a blank name, an 81-letter name, price `-1`, price `1.5`, price `'12'`, stock `-1`, fruit `'Potato'`, fizz `'Flat'`, juice `-1`, juice `101`, juice `1.5`, two notes, a blank note, blank ingredients, calories `-1`, calories `1.5`, sugar `100`
- Orders: no lines, quantity `0`, quantity `1.5`, a blank customer name, email `'nope'`, a blank address

- [ ] **Step 3: Run the tests and see them fail**

Run: `npm test`
Expected: FAIL, because the shared files don't exist.

- [ ] **Step 4: Write the shared files**

Text is trimmed before it is checked. Limits: drink name 1 to 80 characters, juice 0 to 100 as a whole number, exactly three notes of 1 to 20 each, ingredients 1 to 300, calories 0 to 999 and sugar 0 to 99 grams as whole numbers, description up to 500, price 0 to 1,000,000 cents, stock 0 to 9999, quantity 1 to 9999, customer name 1 to 100, email up to 200 and matching `/^\S+@\S+\.\S+$/`, address 1 to 500. Each error message names the field and says what is allowed, for example "Enter a name of 1 to 80 characters."

Any status can change to any other, except out of `cancelled`. Only a change into `cancelled` returns stock.

Sample products, in this order. IDs are the name in lowercase with hyphens:

| Name | Fruit | Fizz | Juice | Notes | Cents | Stock | Description |
|---|---|---|---|---|---|---|---|
| Loud Lemon | Lemon | Big | 12 | Zesty, Cloudy, Sour | 250 | 48 | Cloudy, sharp and properly sour. |
| Very Cherry | Cherry | Soft | 15 | Juicy, Dark, Sweet | 275 | 36 | Dark cherries, soft bubbles and a sweet finish. |
| Super Lime | Lime | Big | 10 | Tangy, Crisp, Cold | 250 | 3 | Crisp, tangy and best with too much ice. |
| Deep Blue | Blueberry | Medium | 18 | Ripe, Smooth, Bold | 300 | 24 | Ripe blueberries with a smooth, bold fizz. |

Ingredients all follow the pattern "Carbonated water, lemon juice (12%), cane sugar, citric acid, natural lemon flavouring", with the drink's own fruit and juice. Calories and sugar: Loud Lemon 92 and 22, Very Cherry 100 and 24, Super Lime 88 and 21, Deep Blue 96 and 23.

- [ ] **Step 5: Checkpoint**

Run: `npm test && npm run typecheck`
Expected: all pass. Don't commit.

---

### Task 2: Local storage store

**Files:**
- Create: `src/store/local.ts`, `tests/store-contract.ts`
- Test: `tests/local-store.test.ts`

**Interfaces:**
- Consumes: `ShopStore`, `ShopError`, the rules and `SAMPLE_PRODUCTS` from Task 1
- Produces: `createLocalStore(storage: Storage | null): ShopStore`, `DATA_KEY = 'corner-soda:data'`, and `storeContract(name: string, makeStore: () => Promise<ShopStore>): void`, which Task 3 runs again

- [ ] **Step 1: Write the shared contract tests**

`storeContract` wraps a `describe` with these tests. Each starts from a new store:

| Test name | What it checks |
|---|---|
| starts with the sample products | `listProducts()` equals `SAMPLE_PRODUCTS` |
| adds a product at the end | the new product has an ID and is last in the list |
| edits a product in place | same ID, same position, new values |
| editing or deleting a missing product fails | rejects with `not_found` |
| deletes a product | it is gone from the list |
| placing an order lowers stock | Loud Lemon goes from 48 to 46 after ordering 2 |
| a refused order changes nothing | ordering 1 Loud Lemon and 4 Super Lime rejects with `out_of_stock`, Loud Lemon stays at 48, and `listOrders()` is empty |
| old orders keep their prices | edit the product after ordering, and the order still has the old name and price |
| lists newest orders first | the second order placed is first |
| finds orders by ID | `getOrders([known, 'missing'])` returns one order |
| cancelling returns stock once | cancel twice, and Loud Lemon is back at 48 |
| a mixed pack is stored and cancelled correctly | order one pack, read it back with `getOrders`, see `cans` with 1 of each drink, cancel it, and all stock is back |
| a cancelled order stays cancelled | setting `new` rejects with `conflict` |
| bad input is refused | `saveProduct` with price -1 rejects with `invalid` |
| reset brings back the samples | products equal the samples and there are no orders |
| deleting every product is remembered | the list stays empty and the samples don't return |

- [ ] **Step 2: Write the local storage tests**

`tests/local-store.test.ts` runs the contract with a small in-memory `Storage`, plus:

```ts
test('two tabs see each other’s changes', async () => {
  const a = createLocalStore(storage), b = createLocalStore(storage)
  await a.deleteProduct('loud-lemon')
  expect((await b.listProducts()).some((p) => p.id === 'loud-lemon')).toBe(false)
})
test.each(['{oops', '[]', '{"version":1,"products":"no","orders":[]}'])('damaged data %s can be reset', async (text) => {
  storage.setItem(DATA_KEY, text)
  const store = createLocalStore(storage)
  await expect(store.listProducts()).rejects.toMatchObject({ code: 'storage_damaged' })
  await store.reset()
  expect(await store.listProducts()).toHaveLength(4)
})
test('blocked storage still shows products but refuses changes', async () => {
  const store = createLocalStore(null)
  expect(await store.listProducts()).toHaveLength(4)
  await expect(store.placeOrder(anOrderRequest)).rejects.toMatchObject({ code: 'storage_unavailable' })
})
test('full storage refuses the order and keeps the old data', async () => {
  storage.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
  const store = createLocalStore(storage)
  await expect(store.placeOrder(anOrderRequest)).rejects.toMatchObject({ code: 'storage_unavailable' })
})
```

- [ ] **Step 3: Run them and see them fail**

Run: `npm test -- local-store`
Expected: FAIL, because `src/store/local.ts` doesn't exist.

- [ ] **Step 4: Write `createLocalStore`**

Orders are saved with `payment: null`, because the deployed version saves nothing about the card. Everything is saved under one key as `{ version: 1, products, orders }`, so an order and its stock change are written together. Each call reads the saved data again and finishes without waiting in between, so two tabs can't overwrite each other. A missing key means the sample products. Each saved product and order is checked when read, and anything unexpected is `storage_damaged`. The `storage_unavailable` message is "This browser can't save changes. Its storage is full or turned off."

- [ ] **Step 5: Checkpoint**

Run: `npm test && npm run typecheck`
Expected: all pass. Don't commit.

---

### Task 3: Server, database and server store

**Files:**
- Create: `server/database.ts`, `server/app.ts`, `server/server.ts`, `src/store/server.ts`
- Test: `tests/server-store.test.ts`, `tests/server.test.ts`

**Interfaces:**
- Consumes: Task 1 types and rules, `storeContract` from Task 2
- Produces: `openDatabase(path: string): ShopStore & { close(): void }`, `createApp(database: ShopStore, options: { distDir: string, host: string }): express.Express`, `createServerStore(baseUrl: string): ShopStore`

| Route | Calls | Success |
|---|---|---|
| `GET /config.js` | | `window.SHOP_MODE = "server"`, with `Cache-Control: no-store` |
| `GET /api/products` | `listProducts` | 200 |
| `POST /api/products` | `saveProduct(body)` | 201 |
| `PUT /api/products/:id` | `saveProduct(body, id)` | 200 |
| `DELETE /api/products/:id` | `deleteProduct` | 204 |
| `POST /api/orders` | `placeOrder(body)` | 201 |
| `GET /api/orders` | `listOrders`, or `getOrders` when `?ids=a,b` is present, even if empty | 200 |
| `PATCH /api/orders/:id` | `setOrderStatus(id, body.status)` | 200 |
| `POST /api/reset` | `reset` | 204 |

Errors are `{ "error": { "code", "message" } }`. Status codes: `invalid` 400, `not_found` 404, `out_of_stock` and `conflict` 409, anything else 500 with the message "Something went wrong on the server."

- [ ] **Step 1: Write the failing tests**

`tests/server-store.test.ts` runs `storeContract` against a real server on a free port, using `openDatabase(':memory:')` and `createServerStore`. It also checks that a store pointed at a closed port rejects with `unreachable`.

`tests/server.test.ts`, with supertest:

```ts
test('config.js says server', async () => {
  const res = await request(app).get('/config.js')
  expect(res.text).toContain('window.SHOP_MODE = "server"')
})
test('broken JSON gets a clear 400', async () => {
  const res = await request(app).post('/api/orders').set('Content-Type', 'application/json').send('{oops')
  expect(res.status).toBe(400)
  expect(res.body.error.code).toBe('invalid')
})
test('a request another website could send is refused', async () => {
  expect((await request(app).post('/api/reset')).status).toBe(415)
  expect((await request(app).post('/api/reset').type('text/plain').send('x')).status).toBe(415)
})
test('an unknown host name is refused', async () => {
  expect((await request(app).get('/api/orders').set('Host', 'evil.example')).status).toBe(403)
})
test('unknown API routes return JSON', async () => {
  const res = await request(app).get('/api/nope')
  expect(res.status).toBe(404)
  expect(res.body.error.code).toBe('not_found')
})
test('data survives a restart', async () => {
  const first = openDatabase(file)
  await first.deleteProduct('loud-lemon')
  first.close()
  const second = openDatabase(file)
  expect(await second.listProducts()).toHaveLength(3)
  second.close()
})
```

`file` is in a new folder made with `mkdtempSync` and removed afterwards.

- [ ] **Step 2: Run them and see them fail**

Run: `npm test -- server`
Expected: FAIL, because the server files don't exist.

- [ ] **Step 3: Write `server/database.ts`**

Use `DatabaseSync` from `node:sqlite`, with foreign keys on and these tables:
- `products(id TEXT PRIMARY KEY, name, description, fruit, fizz, juice INTEGER, note_1, note_2, note_3, ingredients, calories INTEGER, sugar INTEGER, price_cents INTEGER, stock INTEGER CHECK (stock >= 0))`
- `orders(id TEXT PRIMARY KEY, placed_at, status, customer_name, customer_email, customer_address, card_brand, card_last4, total_cents INTEGER)`
- `order_lines(order_id REFERENCES orders ON DELETE CASCADE, line_number INTEGER, product_id, name, price_cents INTEGER, quantity INTEGER, PRIMARY KEY (order_id, line_number))`
- `order_cans(order_id REFERENCES orders ON DELETE CASCADE, product_id, quantity INTEGER, PRIMARY KEY (order_id, product_id))`. `product_id` is not a foreign key, because a drink can be deleted later.

`PRAGMA user_version` is 0 for a new file. Create the tables, add the samples and set it to 1 in one transaction, so the samples aren't added again later. Sort by `rowid`. Every change runs inside `BEGIN IMMEDIATE`, with `ROLLBACK` on any error, and uses `buildOrder` and `changeStatus`. All values go in as `?` parameters. Create the parent folder unless the path is `:memory:`.

- [ ] **Step 4: Write `server/app.ts` and `server/server.ts`**

In `createApp`, in this order:
1. When `host` is `127.0.0.1`, refuse any request whose host name isn't `localhost` or `127.0.0.1`, with 403.
2. Refuse `POST`, `PUT`, `PATCH` and `DELETE` without `Content-Type: application/json`, with 415. Browsers won't let another website send that type without permission. Check the header directly, because `req.is` ignores requests with no body.
3. Read JSON bodies up to 100 KB.
4. `/config.js`, then the API routes, then a JSON 404 for other `/api` paths, then the files in `distDir`, then the error handler.

`server.ts` reads `PORT` (default 3000), `HOST` (default `127.0.0.1`) and `SHOP_DB` (default `data/shop.db`), and prints `Corner Soda is running at http://localhost:3000` with the real port. If the port is taken, it prints `Port 3000 is already in use. Try: PORT=3001 npm start` and exits with code 1.

- [ ] **Step 5: Write `createServerStore`**

It sends `Content-Type: application/json` on every change, including those with no body. An `error` in the response becomes a `ShopError` with the same code and message. A failed request, or a response that isn't JSON, becomes `unreachable` with the message "The shop can't reach its server."

- [ ] **Step 6: Checkpoint**

Run: `npm test && npm run typecheck`
Expected: all pass, with the contract tests listed for both stores. Don't commit.

---

### Task 4: App frame, theme and cart

**Files:**
- Create: `index.html`, `public/config.js`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/store/index.ts`, `src/shop-context.tsx`, `src/cart-context.tsx`, `src/components/Header.tsx`, `src/components/ErrorPanel.tsx`, `src/pages/NotFound.tsx`, `tests/render-app.tsx`
- Test: `tests/cart.test.tsx`, `tests/app.test.tsx`

**Interfaces:**
- Consumes: `createLocalStore`, `createServerStore`
- Produces:
  - `createStore(mode: string | undefined): ShopStore`, where only `'server'` gives the server store
  - `browserStorage(): Storage | null`, which returns `null` when reading `window.localStorage` throws
  - `useShop(): { store: ShopStore, products: Product[], state: 'loading' | 'ready' | 'failed', error: ShopError | null, reload(): Promise<void> }`
  - `useCart(): { lines: { productId: string, quantity: number }[], count: number, add(productId: string): boolean, setQuantity(productId: string, quantity: number): void, remove(productId: string): void, clear(): void }`. `productId` can also be `PACK.id`. `add` returns `false` when `roomFor` says there is no room for one more.
  - `App({ store }: { store: ShopStore })`, with no router inside, so tests can use `MemoryRouter`
  - `renderApp(path: string, store?: ShopStore)`, a test helper that defaults to a new local store
  - `ErrorPanel({ error, onRetry, onReset }: { error: ShopError, onRetry(): void, onReset(): void })`

- [ ] **Step 1: Write the failing tests**

Component test files start with `// @vitest-environment happy-dom`, and clear `localStorage` and rendered pages after each test.

`tests/cart.test.tsx`:
- Adding the same product twice gives one line with quantity 2 and `count` 2.
- `add` returns `false` once the quantity equals the stock, and for a fourth mixed pack, because Super Lime has only 3 cans.
- The cart is still there after the provider is removed and rendered again.
- A damaged `corner-soda:cart` value gives an empty cart.
- A `storage` event for `corner-soda:cart` updates the cart, which is how another tab's change arrives.

`tests/app.test.tsx`:
- The header shows "Corner Soda", links to Orders and Cart, and the cart count.
- With a store whose `listProducts` rejects as `unreachable`, the page shows "The shop can't reach its server." Clicking "Try again" after the store recovers loads the page.
- With damaged saved data, "Reset the shop" makes the shop work again.
- An unknown address shows "Page not found" and a link to the shop.

- [ ] **Step 2: Run them and see them fail**

Run: `npm test -- cart app`
Expected: FAIL, because the components don't exist.

- [ ] **Step 3: Write the app frame**

`index.html` loads `./config.js` in a normal script tag before the main script. `public/config.js` contains `window.SHOP_MODE = "local"`. `main.tsx` imports the font and styles, and renders `App` inside `HashRouter`.

Routes: `/`, `/product/:id`, `/cart`, `/checkout`, `/orders`, `/admin`, and everything else to `NotFound`. Pages from later tasks start as a heading only. While products load, show "Loading". When loading fails, show `ErrorPanel` in place of the page and keep the header. If the cart can't be saved, it still works until the page closes.

Every page sets `document.title`. After moving to a new page, scroll to the top and move focus to its `h1`. The first Tab press reaches a "Skip to content" link.

- [ ] **Step 4: Write `src/styles.css`**

Start from the styles in `docs/superpowers/specs/mockup/mockup.template.html`:
- Font `'Inter Tight Variable', Arial, sans-serif`. Headings use weight 900, capitals made with CSS, letter spacing `-0.045em`, word spacing `0.08em` and line height 0.88.
- Main heading `clamp(46px, 6.1vw, 92px)`, section headings `clamp(40px, 5vw, 72px)`
- Corners: 30px for cards, 999px for buttons, the switch and one-line fields
- Content up to 1440px wide, with side spacing `clamp(20px, 5.6vw, 80px)`
- The page colour is a registered `--c` property, so it fades over 700 ms. Product pages use the flavour's colour. Cart, checkout, orders and admin use Cherry's.
- Focus ring: `3px solid #151316` with a 3px gap, or cream on dark areas
- `color-scheme: light`, and no transitions when reduced motion is on

- [ ] **Step 5: Checkpoint**

Run: `npm test && npm run build`
Expected: all pass, and `dist/` contains `index.html` and `config.js`. Don't commit.

---

### Task 5: 3D cans and motion tools

**Files:**
- Create: `src/three/can.ts`, `src/three/splash.ts`, `src/three/stage.ts`, `src/three/stills.ts`, `src/components/CanPicture.tsx`, `src/motion/calm.ts`, `src/motion/glide.tsx`, `src/motion/path.ts`, `src/motion/fly.ts`
- Test: `tests/can.test.ts`, `tests/splash.test.ts`, `tests/can-picture.test.tsx`, `tests/path.test.ts`

**Interfaces:**
- Consumes: `Product`, `FRUIT_LOOK`
- Produces:
  - `type CanInfo = Pick<Product, 'name' | 'fruit' | 'juice' | 'notes'>`
  - `nameLines(name: string): string[]`, one or two lines for the front of the can
  - `canOutline(): { base: Point[], foot: Point[], side: Point[], shoulder: Point[], lid: Point[] }`, where `Point = [radius: number, height: number]` and every list runs from low to high, except `lid`, which runs from its edge to the middle
  - `buildCan(info: CanInfo): THREE.Group`, `freeCan(can: THREE.Object3D): void`, `buildFruit(fruit: Fruit): THREE.Group`
  - `createPour(scene: THREE.Scene, calm: boolean): Pour`, where `Pour = { readonly open: number, readonly hit: number, readonly swell: number, readonly squeeze: number, start(fruit: Fruit, colour: string, can: THREE.Group): void, move(step: number, actor: THREE.Object3D | undefined): void, stop(): void }`. `open` goes from 1 while the can is filled to 0 when it is finished. `swell` goes from 0 to 1 as fruit lands. `squeeze` is 0 until the lid lands, then dips below 0 and settles back. `can.userData.lid` is the lid that `start` hides, and `can.userData.body` is the body, which blends into a slightly round-bellied shape as `swell` rises. Every number in both shapes must be finite, and their top and bottom edges must match, or a gap shows at the rim. `stop` frees everything it added
  - `createStage(canvas: HTMLCanvasElement): Stage | null`, which is `null` when WebGL isn't available
  - `canStill(info: CanInfo): Promise<string | null>`, an image address
  - `CanPicture({ info, label, spin }: { info: CanInfo, label: string, spin?: boolean })`
  - `useCalm(): boolean`, true when the person asks for less motion, and updated if they change it
  - `Glide({ children })`, which turns on gliding scroll, and `scrollSpeed(): number`, from -1 to 1
  - `along(stops: [number, number, number], s: number): number`, `bounce(t: number): number`
  - `flyToCart(image: string | null, from: DOMRect): Promise<void>`

- [ ] **Step 1: Write the failing tests**

```ts
test('the can is taller than it is wide, and its parts meet without gaps', () => {
  const { base, foot, side, shoulder, lid } = canOutline()
  expect(lid[0][1] - base[0][1]).toBeGreaterThan(side[0][0] * 2)
  for (const [low, high] of [[base, foot], [foot, side], [side, shoulder], [shoulder, lid]]) {
    expect(high[0]).toEqual(low.at(-1))
  }
  expect(base[0][0]).toBe(0)
  expect(lid.at(-1)![0]).toBe(0)
})
test.each(FRUITS)('%s has a sensible size', (fruit) => {
  const size = new THREE.Box3().setFromObject(buildFruit(fruit)).getSize(new THREE.Vector3())
  expect(Math.min(size.x, size.y, size.z)).toBeGreaterThan(0.1)
  expect(Math.max(size.x, size.y, size.z)).toBeLessThan(3)
})
test.each([
  ['Loud Lemon', ['Loud', 'Lemon']], ['Lemon', ['Lemon']],
  ['A Very Long Morning', ['A Very Long', 'Morning']]
])('%s fits on the can', (name, lines) => expect(nameLines(name)).toEqual(lines))
test('the can stops at each panel', () => {
  expect([0, 1, 2].map((s) => along([5, -3, 8], s))).toEqual([5, -3, 8])
})
test('the bounce overshoots, then settles', () => {
  expect(Math.max(...Array.from({ length: 50 }, (_, i) => bounce(i / 49)))).toBeGreaterThan(1.05)
  expect(bounce(0)).toBeCloseTo(0)
  expect(bounce(1)).toBeCloseTo(1)
})
```

`tests/splash.test.ts`, moving the pour in steps of 1/60 of a second:
- Just after `start`, the lid is hidden and `open` is 1.
- Every piece of fruit goes through the opening: when it reaches the rim, it is less than 0.5 from the middle.
- `swell` reaches a new high after every piece of fruit, goes above 1 after the last one, and is between 0.9 and 1.1 when the lid lands. `squeeze` is 0 before that, and then reaches below -0.2.
- The seven pieces start 0.19 seconds apart (before the speed setting), with no longer wait before the last one, and the last one falls fastest.
- After 6 seconds, the lid is visible and back in place, `open` is 0, `squeeze` is within 0.01 of 0, and no fruit or splash is visible.
- After 60 more seconds, still no fruit has appeared, so it doesn't loop.
- Calling `start` again halfway through begins again with the new fruit, and the lid still ends in place.
- After 20 flavour changes, the scene has the same number of objects as after the first.
- With reduced motion, `start` leaves the lid on, and no fruit, drop or bubble from the pour is visible.
- After `stop()`, the scene is empty.

`tests/can-picture.test.tsx`:
- Without WebGL, `CanPicture` shows a coloured can shape with `role="img"` and its label, and nothing throws.
- The same drink is drawn only once, and is drawn again after its name changes. Replace `createStage` with a counter to check this.
- With reduced motion, `flyToCart` finishes at once and adds nothing to the page.

- [ ] **Step 2: Run them and see them fail**

Run: `npm test -- can splash path`
Expected: FAIL, because the files don't exist.

- [ ] **Step 3: Write the 3D files**

Move `docs/superpowers/specs/mockup/can.js` into `can.ts` and `splash.js` into `splash.ts`, with types, and take the lights and camera from `mockup.js`. Wait for the font to load before drawing a can, or its letters will use the wrong font. `nameLines` splits at the space nearest the middle, and picks the earlier one on a tie. Long words shrink to fit. If the page has no 2D canvas, as in the tests, `buildFruit` uses plain colours. `freeCan` frees the pictures and materials, so switching many times doesn't use more and more memory.

One hidden stage draws every still at 640 by 640, one per animation frame, and keeps the results. Browsers limit how many 3D canvases a page can have, so cards share one live canvas for the spin on hover. All 3D code loads through a dynamic `import()`, after the page.

- [ ] **Step 4: Write the motion files**

`Glide` uses Lenis with `lerp: 0.065`, `wheelMultiplier: 0.9` and `anchors: true`. It isn't started when `useCalm()` is true, and it stops when removed or when a dialog is open. Moving to another page jumps to the top without gliding. `flyToCart` follows the arc in the mockup.

- [ ] **Step 5: Checkpoint**

Run: `npm test && npm run build`
Expected: all pass, and `dist/assets` has a separate file for the 3D code. Don't commit.

---

### Task 6: Shop and drink pages

**Files:**
- Create: `src/pages/Shop.tsx`, `src/pages/Product.tsx`, `src/components/FlavourSwitch.tsx`, `src/components/Story.tsx`, `src/components/StoryScene.tsx`, `src/components/Ribbons.tsx`, `src/components/RollingHeadline.tsx`, `src/components/ProductCard.tsx`, `src/components/AddToCart.tsx`, `src/components/MixedPack.tsx`, `src/components/Ingredients.tsx`, `src/components/BuyBar.tsx`
- Modify: `src/App.tsx`, `src/components/Header.tsx`, `src/styles.css`
- Test: `tests/shop-page.test.tsx`

**Interfaces:**
- Consumes: `useShop`, `useCart`, everything from Task 5, `formatPrice`, `FRUIT_LOOK`, `renderApp`
- Produces: `AddToCart({ id, name, from }: { id: string, name: string, from: () => DOMRect })`, `MixedPack()`, `Ingredients({ product, onClose }: { product: Product | null, onClose(): void })`, `BuyBar({ product, shown }: { product: Product, shown: boolean })`, `ProductCard({ product }: { product: Product })`, `StoryScene({ product }: { product: Product })`, which is decorative and hidden from screen readers

- [ ] **Step 1: Write the failing tests**

- The shop shows the heading "Squeeze the day.", Loud Lemon as the featured drink, and all four drinks on the shelf.
- Choosing "Blueberry" shows the heading "Out of the blue.", Deep Blue, "Medium" and "18%", sets `--c` to `#2A3FD6`, and leaves all four drinks on the shelf.
- The switch is a group of radio buttons named "Pick your fizz", and the arrow keys change it.
- The headline is read as one phrase, not letter by letter.
- When Loud Lemon is out of stock and a second Lemon drink is in stock, Lemon features the second one. If no Lemon drink is in stock, it features the first, with "Sold out" in place of "Add to cart".
- Adding Loud Lemon changes the header to "Cart 1" and announces "Loud Lemon added to cart".
- Adding a fourth Super Lime announces "You already have all 3 in your cart."
- A drink named `<img src=x onerror=alert(1)>` appears as that exact text, and no `img` element is created with that address.
- `/product/loud-lemon` shows its description, fizz, juice, notes, price and "48 in stock". `/product/missing` shows "Drink not found".
- Choosing a flavour shows its name, price and "Add to cart" at once, without waiting for the can.
- "What's in it?" and each card's "Ingredients" button open a dialog named after the drink, with its ingredients, calories, sugar and juice. Escape and Close shut it, and focus returns to the button that opened it.
- The mixed pack shows "$9.50" and "Save $1.25", and adding it announces "The Mixed Four added to cart". With no Super Lime left, it shows "Sold out". If the four cans cost no more than the pack, the saving is left out.
- The buy bar is `inert` while the first "Add to cart" is on screen, and while the mixed pack or footer is.
- With no drinks, the page shows "No drinks yet." and a link to Admin.
- With reduced motion, no element animations are started.
- When the page opens already scrolled down, the header has its solid background without waiting for a scroll.

- [ ] **Step 2: Run them and see them fail**

Run: `npm test -- shop-page`
Expected: FAIL.

- [ ] **Step 3: Write the pages**

| Switch | Heading |
|---|---|
| Lemon | Squeeze / the day |
| Cherry | Cherry / on top |
| Lime | Stay / sharp |
| Blueberry | Out of / the blue |

Take the layout, ribbons, switch, three story panels, shelf, footer and all movement from the mockup, including its numbers for speed and position. The choice is kept in the address (`?flavour=Cherry`), so Back works. If a flavour has no drinks, its stop on the switch is left out.

`Ingredients` is a `<dialog>` opened with `showModal()`, and gliding scroll stops while it is open. `/product/:id` shows the same details on the page itself. The pack's saving is one can of each drink from `packDrinks` minus the pack price.

The stock text is "Only 3 left" below 5, and "330 ml" otherwise. The shelf heading is "Four flavours all fizz." when there are four drinks, and "All our drinks." otherwise. Card names link to the drink's page.

`StoryScene` draws only while it is on screen and the tab is visible, and frees everything when removed. With reduced motion, it draws one still frame for each change, scroll and window resize. If the browser drops the 3D canvas (`webglcontextlost`), it shows the plain can shape.

- [ ] **Step 4: Checkpoint**

Run: `npm test && npm run typecheck`
Expected: all pass. Don't commit.

---

### Task 7: Cart, checkout and orders

**Files:**
- Create: `src/components/CartDrawer.tsx`, `src/components/CartLines.tsx`, `src/components/Field.tsx`, `src/form.ts`, `src/pages/Checkout.tsx`, `src/pages/Orders.tsx`, `src/my-orders.ts`
- Modify: `src/App.tsx`, `src/styles.css`
- Test: `tests/checkout.test.tsx`

**Interfaces:**
- Produces: `rememberOrder(id: string): void`, `myOrderIds(): string[]`, saved under `corner-soda:my-orders`

- [ ] **Step 1: Write the failing tests**

- An empty cart shows "Your cart is empty." and a link to the shop.
- Changing Loud Lemon to 3 shows a total of $7.50. Quantity can't go above `roomFor`.
- One mixed pack shows "The Mixed Four", what's in it, and $9.50.
- One mixed pack and three Super Lime, which need four of the three cans left, shows a message on the Super Lime line and blocks checkout until it's fixed.
- If a product in the cart was deleted, its line says "No longer available", it has a Remove button, and checkout is blocked until it's removed.
- If stock dropped below the quantity, the line says "Only 2 left" and a "Change to 2" button fixes it.
- Sending an empty checkout form shows a message beside each field, moves focus to the first one, and places no order.
- A correct order empties the cart, goes to Orders, and shows "Order received. We're not taking payments yet, so you weren't charged and nothing will be sent out."
- The card form recognises Visa and Mastercard, refuses other or mistyped numbers, past dates and short codes, and has "Use a test Visa" and "Use a test Mastercard" buttons.
- After an order, the full card number, expiry and code are nowhere in the request, local storage or the page. Only the brand and last four digits are.
- Double-clicking "Place order" calls `store.placeOrder` once. Use a store that answers after a delay.
- When `placeOrder` rejects as `out_of_stock`, the message appears, the cart and typed details are kept, and the products are loaded again.
- Orders can be deleted from the history one at a time or all at once, after a question. Stock doesn't change. On the server version the shop's database keeps its record.
- Orders shows only orders placed from this browser. With none, it says "You haven't placed any orders yet."

- [ ] **Step 2: Run them and see them fail**

Run: `npm test -- checkout`
Expected: FAIL.

- [ ] **Step 3: Write the pages**

Use `checkOrderRequest` limits for the form. Block a second order with a ref that is set as soon as the form is sent, because a disabled button only takes effect on the next render. The fields use `autocomplete` values `name`, `email` and `street-address`. The card fields have `autocomplete="off"`, so browsers don't offer saved cards. Their values stay in the page's memory and only `toPayment` output reaches the store. Beside them, say "Demo only. Nothing is charged and your card is not saved. A test card is safest." In server mode, the middle part is "and only the card type and last four digits are saved."

Each order shows its date, status, lines, total and the first 8 characters of its ID.

- [ ] **Step 4: Checkpoint**

Run: `npm test && npm run typecheck`
Expected: all pass. Don't commit.

---

### Task 8: Admin page

**Files:**
- Create: `src/pages/Admin.tsx`, `src/components/ProductForm.tsx`, `src/components/OrderTable.tsx`
- Modify: `src/App.tsx`, `src/styles.css`
- Test: `tests/admin.test.tsx`

**Interfaces:**
- Produces: `ProductForm({ product, onSave, onCancel }: { product?: Product, onSave(input: NewProduct): Promise<void>, onCancel(): void })`, `OrderTable({ orders, onStatus }: { orders: Order[], onStatus(id: string, status: OrderStatus): Promise<void> })`

- [ ] **Step 1: Write the failing tests**

- Adding a product with price `19.99` saves 1999 cents, and the product appears in the shop.
- Prices `12,50`, `-1`, `1.999` and empty each show "Enter a price like 12.50." and save nothing.
- A new product needs ingredients, calories and sugar. Leaving ingredients empty shows a message beside the field.
- Editing Loud Lemon starts with its current values, with the price shown as `2.50`.
- Deleting asks "Delete Loud Lemon? This can't be undone." Cancel keeps it, and Delete removes it.
- Changing an order to Sent shows Sent. Cancelling it returns the stock, and a cancelled order has no status control.
- "Reset the shop" asks first, then brings back the samples and removes the orders.
- When saving fails, the message appears and the typed values are kept.
- In local mode, the page says "Changes here only affect this browser." In server mode, it says "Changes here affect everyone using this server."

- [ ] **Step 2: Run them and see them fail**

Run: `npm test -- admin`
Expected: FAIL.

- [ ] **Step 3: Write the page**

Use the `<dialog>` element for confirmations, with Cancel focused first. The product form shows a `CanPicture` that changes with the name, fruit, juice and notes, half a second after typing stops. After any change, call `reload()` from `useShop`, and load the orders again. On phones, the tables become stacked rows.

- [ ] **Step 4: Checkpoint**

Run: `npm test && npm run typecheck`
Expected: all pass. Don't commit.

---

### Task 9: README, deployment and a check in a real browser

**Files:**
- Create: `README.md`, `.github/workflows/deploy.yml`

- [ ] **Step 1: Write `README.md`**

Cover, in plain language: what the shop is, the two modes and what is saved where, the four commands from the spec, how to deploy to GitHub Pages (Settings, Pages, Source: GitHub Actions) or any static host using `dist/`, changing the name, currency and mixed pack, and `PORT`, `HOST` and `SHOP_DB`. Explain SQLite's "experimental" warning. Include this warning: "The admin page has no login. Add one before you let other people reach the server."

- [ ] **Step 2: Write `.github/workflows/deploy.yml`**

Runs on pushes to `main` and by hand. Steps: `actions/checkout@v7`, `actions/setup-node@v7` with Node 22 and npm caching, `npm ci`, `npm test`, `npm run build`, `actions/upload-pages-artifact@v5` with `dist`, then a second job with `actions/deploy-pages@v5`. Permissions: `contents: read`, `pages: write`, `id-token: write`.

- [ ] **Step 3: Check the deployed version in a browser**

Run `npm run build`, then serve `dist/` with a static file server from a subfolder address, as GitHub Pages does. At 1440px and 375px wide:
- Compare the shop page with the mockup
- Browse, order, cancel and reset, then reload and see that the data is still there
- Complete an order using only the keyboard
- Look for sideways scrolling, cut-off text and console errors
- Turn on reduced motion and see that nothing moves
- Turn off WebGL and see that the shop still works with plain can shapes
- Change the switch 30 times, scroll the whole page quickly, and see that it stays at 60 frames a second or close to it

- [ ] **Step 4: Check the server version in a browser**

Run `npm start`. Place an order, then open the admin page in a second browser profile, or after clearing local storage, and see the order there. Stop the server, try an action and see "The shop can't reach its server." Start it again, click "Try again" and see the data still there.

- [ ] **Step 5: Final checkpoint**

Run: `npm test && npm run build`
Expected: all pass. Search the project, except `node_modules`, `dist` and `package-lock.json`, for em dashes and for semicolons outside CSS. Leave everything uncommitted, say so, and give the user this command:

```bash
git add . && git commit -m "Build the online shop"
```
