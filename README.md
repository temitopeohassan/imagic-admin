# imagic-admin

The studio's admin app for iMagic Studio. React + Vite; all data comes from
[imagic-backend](https://github.com/temitopeohassan/imagic-backend)'s `/api/admin` routes.

| Page | What you can do |
| --- | --- |
| Overview | New quote requests, active projects, outstanding/overdue/paid-this-month, latest client messages |
| Quote requests | Requests from the website form: set status (new, contacted, won, archived), keep notes, turn one into a client |
| Clients | Create and edit clients, pick their client type, add logins and send or resend invites |
| Projects | Create a project from a service's template, edit stages and tasks (status, due date, hidden from client, order), post messages that email the client |
| Invoices | Draft invoices in NGN or USD with line items, send them (emails the client and lets them pay with Paystack), send reminders, record bank-transfer payments, void |
| Services & types | Edit each service's stage/task template used for new projects, and which services each client type gets |

## Setup

```bash
npm install
npm run dev        # http://localhost:5174, forwards /api to the backend
```

Create the admin account once, from `imagic-backend`:

```bash
npm run create-admin -- --email you@imagicstudio.co --name "Your Name"
```

It emails a link to set your password (printed in the backend's console when Gmail isn't set up).

## Production

```bash
VITE_API_URL=https://api.imagicstudio.co npm run build   # outputs dist/
```

- Serve `dist/` as a single-page app (unknown paths return `index.html`).
- In the backend, add this app's URL to `CORS_ORIGINS` and set `ADMIN_APP_URL` to it.
- Host it on a subdomain of the same site as the API (for example `admin.imagicstudio.co`).
- Admin sessions use their own cookie, so you can be signed in to the admin and a client
  dashboard in the same browser.
