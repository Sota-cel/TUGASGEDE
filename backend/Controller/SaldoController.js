const db = require('../Config/db');

exports.getBalance = async (req, res) => {
  const { userId } = req.query;

  try {
    const [user] = await db.query('SELECT balance FROM users WHERE id = ?', [userId]);
    res.json(user[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.setorTunai = async (req, res) => {
  const { userId, amount } = req.body;

  try {
    await db.query('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, userId]);
    res.json({ message: "Setor berhasil" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.tarikTunai = async (req, res) => {
  const { userId, amount } = req.body;

  try {
    const [user] = await db.query('SELECT balance FROM users WHERE id = ?', [userId]);

    if (user.length === 0) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    if (user[0].balance < amount) {
      return res.status(400).json({ message: "Saldo tidak mencukupi" });
    }

    await db.query('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, userId]);
    await db.query('INSERT INTO mutations (user_id, type, amount) VALUES (?, "TARIK", ?)', [userId, amount]);

    res.json({ message: "Tarik tunai berhasil" });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getMutasi = async (req, res) => {
  const { userId } = req.query;

  try {
    const [data] = await db.query('SELECT * FROM mutations WHERE user_id = ?', [userId]);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};