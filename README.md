<div align="center">

# Corner Soda

**Real juice, loud flavours.** An e-commerce website for Australian soft drinks, with 3D cans that fill up in front of you.

[![Deploy](https://github.com/ronaldo-kwan/corner-soda/actions/workflows/deploy.yml/badge.svg)](https://github.com/ronaldo-kwan/corner-soda/actions/workflows/deploy.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-161415)](LICENSE) ![Node.js 22.22+](https://img.shields.io/badge/node-22.22%2B-3c873a) ![React 19](https://img.shields.io/badge/react-19-0a7ea4) ![TypeScript](https://img.shields.io/badge/typescript-3178c6)

[**Visit the shop**](https://ronaldo-kwan.github.io/corner-soda/) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Make it yours](#make-it-yours)

<img src="docs/images/cherry.jpg" alt="The Corner Soda home page, with cherries splashing into an open can of Very Cherry" width="100%">

</div>

## Features

- **3D cans:** fruit drops into the open can, splashes, and the lid snaps shut. Each flavour recolours the whole page.
- **Loading screen:** a can fills up while the shop gets ready, then lifts as the first fruit drops.
- **Full e-commerce flow:** product pages, ingredients, a mixed pack, a slide-out cart, a three-step checkout and order history.
- **Admin page:** add and edit drinks, change stock and prices, and update orders.
- **Two ways to run:** as a static website with no server, or with a Node.js server and a SQLite database.
- **Easy to find:** every drink has its own address, title, description and sharing picture, and there is a sitemap for search engines.
- **Made for Australia:** Australian dollars, states and postcodes, and energy in kilojoules.
- **Works for everyone:** phone and desktop layouts, keyboard support, and still pictures for people who ask for less motion.

| | |
|---|---|
| ![Super Lime filling with lime slices](docs/images/lime.jpg) | ![Deep Blue filling with blueberries](docs/images/blueberry.jpg) |
| ![The three-step checkout](docs/images/checkout.jpg) | ![The About page](docs/images/about.jpg) |

## Quick start

You need [Node.js](https://nodejs.org) 22.22 or newer. The database comes with Node.js, so there is nothing else to install.

```bash
git clone https://github.com/ronaldo-kwan/corner-soda.git
cd corner-soda
npm install
npm start
```

Then open http://localhost:3000. The admin page is at http://localhost:3000/admin.

| Command | What it does |
|---|---|
| `npm start` | Builds the shop and runs it with the server and database |
| `npm run dev` | Runs the browser storage version while you edit the code |
| `npm run build` | Creates the `dist/` folder, ready for any static host |
| `npm test` | Runs the tests |

Node.js may warn that SQLite is experimental. You can ignore it.

## How it works

The pages are the same in both versions. Only the place that saves the data changes.

```mermaid
flowchart LR
    Pages[Shop pages] --> Store{Which version?}
    Store -->|Static website| Local[(Browser local storage)]
    Store -->|With the server| API[Express server] --> DB[(SQLite database)]
```

| | Static website | With the server |
|---|---|---|
| Drinks and orders | Saved in each visitor's own browser | Saved in `data/shop.db` |
| Who sees an order | Only that visitor | Anyone who can open the admin page |
| Card typed at checkout | Nothing is saved | Only the card type and last four digits |
| Deleting an order | Removes it completely | Hides it from that visitor, and the database keeps it |

In both versions, the cart stays in the visitor's browser, and the full card number, expiry date and security code never leave the checkout page.

### Built with

| Part | Tools |
|---|---|
| Pages | React, React Router, TypeScript, Vite |
| 3D and movement | three.js, Lenis |
| Server | Node.js, Express, SQLite |
| Tests | Vitest, Testing Library, Supertest |

### Project layout

| Folder | What is in it |
|---|---|
| `src/` | The pages people see |
| `shared/` | Rules and types used by both the pages and the server |
| `server/` | The server and database |
| `build/` | Makes a page for each address, with the details search engines read |
| `tests/` | The tests. One shared set checks both ways of saving |
| `docs/` | The design, the build plan, the first mockup and the pictures on this page |

## Before you sell anything

> [!IMPORTANT]
> **Payments are not connected.** Checkout tells people so. Keep that message in `src/pages/Checkout.tsx` and `src/pages/Orders.tsx` until real payments work. Use a payment company such as Stripe with the server version, let its form collect the card, and never store full card numbers or security codes yourself.

> [!WARNING]
> **The admin page has no login.** Add one before you let other people reach the server. Until you change `HOST`, it only accepts connections from the same computer.

## Deploy

**GitHub Pages:** in your repository, open Settings, then Pages, and set Source to "GitHub Actions". Each push to `main` then tests, builds and deploys the shop.

**Any other static host:** run `npm run build` and upload the `dist/` folder.

**If the shop moves,** for example to your own domain, change `SITE_URL` in `shared/shop.ts`. Search engines and shared links use it.

**With the server:** run `npm start` and change these settings if you need to, for example `PORT=3001 npm start`.

| Setting | Default | What it does |
|---|---|---|
| `PORT` | `3000` | The port to use |
| `HOST` | `127.0.0.1` | The address to listen on |
| `SHOP_DB` | `data/shop.db` | Where the database file goes |

## Make it yours

| To change | Edit |
|---|---|
| Name, email address, currency and the mixed pack | `shared/shop.ts` |
| The starting drinks | `shared/sample-products.ts`, then use "Reset the shop" on the admin page |
| States and postcode check | `shared/address.ts` |
| Search titles and descriptions | `shared/seo.ts` |
| Sharing pictures | `public/images/`, named after each drink |
| Loading screen | `index.html` and `src/loading.ts` |
| About page | `src/pages/About.tsx` |
| Colours and layout | `src/styles.css` |
| The can, fruit and splash | `src/three/` |

## License

The code is available under the [MIT License](LICENSE). The packages it uses keep their own licenses, including the Inter Tight font, which uses the SIL Open Font License 1.1.
