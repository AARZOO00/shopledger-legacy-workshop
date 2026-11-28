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

Order creation and settlement endpoints accept JSON request bodies.

## Tests

Run the test suite with Node's built-in test runner:

```sh
node --test
```
