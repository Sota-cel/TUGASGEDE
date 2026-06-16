const tabunganSchema = `
  type SavingsPlan {
    id: Int
    user_id: Int
    plan_name: String
    target_amount: Float
    current_amount: Float
    status: String
    created_at: String
  }
`;

module.exports = tabunganSchema;
