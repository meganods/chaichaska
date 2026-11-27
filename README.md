# Chai Chaska — Full-Stack Café & Ordering Platform

**Har Sip Mein Chaska ♡ | Fresh • Healthy • Hygienic**

A full-stack web application for **Chai Chaska** (TF-57, 3rd Floor, Gaur City Centre, Greater Noida West, Uttar Pradesh) built with a separate React + Vite frontend, a Node.js + Express REST API backend, and **Firebase Cloud Firestore** as the database.

---

## Architecture & Project Structure

```text
chai-chaska/
  client/                    # React.js + Vite frontend
    public/images/           # Brand seal, menu poster & category illustrations
    src/
      components/            # Navbar, Footer, ProductCard, CartDrawer, ProtectedRoute
      data/                  # Static brand metadata & gallery items
      pages/                 # Home, Menu, About, Gallery, Contact, Checkout, Admin
      services/              # API client, Cart context, Auth context
      styles/                # Vintage brown, cream & amber design system CSS
    .env.example
    package.json
  server/                    # Node.js + Express backend
    src/
      config/                # Environment loader & Firebase Admin SDK setup
      controllers/           # Public & Admin REST controllers
      middleware/            # JWT auth, rate limiting, multer image upload, errors
      models/                # Firestore data access & transactional order creation
      routes/                # /api and /api/admin route definitions
      services/              # Menu, Order, and Admin business logic
      utils/                 # Validators, WhatsApp summary builder, DB init & seed
    tests/                   # Automated API & business-logic integration tests
    uploads/products/        # Uploaded product images
    .env.example
    package.json
  firebase.json
  firestore.rules
  .gitignore
  README.md
```

---

## Storage Modes (Local Storage & Firebase Firestore)

The backend supports **two seamless storage modes** via `DB_MODE` in `server/.env`:
1. **`DB_MODE=local`** (or `auto` without Firebase keys) — Persists all collections (`admins`, `categories`, `products`, `orders`, `order_items`, `contact_submissions`, `revoked_tokens`) locally in `server/data/db.json` so you can run the full stack immediately with zero cloud setup.
2. **`DB_MODE=firebase`** (or `auto` with credentials) — Connects directly to **Firebase Cloud Firestore** via `firebase-admin`.

### Switching to Firebase Cloud Firestore

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Cloud Firestore** in Native mode.
3. Generate a Service Account key:
   - Go to **Project Settings → Service Accounts → Generate new private key**.
   - Save the downloaded JSON file as `server/serviceAccountKey.json` (this file is gitignored), **OR** copy `project_id`, `client_email`, and `private_key` into `server/.env`.
4. (Optional for local offline dev) Set `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` in `server/.env` and run `firebase emulators:start --only firestore`.

### Firestore Collections
- `admins` — hashed staff credentials (`bcrypt`) & roles
- `categories` — menu categories with display order and kitchen notes
- `products` — menu items linked by `category_id`, server-authoritative `price`, `is_available`, `image_url`
- `orders` — customer orders with unique `order_reference` (`CC-YYYYMMDD-XXXX`), `subtotal`, `total_amount`, `status`
- `order_items` — transactional line-item snapshots (`order_id`, `product_id`, `unit_price`, `quantity`, `line_total`)
- `contact_submissions` — messages submitted via the Contact page
- `revoked_tokens` — logged-out JWT IDs (`jti`)

---

## Installation & Running Locally

### 1. Backend Setup (`server/`)

```bash
cd server
npm install
cp .env.example .env
# Add your Firebase serviceAccountKey.json or fill FIREBASE_* variables in .env
npm run db:setup
npm run dev
```

The API runs on `http://localhost:5000`.

### 2. Frontend Setup (`client/`)

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

The frontend runs on `http://localhost:5173`.

---

## API Endpoints

### Public Endpoints
- `GET /api/health` — Server & Firebase Firestore connectivity check
- `GET /api/categories` — Active menu categories
- `GET /api/products` — Available products (`?category=`, `?search=`, `?featured=`)
- `GET /api/products/:id` — Single product details
- `GET /api/menu` — Full categorized menu sections
- `POST /api/orders` — Transactional order creation with server-side price calculation and WhatsApp pre-filled link (`+91 9667623123`)
- `POST /api/contact` — Submit customer contact inquiry

### Protected Admin Endpoints (`Authorization: Bearer <token>`)
- `POST /api/admin/login` — Authenticate admin and issue JWT
- `POST /api/admin/logout` — Revoke active JWT
- `GET /api/admin/me` — Verify current admin session
- `GET /api/admin/dashboard` — Order KPIs, revenue, and recent orders
- `GET /api/admin/orders` — List/filter all orders with line items
- `PATCH /api/admin/orders/:id/status` — Update order status
- `GET /api/admin/products` — List all products (including unavailable)
- `POST /api/admin/products` — Create product (supports `multipart/form-data` image upload)
- `PUT /api/admin/products/:id` — Update product details, price, availability, or image
- `DELETE /api/admin/products/:id` — Delete product
- `GET /api/admin/categories` — List all categories
- `POST /api/admin/categories` — Create category
- `PUT /api/admin/categories/:id` — Update category
- `DELETE /api/admin/categories/:id` — Delete empty category
- `GET /api/admin/contacts` — List customer contact submissions
- `PATCH /api/admin/contacts/:id/status` — Update contact message status

---

## Testing

Run backend API & database integration tests:
```bash
cd server
npm test
```

Build and verify the frontend production bundle:
```bash
cd client
npm run build
```
