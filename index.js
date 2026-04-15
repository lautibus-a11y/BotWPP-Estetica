const { connectToWhatsApp } = require('./bot/wpp');
const { initDb } = require('./db/database');
const webServer = require('./web/server');

async function start() {
    console.log('Iniciando sistema BellezaByNaomi...');
    
    // 1. Iniciar Base de Datos
    initDb();
    console.log('✅ Base de datos inicializada');

    // 2. Iniciar Web Server ya requiere y lanza en ./web/server
    
    // 3. Conectar a WhatsApp
    await connectToWhatsApp();
}

start();
