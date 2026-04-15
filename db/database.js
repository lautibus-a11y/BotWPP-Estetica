const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, '..', 'database.sqlite');
const db = new sqlite3.Database(dbPath);

function initDb() {
    db.serialize(() => {
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            phone TEXT UNIQUE,
            name TEXT,
            step TEXT,
            is_human BOOLEAN DEFAULT 0,
            blocked BOOLEAN DEFAULT 0
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS appointments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            phone TEXT,
            service TEXT,
            date TEXT,
            time TEXT
        )`);

        db.run(`CREATE TABLE IF NOT EXISTS bot_settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            is_active BOOLEAN DEFAULT 1
        )`, () => {
            db.get(`SELECT id FROM bot_settings WHERE id = 1`, (err, row) => {
                if (!row) {
                    db.run(`INSERT INTO bot_settings (id, is_active) VALUES (1, 1)`);
                }
            });
        });
    });
}

// User Helpers
function getUser(phone) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT * FROM users WHERE phone = ?`, [phone], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

function createUser(phone, name) {
    return new Promise((resolve, reject) => {
        db.run(`INSERT INTO users (phone, name, step) VALUES (?, ?, 'menu')`, [phone, name], function (err) {
            if (err) reject(err);
            else resolve(this.lastID);
        });
    });
}

function updateUserStep(phone, step) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE users SET step = ? WHERE phone = ?`, [step, phone], (err) => {
            if (err) reject(err);
            else resolve();
        });
    });
}

function updateUserHumanStatus(phone, is_human) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE users SET is_human = ? WHERE phone = ?`, [is_human ? 1 : 0, phone], (err) => {
            if (err) reject(err);
            else resolve();
        });
    });
}

function checkUserBlocked(phone) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT blocked FROM users WHERE phone = ?`, [phone], (err, row) => {
            if (err) reject(err);
            else resolve(row ? row.blocked === 1 : false);
        });
    });
}

// Settings Helpers
function getBotStatus() {
    return new Promise((resolve, reject) => {
        db.get(`SELECT is_active FROM bot_settings WHERE id = 1`, (err, row) => {
            if (err) reject(err);
            else resolve(row ? row.is_active === 1 : true);
        });
    });
}

function setBotStatus(isActive) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE bot_settings SET is_active = ? WHERE id = 1`, [isActive ? 1 : 0], (err) => {
            if (err) reject(err);
            else resolve();
        });
    });
}

function addBlockedNumber(phone) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT * FROM users WHERE phone = ?`, [phone], (err, row) => {
            if (row) {
                db.run(`UPDATE users SET blocked = 1 WHERE phone = ?`, [phone], err => err ? reject(err) : resolve());
            } else {
                db.run(`INSERT INTO users (phone, blocked, step) VALUES (?, 1, 'menu')`, [phone], err => err ? reject(err) : resolve());
            }
        });
    });
}

function removeBlockedNumber(phone) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE users SET blocked = 0 WHERE phone = ?`, [phone], (err) => {
            if (err) reject(err);
            else resolve();
        });
    });
}

function getBlockedNumbers() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT phone FROM users WHERE blocked = 1`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

function getActiveUsers() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT phone, name, step, is_human, blocked FROM users ORDER BY id DESC`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

// Appointments Helpers
function createAppointment(phone, service, date, time) {
    return new Promise((resolve, reject) => {
        // Check availability
        db.get(`SELECT * FROM appointments WHERE date = ? AND time = ?`, [date, time], (err, row) => {
            if (err) return reject(err);
            if (row) return reject(new Error('Horario ocupado'));
            
            db.run(`INSERT INTO appointments (phone, service, date, time) VALUES (?, ?, ?, ?)`, 
                [phone, service, date, time], function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            });
        });
    });
}

module.exports = {
    initDb,
    getUser,
    createUser,
    updateUserStep,
    updateUserHumanStatus,
    checkUserBlocked,
    getBotStatus,
    setBotStatus,
    addBlockedNumber,
    removeBlockedNumber,
    getBlockedNumbers,
    getActiveUsers,
    createAppointment
};
