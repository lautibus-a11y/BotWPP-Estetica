const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { handleMessage } = require('./flow');

let currentQR = '';
let isConnected = false;

async function connectToWhatsApp() {
    console.log('Iniciando cliente...');
    const client = new Client({
        authStrategy: new LocalAuth({ dataPath: './auth' }),
        puppeteer: { args: ['--no-sandbox'] }
    });

    client.on('qr', (qr) => {
        currentQR = qr;
        isConnected = false;
        qrcode.generate(qr, { small: true });
    });

    client.on('ready', () => {
        currentQR = '';
        isConnected = true;
        console.log('🟢 Bot conectado a WhatsApp correctamente');
    });

    client.on('message', async (msg) => {
        if (msg.fromMe) return;
        
        let remoteJid = msg.from; // e.g. 5491112345678@c.us
        
        if (remoteJid.endsWith('@g.us')) return;
        if (remoteJid === 'status@broadcast') return;

        if (remoteJid.endsWith('@c.us') || remoteJid.endsWith('@s.whatsapp.net')) {
            // Normalize ID to work with DB
            remoteJid = remoteJid.replace('@c.us', '@s.whatsapp.net');

            const adaptedMsg = {
                key: { remoteJid },
                message: { conversation: msg.body },
                pushName: msg._data?.notifyName || 'Cliente'
            };

            await handleMessage(client, adaptedMsg);
        }
    });

    client.initialize();
}

function getBotQRInfo() {
    return { qr: currentQR, connected: isConnected };
}

module.exports = { connectToWhatsApp, getBotQRInfo };
