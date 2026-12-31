# Corner Soda

An Australian shop for four soft drinks, with 3D cans, a cart, checkout, orders and an admin page. The card form isn't connected to a payment company, so no money is ever taken. The admin page is at `/#/admin`, and nothing on the site links to it.

It works in two ways from the same code:

| | Deployed as a website | Downloaded and run with its server |
|---|---|---|
| Drinks and orders | Saved in each visitor's own browser (local storage) | Saved in a database file, `data/shop.db` |
| Who sees an order | Only that visitor | Everyone who can open the server's admin page |
| Card typed at checkout | Nothing about it is saved | Only the card type and last four digits are saved |
| Deleting an order from "Your orders" | Removes it from the browser completely | Removes it from that visitor's history. The database keeps it |
| Cart | The visitor's browser | The visitor's browser |

The full card number, expiry date and security code never leave the checkout page in either version.

## Run it

You need [Node.js](https://nodejs.org) 22.22 or newer.

| Command | What it does |
|---|---|
| `npm install` | Gets the packages. Needed once after downloading the code |
| `npm run dev` | Runs the local storage version while you edit the code |
| `npm run build` | Creates the `dist/` folder, which is what you deploy |
| `npm start` | Builds the site and runs it with the server and database at http://localhost:3000 |
| `npm test` | Runs the tests |

The database is SQLite, which comes with Node.js, so there is nothing else to install. Node may print a warning that SQLite is experimental. You can ignore it.

## Deploy it

**GitHub Pages:** push the code to a repository whose main branch is called `main`. In the repository, open Settings, then Pages, and set Source to "GitHub Actions". Each push to `main` then tests, builds and deploys the site.

**Anywhere else:** run `npm run build` and upload the `dist/` folder to any static host.

## Run the server for other people

**The admin page has no login. Add one before you let other people reach the server.** That is why it only accepts connections from the same computer unless you change `HOST`.

| Setting | Default | What it does |
|---|---|---|
| `PORT` | `3000` | The port to use |
| `HOST` | `127.0.0.1` | The address to listen on |
| `SHOP_DB` | `data/shop.db` | Where the database file goes |

For example: `PORT=3001 npm start`

## Real payments

The card form isn't connected to anything, and checkout tells people so. Keep that line in `src/pages/Checkout.tsx`, and the message in `src/pages/Orders.tsx`, until real payments work. To take real payments, use a payment company such as Stripe with the server version, and let its form collect the card. Don't store full card numbers or security codes yourself.

## Change it

- **Name, email address, currency, and the mixed pack's name and price:** `shared/shop.ts`
- **Sample drinks:** `shared/sample-products.ts`. After changing them, use "Reset the shop" on the admin page.
- **Country:** `shared/shop.ts` has the currency and date style, and `shared/address.ts` has the states and postcode check
- **About page:** `src/pages/About.tsx`
- **Colours and layout:** `src/styles.css`
- **The can, fruit and splash:** `src/three/`

| Folder | What is in it |
|---|---|
| `src/` | The pages people see |
| `shared/` | Rules and types used by both the pages and the server |
| `server/` | The server and database |
| `tests/` | The tests. One shared set checks both ways of saving |
| `docs/` | The design, the build plan and the first mockup |
