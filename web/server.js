const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('../db/database');
const { getBotQRInfo } = require('../bot/wpp');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Admin API
app.get('/api/qr-status', (req, res) => {
    try {
        res.json(getBotQRInfo());
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/status', async (req, res) => {
    try {
        const isActive = await db.getBotStatus();
        res.json({ isActive });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/toggle-bot', async (req, res) => {
    try {
        const isActive = await db.getBotStatus();
        await db.setBotStatus(!isActive);
        res.json({ isActive: !isActive });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/blocked', async (req, res) => {
    try {
        const blocked = await db.getBlockedNumbers();
        res.json({ blocked });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/block', async (req, res) => {
    try {
        const { phone } = req.body;
        if (!phone) return res.status(400).json({ error: 'Teléfono requerido' });
        await db.addBlockedNumber(phone);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/unblock', async (req, res) => {
    try {
        const { phone } = req.body;
        if (!phone) return res.status(400).json({ error: 'Teléfono requerido' });
        await db.removeBlockedNumber(phone);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/users', async (req, res) => {
    try {
        const users = await db.getActiveUsers();
        res.json({ users });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(3000, () => {
    console.log('✅ Web Admin running on http://localhost:3000');
});

module.exports = app;
