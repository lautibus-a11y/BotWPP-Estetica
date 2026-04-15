async function fetchApi(url, options = {}) {
    try {
        const res = await fetch(url, options);
        return res.json();
    } catch(e) {
        return null;
    }
}

async function loadStatus() {
    const data = await fetchApi('/api/status');
    if (!data) return;
    
    const statusText = document.getElementById('botStatusText');
    const pulseCircle = document.getElementById('pulseCircle');
    
    if (data.isActive) {
        statusText.textContent = 'Estado: RESPONDIENDO';
        statusText.style.color = '#10b981';
        pulseCircle.className = 'pulse-ring';
    } else {
        statusText.textContent = 'Estado: PAUSADO';
        statusText.style.color = '#f59e0b';
        pulseCircle.className = 'pulse-ring paused';
    }
}

async function toggleBot() {
    const data = await fetchApi('/api/toggle-bot', { method: 'POST' });
    if (data) loadStatus();
}

let currentQRStr = '';

async function loadQR() {
    const data = await fetchApi('/api/qr-status');
    if (!data) return;

    const qrContainer = document.getElementById('qrContainer');
    
    if (data.connected) {
        qrContainer.innerHTML = '<div style="color: #10b981; font-size: 4rem;"><ion-icon name="checkmark-circle"></ion-icon></div><h3 style="color: #10b981; margin: 10px 0 0 0;">¡Vinculado Activo!</h3>';
        currentQRStr = '';
    } else if (data.qr) {
        if (data.qr !== currentQRStr) {
            currentQRStr = data.qr;
            qrContainer.innerHTML = '';
            
            const qrTarget = document.createElement('div');
            qrContainer.appendChild(qrTarget);

            new QRCode(qrTarget, {
                text: data.qr,
                width: 180,
                height: 180,
                colorDark : "#0f172a",
                colorLight : "#ffffff",
                correctLevel : QRCode.CorrectLevel.M
            });

            const p = document.createElement('p');
            p.style.cssText = "margin-top:15px; color:#555; font-size:0.85rem; text-align:center;";
            p.textContent = "Abre tu WhatsApp > Dispositivos Vinculados > Vincular un dispositivo";
            qrContainer.appendChild(p);
        }
    } else {
        qrContainer.innerHTML = '<div class="loader"></div><p style="margin-top: 15px; font-weight:400">Iniciando WhatsApp...</p>';
    }
}

async function loadUsers() {
    const data = await fetchApi('/api/users');
    if (!data) return;

    const tbody = document.querySelector('#usersTable tbody');
    tbody.innerHTML = '';

    data.users.slice(0,10).forEach(u => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <strong>${u.name}</strong><br>
                <span style="color:var(--text-muted);font-size:0.8rem">${u.phone.replace('@s.whatsapp.net','')}</span>
            </td>
            <td><span style="background:rgba(255,255,255,0.1);padding:4px 8px;border-radius:6px;font-size:0.8rem">${u.step}</span></td>
            <td>${u.is_human 
                ? '<ion-icon name="person" style="color:#f472b6;font-size:1.2rem"></ion-icon>' 
                : '<ion-icon name="hardware-chip-outline" style="color:#94a3b8;font-size:1.2rem"></ion-icon>'}</td>
        `;
        tbody.appendChild(tr);
    });
}

async function loadBlocked() {
    const data = await fetchApi('/api/blocked');
    if (!data) return;

    const ul = document.getElementById('blockedList');
    ul.innerHTML = '';

    data.blocked.forEach(b => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span><ion-icon name="call-outline"></ion-icon> ${b.phone.replace('@s.whatsapp.net','')}</span>
            <button class="btn-small" onclick="unblockNumber('${b.phone}')"><ion-icon name="trash-outline"></ion-icon></button>
        `;
        ul.appendChild(li);
    });
}

async function blockNumber(e) {
    e.preventDefault();
    const phone = document.getElementById('blockNumber').value;
    const finalPhone = phone.includes('@') ? phone : `${phone}@s.whatsapp.net`;
    const data = await fetchApi('/api/block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: finalPhone })
    });

    if (data && data.success) {
        document.getElementById('blockNumber').value = '';
        loadBlocked();
        loadUsers();
    }
}

async function unblockNumber(phone) {
    const data = await fetchApi('/api/unblock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
    });

    if (data && data.success) {
        loadBlocked();
        loadUsers();
    }
}

// Events
document.getElementById('toggleBotBtn').addEventListener('click', toggleBot);
document.getElementById('refreshUsersBtn').addEventListener('click', loadUsers);
document.getElementById('blockForm').addEventListener('submit', blockNumber);

// Init
window.addEventListener('load', () => {
    loadStatus();
    loadUsers();
    loadBlocked();
    loadQR();

    setInterval(loadQR, 3000);
    setInterval(loadUsers, 10000); // refresh users in background
});
