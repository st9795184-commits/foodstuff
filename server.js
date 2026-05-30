const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database setup
const db = new sqlite3.Database('./database.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_name TEXT,
        customer_phone TEXT,
        customer_address TEXT,
        items TEXT,
        total_amount INTEGER,
        payment_method TEXT,
        payment_status TEXT DEFAULT 'pending',
        order_status TEXT DEFAULT 'pending',
        order_time DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS reservations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_name TEXT,
        customer_phone TEXT,
        reservation_date TEXT,
        reservation_time TEXT,
        guests INTEGER,
        status TEXT DEFAULT 'pending'
    )`);
});

// API: Place order
app.post('/api/orders', (req, res) => {
    const { customer_name, customer_phone, customer_address, items, total_amount, payment_method } = req.body;
    
    db.run(
        `INSERT INTO orders (customer_name, customer_phone, customer_address, items, total_amount, payment_method) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [customer_name, customer_phone, customer_address, JSON.stringify(items), total_amount, payment_method],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, orderId: this.lastID });
        }
    );
});

// API: Get all orders
app.get('/api/orders', (req, res) => {
    db.all('SELECT * FROM orders ORDER BY order_time DESC', (err, orders) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(orders);
    });
});

// API: Update order status
app.put('/api/orders/:id/status', (req, res) => {
    const { status } = req.body;
    db.run('UPDATE orders SET order_status = ? WHERE id = ?', [status, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// API: Create reservation
app.post('/api/reservations', (req, res) => {
    const { customer_name, customer_phone, reservation_date, reservation_time, guests } = req.body;
    
    db.run(
        `INSERT INTO reservations (customer_name, customer_phone, reservation_date, reservation_time, guests) 
         VALUES (?, ?, ?, ?, ?)`,
        [customer_name, customer_phone, reservation_date, reservation_time, guests],
        function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ success: true, reservationId: this.lastID });
        }
    );
});

// Khalti Payment Initiation (Test Mode - Sandbox)
app.post('/api/khalti-payment', (req, res) => {
    const { amount, orderId, customer_name, customer_phone } = req.body;
    
    res.json({
        success: true,
        payment_url: `https://test-payment.khalti.com/?amount=${amount}&order_id=${orderId}`,
        message: "Redirect to Khalti payment page"
    });
});

// eSewa Payment Initiation (Test Mode)
app.post('/api/esewa-payment', (req, res) => {
    const { amount, orderId } = req.body;
    
    const esewaUrl = `https://rc-epay.esewa.com.np/api/epay/main/v2/form?amount=${amount}&tax_amount=0&total_amount=${amount}&transaction_uuid=${orderId}&product_code=EPAYTEST&product_service_charge=0&product_delivery_charge=0&success_url=http://localhost:3000/payment-success&failure_url=http://localhost:3000/payment-failure`;
    
    res.json({
        success: true,
        payment_url: esewaUrl,
        message: "Redirect to eSewa payment page"
    });
});

app.listen(PORT, () => {
    console.log(`🍜 Foodstuff Restaurant running on http://localhost:${PORT}`);
    console.log(`💳 Payment APIs ready (Khalti + eSewa test mode)`);
});
