# Flavor Catalog

A catalog-only website with a public browsing interface and a protected admin dashboard. It does not include cart, checkout, ordering, or payment features.

## Setup
1. Copy `.env.example` to `.env`.
2. Set your MongoDB URI, a long random `SESSION_SECRET`, and a strong `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Never share `.env`.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:3000` for the public catalog and `http://localhost:3000/admin/login` for admin sign-in.

On first startup, the app creates the initial admin account from the `.env` values if that email does not already exist. Change the bootstrap password after setup. Admins can create editor/admin accounts under User management. Editors can manage products but cannot manage team accounts.

For public deployment, use HTTPS, set `NODE_ENV=production`, use a strong unique session secret, restrict MongoDB network access, and add CSRF protection and audit logging before production use.
