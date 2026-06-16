# 🏦 M-Banking IAEBay — GraphQL + Docker

Aplikasi M-Banking terintegrasi end-to-end yang dibangun menggunakan **GraphQL API**, **Express.js**, **MySQL**, dan **Docker**.

---

## 📐 Arsitektur Sistem

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                     │
│               client/index.html  — GraphQL HTTP Client      │
└───────────────────────────┬─────────────────────────────────┘
                            │ HTTP (port 3000)
┌───────────────────────────▼─────────────────────────────────┐
│               BACKEND (Node.js + Express)                   │
│                                                             │
│   ┌─────────────────┐    ┌────────────────────────────┐    │
│   │  REST API        │    │  GraphQL API               │    │
│   │  /api/*          │    │  /graphql (+ Playground)   │    │
│   └────────┬────────┘    └───────────┬────────────────┘    │
│            │                         │                      │
│   ┌────────▼─────────────────────────▼────────────────┐    │
│   │           Config/db.js  (MySQL2 Pool)             │    │
│   └───────────────────────┬───────────────────────────┘    │
└───────────────────────────┼─────────────────────────────────┘
                            │ (port 3306 internal)
┌───────────────────────────▼─────────────────────────────────┐
│              DATABASE (MySQL 8.0)                           │
│   tables: users · mutations · bills · savings_plans         │
└─────────────────────────────────────────────────────────────┘
```

---

## 🗂 Struktur Folder

```
TUGASBESAR/
├── backend/
│   ├── app.js                      ← Entry point (REST + GraphQL)
│   ├── package.json
│   ├── Dockerfile
│   ├── .env
│   ├── utsiaebay.sql               ← Skema + seed database
│   ├── Config/
│   │   └── db.js                   ← Koneksi MySQL pool
│   ├── Controller/                 ← REST Controllers
│   │   ├── Routes.js
│   │   ├── SaldoController.js
│   │   ├── TransferController.js
│   │   ├── BillController.js
│   │   └── TabunganController.js
│   ├── Middleware/
│   │   └── Validation.js
│   └── GraphQL/
│       ├── schemas/
│       │   ├── index.js            ← Schema gabungan (buildSchema)
│       │   ├── userSchema.js
│       │   ├── mutasiSchema.js
│       │   ├── billSchema.js
│       │   └── tabunganSchema.js
│       └── resolvers/
│           ├── index.js            ← rootValue gabungan
│           ├── queryResolver.js    ← Semua Query
│           └── mutationResolver.js ← Semua Mutation
├── client/
│   └── index.html                  ← Frontend HTML (GraphQL Client)
└── docker-compose.yml
```

---

## 🗃 ERD / Schema Type

### Database Tables

| Tabel | Kolom Utama |
|---|---|
| `users` | `id`, `name`, `balance` |
| `mutations` | `id`, `user_id`, `type`, `amount`, `created_at` |
| `bills` | `id`, `user_id`, `bill_name`, `amount`, `status` |
| `savings_plans` | `id`, `user_id`, `plan_name`, `target_amount`, `current_amount`, `status`, `created_at` |

### GraphQL Schema Types

```graphql
type User           { id, name, balance }
type Mutation       { id, user_id, type, amount, created_at }
type Bill           { id, user_id, bill_name, amount, status }
type SavingsPlan    { id, user_id, plan_name, target_amount, current_amount, status, created_at }
```

### GraphQL Query (5 query)

```graphql
getUsers                          → [User]
getSaldo(userId: Int!)            → SaldoResult
getMutasi(userId: Int!)           → [Mutation]
getBills(userId: Int)             → [Bill]
getTabungan(userId: Int)          → [SavingsPlan]
```

### GraphQL Mutation (6 mutation)

```graphql
transfer(senderId, recipientId, amount)        → TransferResult
setorTunai(userId, amount)                     → GenericResult
tarikTunai(userId, amount)                     → GenericResult
bayarBill(billId)                              → BillPayResult
buatTabungan(userId, planName, targetAmount)   → TabunganResult
depositTabungan(planId, amount)                → TabunganResult
```

---

## 🚀 Instalasi & Menjalankan

### Prasyarat
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) sudah terpasang dan berjalan

### Langkah

```bash
# 1. Masuk ke folder project
cd TUGASBESAR

# 2. Build dan jalankan semua container
docker-compose up --build

# 3. Tunggu hingga muncul log:
#    REST API M-Banking jalan di port 3000
#    GraphQL Playground tersedia di http://localhost:3000/graphql
```

### Akses Aplikasi

| URL | Keterangan |
|---|---|
| `http://localhost:3000` | Health check |
| `http://localhost:3000/graphql` | GraphQL Playground (testing via browser) |
| `http://localhost:3000/api/...` | REST API endpoints |
| Buka `client/index.html` di browser | Frontend HTML client |

### Matikan Container

```bash
docker-compose down          # hentikan container
docker-compose down -v       # hentikan + hapus volume database
```

---

## 🧪 Contoh Query & Mutation (GraphQL Playground)

### Query — Ambil semua user

```graphql
{
  getUsers {
    id
    name
    balance
  }
}
```

### Query — Cek saldo

```graphql
{
  getSaldo(userId: 1) {
    balance
  }
}
```

### Query — Riwayat mutasi

```graphql
{
  getMutasi(userId: 1) {
    id
    type
    amount
    created_at
  }
}
```

### Mutation — Transfer

```graphql
mutation {
  transfer(senderId: 1, recipientId: 2, amount: 100000) {
    message
    from
    to
    amount
  }
}
```

### Mutation — Setor Tunai

```graphql
mutation {
  setorTunai(userId: 1, amount: 500000) {
    message
  }
}
```

### Mutation — Bayar Tagihan

```graphql
mutation {
  bayarBill(billId: 1) {
    message
    billId
  }
}
```

### Mutation — Buat Tabungan

```graphql
mutation {
  buatTabungan(userId: 1, planName: "Beli Laptop", targetAmount: 8000000) {
    message
    planId
  }
}
```

### Mutation — Deposit Tabungan

```graphql
mutation {
  depositTabungan(planId: 1, amount: 500000) {
    message
    total
  }
}
```

---

## 🌐 REST API Endpoints

| Method | URL | Keterangan |
|---|---|---|
| GET | `/api/saldo/balance?userId=1` | Cek saldo |
| POST | `/api/saldo/setor` | Setor tunai |
| POST | `/api/saldo/tarik` | Tarik tunai |
| GET | `/api/saldo/mutasi?userId=1` | Riwayat mutasi |
| GET | `/api/transfer/check?userId=1` | Cek saldo transfer |
| POST | `/api/transfer/validate` | Validasi rekening |
| POST | `/api/transfer/execute` | Eksekusi transfer |
| GET | `/api/bill/inquiry/:id` | Inquiry tagihan |
| POST | `/api/bill/execute` | Bayar tagihan |
| GET | `/api/bill/history` | Riwayat tagihan |
| POST | `/api/tabungan` | Buat tabungan |
| PUT | `/api/tabungan/deposit/:id` | Deposit tabungan |
| PUT | `/api/tabungan/status/:id` | Cek status tabungan |
| DELETE | `/api/tabungan/:id` | Hapus tabungan |

---

## 👥 Tim Pengembang

| Nama | NIM | Kontribusi |
|---|---|---|
| _Panji Nugroho_ | _(isi NIM)_ | GraphQL Schema & Resolver |
| _Nabeel Ghifari_ | _(isi NIM)_ | Docker & Database Setup |
| _Fadlan Kevio_ | _(isi NIM)_ | REST API & Middleware |
| _Agmar Fransiscus_ | _(isi NIM)_ | Frontend HTML Client |
