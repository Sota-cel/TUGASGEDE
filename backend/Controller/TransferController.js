const db = require('../Config/db');

exports.checkBalance = async (req, res) => {
  const { userId } = req.query;

  try {
    const [rows] = await db.query(
      'SELECT id, balance FROM users WHERE id = ?',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    res.json({
      userId: rows[0].id,
      balance: rows[0].balance
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.validateAccount = async (req, res) => {
  const { recipientId } = req.body;

  try {
    const [rows] = await db.query(
      'SELECT id FROM users WHERE id = ?',
      [recipientId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Rekening tujuan tidak ditemukan" });
    }

    res.json({
      message: "Rekening valid",
      recipientId: rows[0].id
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.executeTransfer = async (req, res) => {
  const { senderId, recipientId, amount } = req.body;
  const transferAmount = parseFloat(amount);

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [sender] = await connection.query(
      'SELECT balance FROM users WHERE id = ? FOR UPDATE',
      [senderId]
    );

    if (sender.length === 0) {
      throw new Error("Pengirim tidak ditemukan");
    }

    if (parseFloat(sender[0].balance) < transferAmount) {
      throw new Error("Saldo tidak mencukupi");
    }

    const [recipient] = await connection.query(
      'SELECT id FROM users WHERE id = ? FOR UPDATE',
      [recipientId]
    );

    if (recipient.length === 0) {
      throw new Error("Penerima tidak ditemukan");
    }

    await connection.query(
      'UPDATE users SET balance = balance - ? WHERE id = ?',
      [transferAmount, senderId]
    );

    await connection.query(
      'UPDATE users SET balance = balance + ? WHERE id = ?',
      [transferAmount, recipientId]
    );

    await connection.query(
      'INSERT INTO mutations (user_id, type, amount) VALUES (?, "TRANSFER_OUT", ?)',
      [senderId, transferAmount]
    );

    await connection.query(
      'INSERT INTO mutations (user_id, type, amount) VALUES (?, "TRANSFER_IN", ?)',
      [recipientId, transferAmount]
    );

    await connection.commit();

    res.json({
      message: "Transfer berhasil",
      from: senderId,
      to: recipientId,
      amount: transferAmount
    });

  } catch (error) {
    await connection.rollback();
    res.status(400).json({ error: error.message });

  } finally {
    connection.release();
  }
};