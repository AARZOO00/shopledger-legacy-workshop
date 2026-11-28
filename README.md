# ShopLedger

ShopLedger is a small Express application for a neighborhood shop. It provides a point of sale, stock tracking, customer credit accounts (khata), printable invoices, and sales and GST reports.

## Requirements

- Node.js
- npm

## Run locally

Install the dependencies and start the server:

```sh
npm install
npm start
```

The app listens on port `3000` by default. Set the `PORT` environment variable to use another port. Open [http://localhost:3000](http://localhost:3000) in a browser.

The application uses its configured local data store for products, orders, customers, settlements, and audit entries. Back up the store before running the app against data you need to preserve.

## Main features

- Browse and search products, stock levels, and active coupons.
- Create orders with HSN based GST rates and coupon discounts.
- Track stock reservations and customer khata balances and settlements.
- Print an order invoice at `/orders/:id/invoice`.
- Review dashboard summaries and GST reconciliation reports.

## Architecture

The browser UI is plain HTML, CSS, and JavaScript. `server.js` serves the UI, parses JSON requests, mounts the API routers under `/api`, and serves printable invoices. Route handlers use the modules in `lib/` for inventory, pricing, coupons, order management, customer ledgers, persistence, and reporting. `config.js` supplies shop, tax, coupon, and server settings. The local JSON store is the persisted source of truth.

![ShopLedger architecture diagram](docs/shopledger-architecture.svg)

The [standalone architecture diagram](docs/shopledger-architecture.svg) shows the UI, API routes, library modules, order creation flow, configuration, and data store.

## API overview

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/products` | List products; supports `category` and `search` query parameters. |
| `GET` | `/api/coupons` | List active coupons. |
| `GET` | `/api/orders` | List orders; supports status, search, and date filters. |
| `POST` | `/api/orders` | Create an order. |
| `GET` | `/api/orders/:id` | Retrieve an order. |
| `POST` | `/api/orders/:id/cancel` | Cancel an order. |
| `GET` | `/api/customers` | List customers and recent settlements. |
| `POST` | `/api/customers/:id/settle` | Record a khata settlement. |
| `POST` | `/api/pricing/preview` | Preview cart pricing, tax, and coupon effects. |
| `GET` | `/api/reports/dashboard` | Retrieve dashboard totals and recent audit entries. |
| `GET` | `/api/reports/gst-reconciliation` | Compare order ledger amounts with invoice figures. |
| `GET` | `/api/admin/export?key=...` | Export the local data store; requires the configured admin key. |
| `GET` | `/orders/:id/invoice` | Render a printable HTML invoice. |

Order creation and settlement endpoints accept JSON request bodies.

## Tests

Run the test suite with Node's built-in test runner:

```sh
node --test
```

`package.json` does not currently define a test script; `npm test` is a placeholder and exits with an error.

## Contributor instructions

These instructions summarize the repository guidance in [`.github/copilot-instructions.md`](.github/copilot-instructions.md).

### Commands

- Start the app with `npm start`; it runs `node server.js` and listens on `PORT` or port `3000`.
- There is no build or lint script configured.
- Run tests with `node --test`. The `npm test` script is currently only a placeholder.

### Architecture and implementation

- This is a CommonJS Node.js/Express app. The UI uses plain HTML, CSS, and JavaScript; `public/js/app.js` uses shared XHR helpers to call the API and update the POS, order register, Khata, and audit views.
- Each file in `routes/` defines an Express router. `server.js` mounts these routers under `/api`, so keep paths inside routers relative to that prefix. Routes should read data through `lib/store.js`, delegate domain work to `lib/`, and return JSON responses.
- `lib/store.js` synchronously reads and writes `data/db.json`, fills missing top-level collections and ID counters, and keeps bounded audit history. There is no separate database layer.
- Order creation is orchestrated in `routes/orders.js`: resolve submitted product IDs into stored line-item snapshots, validate sellable stock and coupon, compute totals, optionally charge Khata, reserve stock, create the order, append an audit entry, and persist the updated object.
- `lib/pricing.js` owns subtotal, discount, tax, and total calculations. It delegates coupon rules to `lib/coupons.js` and HSN/GST selection and CGST/SGST splitting to `lib/tax.js`. Product HSN and price are copied to order line items for later calculations.
- `lib/inventory.js` owns sellable-stock checks and stock changes. Availability is `stock - reserved`; order creation reserves stock and cancellation releases it.
- `lib/ledger.js` owns customer balances, credit-limit checks, and settlements. `lib/orders.js` owns order creation, lookup, filtering, and cancellation.
- `lib/invoice.js` renders printable HTML invoices. `lib/reports.js` builds dashboard and GST reconciliation data.
- `config.js` contains shop details and runtime settings, including coupon definitions and HSN tax slabs. Keep business configuration there instead of duplicating it in routes or UI code.

### Code conventions and business rules

- Follow the existing CommonJS and callback-based style (`require`, `module.exports`, `var`, and function callbacks); there is no transpiler or module bundler.
- Keep HTTP/request handling in routers and reusable business logic in `lib/`. When changing a domain rule, inspect the related route, library, UI caller, and reporting or invoice consumer so the rule is not implemented twice.
- The `POST /api/pricing/preview` endpoint is informational. Order creation must resolve authoritative product data and recalculate and validate totals on the server.
- Monetary calculations generally use local `round2` helpers and two decimal places. Preserve line-level coupon apportionment and post-discount GST behavior in `lib/pricing.js`.
- Order and settlement dates use `DD/MM/YYYY` through `lib/dates.js`. Date-picker values arrive as `YYYY-MM-DD`; use `dates.normalizeDateKey()` where existing date-filtering flows require normalization.
- Frontend code should use the shared `get()` and `post()` XHR helpers in `public/js/app.js`. API handlers return JSON errors in an `{ error: ... }` shape for failed operations.
