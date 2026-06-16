const db = require('../../Config/db');

const transfer = async ({ senderId, recipientId, amount }) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [sender] = await connection.query(
            'SELECT balance FROM users WHERE id = ? FOR UPDATE', [senderId]
        );
        if (sender.length === 0) throw new Error('Pengirim tidak ditemukan');
        if (parseFloat(sender[0].balance) < amount) throw new Error('Saldo tidak mencukupi');

        const [recipient] = await connection.query(
            'SELECT id FROM users WHERE id = ? FOR UPDATE', [recipientId]
        );
        if (recipient.length === 0) throw new Error('Penerima tidak ditemukan');

        await connection.query(
            'UPDATE users SET balance = balance - ? WHERE id = ?', [amount, senderId]
        );
        await connection.query(
            'UPDATE users SET balance = balance + ? WHERE id = ?', [amount, recipientId]
        );
        await connection.query(
            'INSERT INTO mutations (user_id, type, amount) VALUES (?, "TRANSFER_OUT", ?)',
            [senderId, amount]
        );
        await connection.query(
            'INSERT INTO mutations (user_id, type, amount) VALUES (?, "TRANSFER_IN", ?)',
            [recipientId, amount]
        );

        await connection.commit();
        return { message: 'Transfer berhasil', from: senderId, to: recipientId, amount };

    } catch (error) {
        await connection.rollback();
        throw new Error(error.message);
    } finally {
        connection.release();
    }
};

const setorTunai = async ({ userId, amount }) => {
    await db.query('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, userId]);
    await db.query(
        'INSERT INTO mutations (user_id, type, amount) VALUES (?, "SETOR", ?)',
        [userId, amount]
    );
    return { message: 'Setor tunai berhasil' };
};

const tarikTunai = async ({ userId, amount }) => {
    const [user] = await db.query('SELECT balance FROM users WHERE id = ?', [userId]);
    if (user.length === 0) throw new Error('User tidak ditemukan');
    if (parseFloat(user[0].balance) < amount) throw new Error('Saldo tidak mencukupi');

    await db.query('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, userId]);
    await db.query(
        'INSERT INTO mutations (user_id, type, amount) VALUES (?, "TARIK", ?)',
        [userId, amount]
    );
    return { message: 'Tarik tunai berhasil' };
};

const bayarBill = async ({ billId }) => {
    const [rows] = await db.query('SELECT * FROM bills WHERE id = ?', [billId]);
    if (rows.length === 0) throw new Error('Bill tidak ditemukan');
    if (rows[0].status === 'PAID') throw new Error('Tagihan sudah dibayar');

    await db.query("UPDATE bills SET status = 'PAID' WHERE id = ?", [billId]);
    return { message: 'Pembayaran berhasil', billId };
};

const buatTabungan = async ({ userId, planName, targetAmount }) => {
    const [result] = await db.query(
        'INSERT INTO savings_plans (user_id, plan_name, target_amount, current_amount, status) VALUES (?, ?, ?, 0, "Active")',
        [userId, planName, targetAmount]
    );
    return { message: 'Tabungan berhasil dibuat', planId: result.insertId };
};

const depositTabungan = async ({ planId, amount }) => {
    const [rows] = await db.query('SELECT * FROM savings_plans WHERE id = ?', [planId]);
    if (rows.length === 0) throw new Error('Tabungan tidak ditemukan');
    if (rows[0].status !== 'Active') throw new Error('Tabungan tidak aktif');

    await db.query(
        'UPDATE savings_plans SET current_amount = current_amount + ? WHERE id = ?',
        [amount, planId]
    );

    const newAmount = parseFloat(rows[0].current_amount) + parseFloat(amount);
    if (newAmount >= rows[0].target_amount) {
        await db.query("UPDATE savings_plans SET status = 'Completed' WHERE id = ?", [planId]);
    }

    return { message: 'Deposit berhasil', total: newAmount };
};

module.exports = { transfer, setorTunai, tarikTunai, bayarBill, buatTabungan, depositTabungan };
