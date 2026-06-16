const db = require('../../Config/db');

const getUsers = async () => {
    const [rows] = await db.query('SELECT id, name, balance FROM users');
    return rows;
};

const getSaldo = async ({ userId }) => {
    const [rows] = await db.query('SELECT balance FROM users WHERE id = ?', [userId]);
    if (rows.length === 0) throw new Error('User tidak ditemukan');
    return { balance: rows[0].balance };
};

const getMutasi = async ({ userId }) => {
    const [rows] = await db.query(
        'SELECT * FROM mutations WHERE user_id = ? ORDER BY created_at DESC',
        [userId]
    );
    return rows;
};

const getBills = async ({ userId }) => {
    let query = 'SELECT * FROM bills';
    const params = [];
    if (userId) {
        query += ' WHERE user_id = ?';
        params.push(userId);
    }
    const [rows] = await db.query(query, params);
    return rows;
};

const getTabungan = async ({ userId }) => {
    let query = 'SELECT * FROM savings_plans';
    const params = [];
    if (userId) {
        query += ' WHERE user_id = ?';
        params.push(userId);
    }
    const [rows] = await db.query(query, params);
    return rows;
};

module.exports = { getUsers, getSaldo, getMutasi, getBills, getTabungan };
