const db = require('../Config/db');

exports.createTabungan = async (req, res) => {
  const { userId, planName, targetAmount } = req.body;

  try {
    const [result] = await db.query(
      `INSERT INTO savings_plans 
       (user_id, plan_name, target_amount, current_amount, status) 
       VALUES (?, ?, ?, 0, "Active")`,
      [userId, planName, targetAmount]
    );

    res.json({
      message: "Tabungan berhasil dibuat",
      planId: result.insertId
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.depositTabungan = async (req, res) => {
  const { id } = req.params;
  const { amount } = req.body;

  try {
    const [rows] = await db.query(
      'SELECT * FROM savings_plans WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Tabungan tidak ditemukan" });
    }

    const tabungan = rows[0];

    if (tabungan.status !== "Active") {
      return res.status(400).json({ message: "Tabungan tidak aktif" });
    }

    await db.query(
      'UPDATE savings_plans SET current_amount = current_amount + ? WHERE id = ?',
      [amount, id]
    );

    const newAmount = parseFloat(tabungan.current_amount) + parseFloat(amount);

    if (newAmount >= tabungan.target_amount) {
      await db.query(
        'UPDATE savings_plans SET status = "Completed" WHERE id = ?',
        [id]
      );
    }

    res.json({
      message: "Deposit berhasil",
      total: newAmount
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.checkStatus = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query(
      'SELECT * FROM savings_plans WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Tabungan tidak ditemukan" });
    }

    res.json({
      id: rows[0].id,
      plan_name: rows[0].plan_name,
      target_amount: rows[0].target_amount,
      current_amount: rows[0].current_amount,
      status: rows[0].status
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteTabungan = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query(
      'SELECT * FROM savings_plans WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Tabungan tidak ditemukan" });
    }
    
    await db.query(
      'DELETE FROM savings_plans WHERE id = ?',
      [id]
    );

    res.json({ message: "Tabungan berhasil dihapus" });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};