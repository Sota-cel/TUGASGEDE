const db = require('../Config/db');

exports.inquiryBill = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query("SELECT * FROM bills WHERE id = ?", [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: "Bill tidak ditemukan" });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.executePayment = async (req, res) => {
  const { billId } = req.body;

  try {
    await db.query("UPDATE bills SET status = 'PAID' WHERE id = ?", [billId]);
    res.json({ message: "Pembayaran berhasil" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getHistory = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM bills ORDER BY id DESC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};