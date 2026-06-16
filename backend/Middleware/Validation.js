exports.checkInput = (req, res, next) => {
    const { amount } = req.body;

    if (amount === undefined || isNaN(amount) || Number(amount) <= 0) {
        return res.status(400).json({ 
            message: "Nominal harus angka dan lebih besar dari 0" 
        });
    }

    next();
};

exports.logger = (req, res, next) => {
    console.log(`[${new Date().toLocaleString()}] ${req.method} ${req.url}`);
    next();
};