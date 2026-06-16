const express = require('express');
const router = express.Router();

const transferController = require('./TransferController');
const billController = require('./BillController');
const tabunganController = require('./TabunganController');
const saldoController = require('./SaldoController');
const { checkInput } = require('../Middleware/Validation');

router.get('/saldo/balance', saldoController.getBalance);
router.post('/saldo/setor', checkInput, saldoController.setorTunai);
router.post('/saldo/tarik', checkInput, saldoController.tarikTunai);
router.get('/saldo/mutasi', saldoController.getMutasi);

router.get('/transfer/check', transferController.checkBalance);
router.post('/transfer/validate', transferController.validateAccount);
router.post('/transfer/execute', checkInput, transferController.executeTransfer);

console.log("BillController:", billController);
router.get('/bill/inquiry/:id', billController.inquiryBill);
router.post('/bill/execute', billController.executePayment);
router.get('/bill/history', billController.getHistory);

router.post('/tabungan', tabunganController.createTabungan);
router.put('/tabungan/deposit/:id', tabunganController.depositTabungan);
router.put('/tabungan/status/:id', tabunganController.checkStatus);
router.delete('/tabungan/:id', tabunganController.deleteTabungan);

module.exports = router;