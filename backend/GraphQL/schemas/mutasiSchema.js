const mutasiSchema = `
  type MutasiRekening {
    id: Int
    user_id: Int
    type: String
    amount: Float
    created_at: String
  }
`;

module.exports = mutasiSchema;
