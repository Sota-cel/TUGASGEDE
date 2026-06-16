const { buildSchema } = require('graphql');

const userSchema     = require('./userSchema');
const mutasiSchema   = require('./mutasiSchema');
const billSchema     = require('./billSchema');
const tabunganSchema = require('./tabunganSchema');

const schema = buildSchema(`
  ${userSchema}
  ${mutasiSchema}
  ${billSchema}
  ${tabunganSchema}

  # ── Result types ─────────────────────────────────────────
  type TransferResult {
    message: String
    from: Int
    to: Int
    amount: Float
  }

  type GenericResult {
    message: String
  }

  type SaldoResult {
    balance: Float
  }

  type TabunganResult {
    message: String
    planId: Int
    total: Float
  }

  type BillPayResult {
    message: String
    billId: Int
  }

  # ── Query (minimal 1) ────────────────────────────────────
  type Query {
    getUsers: [User]
    getSaldo(userId: Int!): SaldoResult
    getMutasi(userId: Int!): [MutasiRekening]
    getBills(userId: Int): [Bill]
    getTabungan(userId: Int): [SavingsPlan]
  }

  # ── Mutation (minimal 2) ─────────────────────────────────
  type Mutation {
    transfer(senderId: Int!, recipientId: Int!, amount: Float!): TransferResult
    setorTunai(userId: Int!, amount: Float!): GenericResult
    tarikTunai(userId: Int!, amount: Float!): GenericResult
    bayarBill(billId: Int!): BillPayResult
    buatTabungan(userId: Int!, planName: String!, targetAmount: Float!): TabunganResult
    depositTabungan(planId: Int!, amount: Float!): TabunganResult
  }
`);

module.exports = schema;
