const db = require('../db/database');

const categorias = [
    '💅 1. Uñas',
    '👣 2. Belleza de pies',
    '👁️ 3. Cejas',
    '💫 4. Pestañas - Lifting',
    '🌟 5. Pestañas - Pelo a pelo'
];

const subServicios = {
    1: ['🌸 Esculpidas (Largo 1-2)', '🌸 Esculpidas (Largo 3-4)', '🌸 Esculpidas (Largo 5-6)', '🌸 Soft gel', '🌸 Kapping', '🌸 Semipermanente', '🌸 Nivelación', '💆‍♀️ Mini Spa para manos'],
    2: ['✨ Pedicura rusa completa', '✨ Pedí Express'],
    3: ['✨ Diseño', '✨ Laminado', '✨ Laminado + Tinte', '✨ Diseño con Tinte'],
    4: ['💫 Lifting clásico', '💫 Efecto rímel', '💫 Lifting + Botox', '💫 Lifting + Tinte + Botox', '💫 Coreano + Tinte + Botox'],
    5: ['🌟 Clásicas', '🌟 Híbridas', '🌟 Efecto rímel', '🌟 Cat eye / Foxy eye', '🌟 Efecto húmedo', '🌟 Efecto mojado', '🌟 Volumen bajo', '🌟 Volumen TEC 3D', '🌟 Volumen TEC 4D', '🌟 Volumen medio', '🌟 Volumen alto', '🌟 Mega volumen']
};

const dias = ['📅 1. Lunes', '📅 2. Martes', '📅 3. Miércoles', '📅 4. Jueves', '📅 5. Viernes'];
const horarios = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];

const mainMenuMsg = `¡Hola linda! 💖 *Bienvenida a BellezaByNaomi* ✨

¿En qué te puedo ayudar hoy? *(Escribí un número)*:

📅 *1.* Sacar un Turno
💸 *2.* Ver Servicios y Precios
📍 *3.* Ubicación del Salón
👩‍💻 *4.* Hablar con una asesora`;

// In-memory temp state
const userTempAppointments = {};

async function handleMessage(sock, msg) {
    const phone = msg.key.remoteJid;
    const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').trim();
    
    if (!text) return;

    const isActive = await db.getBotStatus();
    if (!isActive) return;

    const isBlocked = await db.checkUserBlocked(phone);
    if (isBlocked) return;

    let user = await db.getUser(phone);
    if (!user) {
        const name = msg.pushName || 'Cliente';
        await db.createUser(phone, name);
        user = await db.getUser(phone);
    }

    if (text.toLowerCase() === 'menu' || text.toLowerCase() === 'menú') {
        await db.updateUserHumanStatus(phone, false);
        await db.updateUserStep(phone, 'menu');
        user.step = 'menu';
        user.is_human = 0;
        await sendMessage(sock, phone, mainMenuMsg);
        return;
    }

    if (user.is_human) return;

    switch (user.step) {
        case 'menu':
            if (text === '1' || text === '1️⃣') {
                await db.updateUserStep(phone, 'eligiendo_categoria');
                let res = `¡Genial reina! 🥰 Seleccioná la categoría principal:\n\n`;
                categorias.forEach(c => res += `${c}\n`);
                res += `\n_(Escribí el número, o poné *menu* para cancelar)_`;
                await sendMessage(sock, phone, res);

            } else if (text === '2' || text === '2️⃣') {
                await sendMessage(sock, phone, `💅 *NUESTROS SERVICIOS 2026* ✨\n\n*UÑAS 🌸💅*\n• Esculpidas: L1 y 2 $20.000 | L3/4 $24.000 | L5/6 $28.000 (Retiro $3.000)\n• Soft gel: $20.000\n• Kapping: $15.000\n• Semipermanente: $13.000\n• Nivelación: $15.000\n• Mini Spa: $10.000\n\n*BELLEZA DE PIES 🌸✨*\n• Pedicura rusa completa: $14.000\n• Pedí Express: $10.000\n\n*CEJAS 👁️✨*\n• Diseño: $7.000\n• Laminado: $10.000\n• Laminado + Tinte: $15.000\n• Diseño con Tinte: $10.000\n\n*PESTAÑAS LIFTING 💫*\n• Clásico: $10.000 | Rímel: $15.000\n• Con Botox: $13.000\n• Tinte+Botox: $17.000 | Coreano: $18.000\n\n*PESTAÑAS PELO A PELO 🌟*\n• Clásicas / Rímel / Húmedo / Mojado: $20.000\n• Vol. bajo / Medio / TEC 3D: $22.000\n• Híbridas / Cat eye / Foxy / TEC 4D: $24.000\n• Vol. alto: $25.000 | Mega: $30.000\n\n_(Retiro de pestañas $5.000 | Deco $3.000)_\n\nEscribí *menu* para volver. 💕`);
            } else if (text === '3' || text === '3️⃣') {
                await sendMessage(sock, phone, `📍 *Nuestra Ubicación:* 🏡\n\nAv. Siempre Viva 123, Ciudad.\n\n📍 Google Maps: https://maps.app.goo.gl/ejemplo\n\nEscribí *menu* para volver al inicio. ✨`);
            } else if (text === '4' || text === '4️⃣') {
                await db.updateUserHumanStatus(phone, true);
                await sendMessage(sock, phone, `👩🏻‍💻 ¡Dale! Tomá asiento virtual que en un ratito te contesta una de las chicas en persona. ¡Mil gracias por elegirnos! 💕`);
            } else {
                await sendMessage(sock, phone, mainMenuMsg);
            }
            break;

        case 'eligiendo_categoria':
            const optCat = parseInt(text);
            if (optCat >= 1 && optCat <= categorias.length) {
                userTempAppointments[phone] = { categoriaId: optCat };
                await db.updateUserStep(phone, 'eligiendo_subservicio');
                
                let res = `¡Excelente! Escogiste ${categorias[optCat - 1].split(' ').slice(1).join(' ')}. 💅\nElegí el servicio específico:\n\n`;
                subServicios[optCat].forEach((s, i) => res += `*${i + 1}.* ${s}\n`);
                res += `\n_(Escribí el número, o mandá *menu* para volver)_`;
                await sendMessage(sock, phone, res);
            } else {
                await sendMessage(sock, phone, `⚠️ Porfa linda, elegí un número válido de la lista.\nEscribí *menu* para volver al inicio.`);
            }
            break;
            
        case 'eligiendo_subservicio':
            const optSub = parseInt(text);
            const userApptCat = userTempAppointments[phone];
            
            if (userApptCat && optSub >= 1 && optSub <= subServicios[userApptCat.categoriaId].length) {
                userTempAppointments[phone].service = subServicios[userApptCat.categoriaId][optSub - 1].replace(/^[✨💫🌟🌸💆‍♀️]+\s*/, ''); // Remove emojis from db save
                await db.updateUserStep(phone, 'eligiendo_dia');
                
                let res = `¡Reina, gran elección! Vas a hacerte *${userTempAppointments[phone].service}*.\n\n¿Qué día andas buscando?\n\n`;
                dias.forEach(d => res += `${d}\n`);
                await sendMessage(sock, phone, res);
            } else {
                await sendMessage(sock, phone, `⚠️ Cuidá de elegir un número de esa listita, hermosa.\nEscribí *menu* para reiniciar. 🙏`);
            }
            break;

        case 'eligiendo_dia':
            const optDay = parseInt(text);
            if (optDay >= 1 && optDay <= dias.length) {
                userTempAppointments[phone].date = dias[optDay - 1].replace(/^[📅]+\s*\d+\.\s*/, '');
                await db.updateUserStep(phone, 'eligiendo_horario');
                
                let res = `Me encanta para el *${userTempAppointments[phone].date}*. 🥰\n\n¿A qué hora pasás por el salón?\n_Escribí la hora directamente (Ej: 14, 16, 17 o 09)_:\n\n`;
                horarios.forEach(h => res += `⏰ ${h}\n`);
                await sendMessage(sock, phone, res);
            } else {
                await sendMessage(sock, phone, `⚠️ Elegí el número del lado del día porfa. 🙏\nEscribí *menu* para reiniciar.`);
            }
            break;

        case 'eligiendo_horario':
            const cleanText = text.toLowerCase().replace(/hs|h|\s/g, '');
            const isJustNumber = /^\d{1,2}$/.test(cleanText);
            
            let matchedHour = null;
            if (isJustNumber) {
                const hourNum = parseInt(cleanText);
                const formatHour = hourNum < 10 ? `0${hourNum}:00` : `${hourNum}:00`;
                if (horarios.includes(formatHour)) matchedHour = formatHour;
            } else {
                const hasMatch = horarios.find(h => cleanText.includes(h.replace(':', '')));
                if (hasMatch) matchedHour = hasMatch;
            }

            if (matchedHour) {
                userTempAppointments[phone].time = matchedHour;
                await db.updateUserStep(phone, 'confirmando');
                
                const appt = userTempAppointments[phone];
                await sendMessage(sock, phone, `¡Ya casi estamos reina! 💖\nPor favor confirmame que todo esté correcto:\n\n✨ *Servicio:* ${appt.service}\n📅 *Día:* ${appt.date}\n⏰ *Hora:* ${appt.time}\n\n✅ *1.* ¡Sí, Confirmar turno!\n❌ *2.* Cancelar`);
            } else {
                await sendMessage(sock, phone, `⚠️ Uy, ese horario no lo tenemos. Podés elegir entre: 09, 10, 11, 14, 15, 16 o 17. 🙏\nEscribí *menu* para volver a empezar.`);
            }
            break;

        case 'confirmando':
            if (text === '1') {
                const appt = userTempAppointments[phone];
                try {
                    await db.createAppointment(phone, appt.service, appt.date, appt.time);
                    await db.updateUserStep(phone, 'menu');
                    delete userTempAppointments[phone];
                    await sendMessage(sock, phone, `🎉 **¡Tú turno fue agendado con éxito!** Te esperamos en el salón para dejarte divina. 💕\n\nCualquier cosita, escribí *menu* de nuevo.`);
                } catch (e) {
                    await sendMessage(sock, phone, `Uy, justo me acaban de sacar ese horario 😔. Escribí *menu* para volver a empezar y buscamos otro lugarcito.`);
                    await db.updateUserStep(phone, 'menu');
                    delete userTempAppointments[phone];
                }
            } else if (text === '2') {
                await db.updateUserStep(phone, 'menu');
                delete userTempAppointments[phone];
                await sendMessage(sock, phone, `¡No hay problema! Turno cancelado.\nEscribí *menu* cuando quieras volver a intentarlo. ✨`);
            } else {
                await sendMessage(sock, phone, `Porfa, escribí *1* para confirmar o *2* para cancelar. 🥺`);
            }
            break;

        default:
            await db.updateUserStep(phone, 'menu');
            await sendMessage(sock, phone, mainMenuMsg);
            break;
    }
}

async function sendMessage(sock, phone, text) {
    const sendId = phone.replace('@s.whatsapp.net', '@c.us');
    await sock.sendMessage(sendId, text);
}

module.exports = { handleMessage };
