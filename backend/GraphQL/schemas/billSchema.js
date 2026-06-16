const billSchema = `
  type Bill {
    id: Int
    user_id: Int
    bill_name: String
    amount: Float
    status: String
  }
`;

module.exports = billSchema;
