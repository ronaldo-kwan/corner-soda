# Online shop design

Date: 2026-12-31
Status: approved on 2026-12-31 with React and Vite. The look and the products changed after that and are waiting for approval.

Items marked **(my call)** were not requested. They are proposals you can change.

## What it is and why

A Git project containing Corner Soda, a small online shop that sells only soft drinks. It runs in two ways:

- **Deployed:** a static site with no server. Each visitor's data lives in their own browser's local storage.
- **Downloaded:** anyone who gets the code can start the included server, which stores the data in a real database.

I take the purpose to be a project to show, learn from, and build on. This is my reading, not something you confirmed.

## Goals

- The deployed site works on any static host, with no server and no setup.
- One command starts the server version after downloading the code.
- Both modes use the same pages and behave the same way.

## Not included

- Payments of any kind. You asked for this.
- Customer accounts and passwords **(my call)**.
- Syncing data between local storage and the database **(my call)**.

## What would make it a failure

- The deployed site needs a server to work.
- The two modes drift apart, so a feature works in one and not in the other.
- Setup is hard enough that someone who downloads the code gives up.

## Approaches considered

1. **One shop with a switchable data store. Picked.** The pages are shared and only the storage part changes. The two modes keep separate data.
2. **One shop that syncs.** Better for working offline, but conflicting edits make it much more work.
3. **Two separate versions.** Simple to read, but every change has to be made twice.

Option 1 matches your description: local storage when deployed, a database when downloaded and run.

You asked for a framework. The ones considered:

1. **React with Vite, plus a small Express server. Picked.** Vite produces plain static files for the deployed site, and the same files work with the server. React also has the most tutorials and ready-made parts.
2. **Next.js.** Popular for full-stack projects, but its static version can't include the parts that talk to a database. The two modes would need two different setups.
3. **Vue with Vite.** Fits just as well as React and is a little easier to read, with a smaller community.

## What people see

The working mockup is `docs/superpowers/specs/2026-12-31-shop-mockup.html`. Open it in a browser and try the switch.

```
  1. PICK      Corner Soda  Our drinks  Orders                   Cart 2
               ( O  .  .  . )  PICK YOUR FIZZ              .-------.
                LEMON CHERRY LIME BLUEBERRY               ( _______ )
               SQUEEZE                                    | (lemon) |  o
               THE DAY.                                o  |  LOUD   |
               Loud Lemon                                 |  LEMON  |  o
               ( Add to cart -> )  $2.50 | 330 ml         (_________)

  2. DETAILS   the can turns and glides to the left      LOUD LEMON.
                                                         Fizz          BIG
                                                         Real juice    12%
                                                         330 ml can  $2.50
                                                         ( What's in it? )

  3. TASTE     ZESTY. CLOUDY. SOUR.  runs past in giant letters
               behind the can, which is now in the centre

  4. SHELF     FOUR FLAVOURS ALL FIZZ.
               [ Lemon ]   [ Cherry ]   [ Lime ]   [ Blueberry ]
               [ THE MIXED FOUR     one of each    $9.50       ]

  5. FOOTER    CORNER SODA     Real juice, loud flavours

  From 2 down to the mixed pack, a buy bar stays at the bottom:
               ( [can] Loud Lemon $2.50   ( Add to cart ) )
```

| Page | What it does |
|---|---|
| Shop | Choose a drink with the switch, scroll through its story, or pick from the shelf |
| Product | Large picture, description, ingredients, fizz, real juice, taste, price, stock, add to cart |
| Cart | A drawer that slides in from the right on any page. Change quantities, remove items, see the total |
| Checkout | Name, email, an Australian address (street, suburb, state, postcode) and a pretend Visa or Mastercard payment, then "Place order" |
| About | A short introduction, the email address, and the number of drinks, average juice and can size worked out from the drinks on sale |
| Orders | Orders placed from this browser. People can delete one order or their whole history. On the deployed site that removes the order from the browser. With a server, the shop keeps its own record |
| Admin | Add, edit and delete products, see orders, change order status, reset the shop. Nothing links to it, so open it at `/admin` |

The shop starts with four drinks **(my call)**:

| Flavour | Drink | Fizz | Real juice | Tastes | Price |
|---|---|---|---|---|---|
| Lemon | Loud Lemon | Big | 12% | Zesty, cloudy, sour | $2.50 |
| Cherry | Very Cherry | Soft | 15% | Juicy, dark, sweet | $2.75 |
| Lime | Super Lime | Big | 10% | Tangy, crisp, cold | $2.50 |
| Blueberry | Deep Blue | Medium | 18% | Ripe, smooth, bold | $3.00 |

You can add more drinks in admin, each using one of the four flavours. A fifth flavour needs a small code change, because its fruit has to be drawn **(my call)**. There is no search, because a short list doesn't need it **(my call)**. The name "Corner Soda", the drinks and the prices are placeholders.

**The mixed pack.** "The Mixed Four" is one can of each flavour, as you asked, for $9.50, which saves $1.25 **(name and price are my call)**. It has no stock of its own: each pack takes one can from each of four drinks, so it shows "Sold out" when any flavour runs out. It uses the first drink of each flavour that is in stock. Its name and price are set in one file, not in admin **(my call)**.

**Ingredients.** Every drink has an ingredients list, plus calories and sugar for a 330 ml can. A panel opens from "What's in it?" beside the big can and from "Ingredients" on each card, and has its own "Add to cart". It slides in from the right, or up from the bottom on phones. The recipes and numbers are made up, and the panel says "Example recipe for a demo shop."

**Australia.** Prices are in Australian dollars, dates and times are written the Australian way, energy is in kilojoules first, and delivery is to Australian addresses only.

**Pretend payment.** Checkout has a card form for Visa and Mastercard: number, expiry and security code. It checks that they look right, but no payment company is involved and no money moves. People can type their own card. On the deployed site, nothing about it is saved. In the downloaded version, the order in the database keeps the card type and last four digits. The full number, expiry and code are never saved or sent anywhere, even to our own server, because storing the code breaks card company rules and a leaked database would expose people's cards **(my call)**. Buttons fill in a test card for anyone who prefers that. Real payments would need a payment company such as Stripe, and the server version.

**Buying at any time.** The drink's name, price and "Add to cart" are there as soon as the page opens, and change within about a third of a second when you change flavour. Nobody waits for the animation. Once the first "Add to cart" scrolls away, a small bar at the bottom keeps the chosen drink, its price and the button in reach. It steps aside for the mixed pack and the footer, which it would cover. The cart icon stays at the top on every page.

## Look and feel

You asked for the feel of https://mode.calmtechpro.com/, which replaces the earlier dark style. What carries over:

| On that page | In the shop |
|---|---|
| Warm cream background with near-black text | Every page |
| Huge, heavy, tightly packed capital headlines ending in a coloured full stop | Page and section headings |
| A large 3D product beside the headline | The featured product, floating and turning gently toward the pointer |
| A black switch that changes the "mode" and recolours the page | The same kind of switch, used to choose Lemon, Cherry, Lime or Blueberry |
| Wide coloured ribbons flowing behind the product | The same, in the featured product's colour |
| Coffee beans floating around the product | Rising bubbles, and fruit that drops into the can once |
| Scrolling that glides, and a product that turns and travels as you scroll | The same, through three full-screen panels |
| A solid black pill button with an arrow, and the price beside it | "Add to cart", with the price and stock |
| A dark footer with a very large name | The same, with "Corner Soda" |

What does not carry over: the MODE and CalmTech names, logo, text, bag design and pictures. Our cans have their own design.

- **Colours:** each flavour has its own colour, and the page takes the colour of the chosen flavour.
- **Featured drink:** each flavour shows its first drink in stock **(my call)**.
- **3D cans:** drawn by code with three.js, a free 3D library. The name, fruit, taste and juice are printed on the can, so a drink added in admin gets its own can with no photo needed.
- **Without 3D:** if a browser can't show 3D, a plain coloured can shape appears and everything else works.
- **Typeface:** Inter Tight, the free font that page uses. It is included in the built site, so it works offline.
- **Movement**, which you asked to be bold:
  - Scrolling glides to a stop, using a small free library called Lenis. Phones keep their own natural scrolling.
  - The can spins once and a half between panels, and tips with the speed of the scroll.
  - Changing the switch throws the old can out, springs the new one in, fills it with fruit, speeds up the bubbles, and rolls in the headline letter by letter.
  - Each can arrives open. Seven pieces of fruit drop into it from above, each with a splash out of the opening, evenly spaced, and the last and biggest falls fastest and makes the biggest splash. The can swells with every piece, with a slightly rounded belly and a small bounce, so by the last piece it is about a third bigger. Then the lid snaps on in about a tenth of a second, and the can squashes down and springs back to its normal size. This takes about three seconds and plays once when the page opens and once for each change of flavour. It never loops, and no fruit is left floating.
  - You can drag or flick the can to spin it.
  - Ribbons sway all the time. Shelf cards tumble into view, and their cans spin when pointed at.
  - Adding to the cart makes the can fly into the cart icon.
- **Less motion:** people who ask their device for less motion get normal scrolling and still pictures, and nothing moves by itself.
- **Light only:** there is no dark theme **(my call)**.
- **Phones:** the switch fills the width, the can sits below or above the text, and cards go one per row.

The cost: 3D adds roughly 160 KB to the download. It loads after the text and buttons, so the shop can be used before it arrives.

## The rules

- An order can't include more of a product than is in stock. Placing an order lowers the stock.
- Prices come from the stored products when the order is placed, never from the cart.
- A mixed pack counts as one can of each of its drinks, together with any single cans in the same order. The order remembers which cans it took, so cancelling puts the right ones back.
- An order keeps a copy of each product's name and price, so later edits don't change old orders.
- Order status is New, Sent or Cancelled. Cancelling puts the stock back, and a cancelled order can't be reopened.
- Prices are stored as whole cents to avoid rounding errors.
- An order that can't be completed changes nothing, and the cart is kept.

## How the two modes differ

| | Deployed | Downloaded, with the server |
|---|---|---|
| Products and orders | Local storage | SQLite database file |
| Who sees an order | Only that browser | Everyone using that server's admin page |
| Who admin changes affect | Only that browser | Everyone using that server |
| Cart | Browser | Browser **(my call)** |
| Card typed at checkout | Not saved | Card type and last four digits only |

Two consequences:

- On the deployed site, every visitor gets a private copy of the shop. A shop owner would not receive their orders.
- The admin page has no login. On the deployed site this is harmless. The server only accepts connections from the same computer by default, and the README warns people to add a login before putting it online.

## How it is built

- **Pages:** React with TypeScript, built by Vite. TypeScript catches many mistakes before the site runs **(my call)**. Styling is ordinary CSS, with no design library **(my call)**.
- **Page addresses:** they used a `#` at first. See "Added after launch" for how they work now.
- **Server:** Node.js 22.22 or newer, with Express and Node's built-in SQLite, so there is no separate database to install. A small package called tsx runs the server's TypeScript files, because some copies of Node can't. SQLite may print an "experimental" warning, and the README explains it.
- **Choosing the mode:** the site includes a small `config.js` that says "local". The server sends its own version that says "server". This replaces the earlier idea of checking for a server at startup, because it can't guess wrong. If the server stops, the shop shows an error and does not quietly switch to local storage.
- **Storage:** both stores offer the same operations: list, save and delete products, place, list and update orders, and reset the data.
- **Shared code:** the sample products, data types and order rules live in one folder used by both the browser and the server.

```
online-shop/
  README.md
  package.json
  index.html
  vite.config.ts
  .gitignore              ignores packages, builds and the database file
  .github/workflows/      builds the site and deploys it to GitHub Pages
  public/
    config.js             says "local"
  src/
    main.tsx
    App.tsx
    styles.css
    pages/                shop, product, cart, checkout, orders, admin
    components/           header, switch, product card, pictures
    three/                3D models and drawing
    store/
      local.ts            local storage
      server.ts           talks to the server
  shared/                 products, types and order rules
  server/
    server.ts
    app.ts                web routes
    database.ts
  tests/
```

| Command | What it does |
|---|---|
| `npm install` | Gets the packages. Needed once after downloading the code |
| `npm run dev` | Runs the local storage version while you edit the code |
| `npm run build` | Creates the `dist/` folder, which is what gets deployed |
| `npm start` | Builds the site and runs it with the server and database at `http://localhost:3000` |

The cost of using a framework: the site no longer opens by double-clicking a file, and people who download it must run `npm install` first.

GitHub Pages is the default host **(my call)**. Any static host works with the `dist/` folder.

## When something goes wrong

- Local storage is full or blocked: show a message explaining that changes can't be saved.
- Saved data is damaged: offer to reset the shop.
- The server can't be reached: show an error with a retry button, and keep the cart.
- Bad input: the server checks everything again and returns a clear message.
- Text typed by users is always shown as plain text, never run as code.

## Testing

- One shared set of tests, run with Vitest, covers both stores, which keeps the two modes from drifting apart.
- Server tests cover bad input and running out of stock.
- A final check in a real browser covers both modes, including phone width and keyboard use.

## Git

The project is set up as a Git repository, and nothing is committed or pushed unless you ask.

## Left to the builder

Exact spacing, internal function names, and exact message wording.

## Added after launch

- **Loading screen:** it is written into `index.html`, so it shows before the code arrives. It appears on the first page opened in a tab, stays for at least 1.3 seconds, and lifts when the 3D can is ready or after 4 seconds, whichever comes first. The fruit waits for it to lift.
- **Page addresses:** pages use normal addresses such as `/product/loud-lemon/`. The build makes a file for each one, with its own title, description, sharing picture and facts for search engines. Old `#/` links still work. Orders, checkout and admin ask search engines not to list them.
- **Prices in search:** the facts for search engines leave out prices and stock until the shop can take real orders.
