const SB_URL = ["https://xhlmxpgurbeamtfyvmbc", "supabase.co"].join(".");
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhobG14cGd1cmJlYW10Znl2bWJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4OTg2MTgsImV4cCI6MjExMjQ3NDYxOH0.t6618V3m7PvqmTOMHItPZIBd37tCMvEfHItzcQ2GaAc";
const EJ_URL = ["https://api", "emailjs.com", "api/v1.0/email/send"].join("/");
const EJ_KEY = "bPhnl3PZqIoNpZ0qL", EJ_SRV = "service_fwvmzps", EJ_TPL = "template_qmdgnpi";

let masterInfo = { master: 'Света (сертифицированный лэшмейкер)', address: 'ул. Будённого, д. 67, кв.', phone: '+7 (961) 440-21-37' };
let prices = [{ id: 1, name: 'Наращивание', price: '-₽' }, { id: 2, name: 'Ламинирование', price: '-₽' }, { id: 3, name: 'Коррекция', price: '-₽' }, { id: 4, name: 'Окрашивание', price: '-₽' }];
let slots = [];
let reviews = [];
let selId = null;

try {
    const c = JSON.parse(localStorage.getItem('lash_cache_v3'));
    if (c?.masterInfo) { masterInfo = c.masterInfo; prices = c.prices || prices; slots = c.slots || slots; reviews = c.reviews || reviews; }
} catch (e) {}

const saveCache = () => localStorage.setItem('lash_cache_v3', JSON.stringify({ masterInfo, prices, slots, reviews }));

async function loadData() {
    try {
        const res = await fetch(`${SB_URL}/rest/v1/lash_data?id=eq.1&select=content`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
        if (!res.ok) return;
        const d = (await res.json())[0]?.content;
        if (d?.masterInfo) {
            masterInfo = d.masterInfo; prices = d.prices || []; slots = d.slots || []; reviews = d.reviews || [];
            saveCache(); renderAll();
            if (document.getElementById('admin-panel').style.display === 'block') renderAdmin();
        } else { await saveData(); }
    } catch (e) {}
}

async function saveData() {
    saveCache(); renderAll();
    try {
        const res = await fetch(`${SB_URL}/rest/v1/lash_data?id=eq.1`, {
            method: 'PATCH',
            headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: { masterInfo, prices, slots, reviews } })
        });
        if (!res.ok) alert('Ошибка базы: ' + res.status);
    } catch (e) { alert('Ошибка сети'); }
}

function renderAll() {
    document.getElementById('about-block').innerHTML = `<strong>Мастер:</strong> ${masterInfo.master}<br><strong>Где проходит:</strong> ${masterInfo.address}<br><strong>Телефон / WhatsApp:</strong> ${masterInfo.phone}`;
    document.getElementById('price-list-container').innerHTML = prices.map(p => `<div class="price-item"><span>${p.name}</span> <strong>${p.price}</strong></div>`).join('');

    const sEl = document.getElementById('slots-container'); sEl.innerHTML = '';
    slots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    slots.forEach(s => {
        const div = document.createElement('div');
        div.className = 'slot' + (s.client ? ' booked' : '');
        div.innerHTML = `<strong>${s.date}</strong><br>${s.time}<br><small>${s.client ? 'Занято' : 'Свободно'}</small>`;
        if (!s.client) div.onclick = () => { selId = s.id; document.getElementById('selected-slot-text').textContent = `${s.date} в ${s.time}`; document.getElementById('booking-modal').style.display = 'block'; };
        sEl.appendChild(div);
    });

    const rEl = document.getElementById('reviews-container');
    rEl.innerHTML = reviews.length ? '' : '<p style="text-align:center;color:#888">Пока нет отзывов.</p>';
    reviews.forEach(r => {
        const card = document.createElement('div'); card.className = 'review-card';
        card.innerHTML = `<div class="review-header"><strong></strong><span class="review-date"></span></div><div class="rev-txt"></div>`;
        card.querySelector('strong').textContent = r.name; card.querySelector('.review-date').textContent = r.date; card.querySelector('.rev-txt').textContent = r.text;
        rEl.appendChild(card);
    });
}

const closeModal = () => document.getElementById('booking-modal').style.display = 'none';
const closeAdmin = () => document.getElementById('admin-panel').style.display = 'none';

async function confirmBooking() {
    const name = document.getElementById('client-name').value.trim(), phone = document.getElementById('client-phone').value.trim();
    if (!name || !phone) return alert('Заполните имя и телефон!');
    await loadData();
    const s = slots.find(x => x.id === selId);
    if (!s || s.client) { alert('Это время уже заняли!'); return closeModal(); }
    s.client = `${name} (${phone})`;
    await saveData();
    fetch(EJ_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ service_id: EJ_SRV, template_id: EJ_TPL, user_id: EJ_KEY, template_params: { date: s.date, time: s.time, name, phone } }) }).catch(() => {});
    alert('Вы успешно записаны!');
    document.getElementById('client-name').value = ''; document.getElementById('client-phone').value = ''; closeModal();
}

async function addReview() {
    const name = document.getElementById('review-name').value.trim(), text = document.getElementById('review-text').value.trim();
    if (!name || !text) return alert('Укажите имя и текст отзыва!');
    await loadData();
    reviews.unshift({ id: Date.now(), name, date: new Date().toLocaleDateString('ru-RU'), text });
    await saveData();
    document.getElementById('review-name').value = ''; document.getElementById('review-text').value = ''; alert('Спасибо за отзыв!');
}

let clicks = 0, timer = null;
document.getElementById('secret-btn').addEventListener('click', () => {
    clicks++; clearTimeout(timer);
    if (clicks === 3) {
        clicks = 0;
        if (prompt('Пароль:') === '2846') { document.getElementById('admin-panel').style.display = 'block'; renderAdmin(); }
    }
    timer = setTimeout(() => { clicks = 0; }, 1000);
});

function renderAdmin() {
    document.getElementById('edit-master').value = masterInfo.master; document.getElementById('edit-address').value = masterInfo.address; document.getElementById('edit-phone').value = masterInfo.phone;
    document.getElementById('admin-prices-list').innerHTML = prices.map(p => `<div class="admin-row"><div><b>${p.name}</b> — ${p.price}</div><div><button class="btn-edit" onclick="editPrice(${p.id})">Изм.</button> <button class="btn-del" onclick="delItem('prices',${p.id})">Х</button></div></div>`).join('');
    document.getElementById('admin-slots-list').innerHTML = slots.map(s => `<div class="admin-row"><div><b>${s.date} ${s.time}</b><br><span style="color:${s.client ? 'green' : 'gray'}">${s.client || 'Свободно'}</span></div><div><button class="btn-edit" onclick="editSlotTime(${s.id})">Время</button> <button class="btn-edit" onclick="editSlotClient(${s.id})">Клиент</button> <button class="btn-del" onclick="delItem('slots',${s.id})">Х</button></div></div>`).join('');
    const rList = document.getElementById('admin-reviews-list'); rList.innerHTML = '';
    reviews.forEach(r => {
        const row = document.createElement('div'); row.className = 'admin-row';
        row.innerHTML = `<div><b></b> <small>(${r.date})</small><br><span></span></div><button class="btn-del">Удалить</button>`;
        row.querySelector('b').textContent = r.name; row.querySelector('span').textContent = r.text;
        row.querySelector('button').onclick = () => delItem('reviews', r.id); rList.appendChild(row);
    });
}

async function delItem(type, id) {
    if (!confirm('Удалить?')) return;
    if (type === 'prices') prices = prices.filter(x => x.id !== id);
    if (type === 'slots') slots = slots.filter(x => x.id !== id);
    if (type === 'reviews') reviews = reviews.filter(x => x.id !== id);
    await saveData(); renderAdmin();
}

async function saveInfo() { masterInfo = { master: document.getElementById('edit-master').value.trim(), address: document.getElementById('edit-address').value.trim(), phone: document.getElementById('edit-phone').value.trim() }; await saveData(); alert('Сохранено!'); }
async function addPrice() { const n = document.getElementById('new-service-name').value.trim(), p = document.getElementById('new-service-price').value.trim(); if (!n || !p) return alert('Заполните поля!'); prices.push({ id: Date.now(), name: n, price: p }); document.getElementById('new-service-name').value = ''; document.getElementById('new-service-price').value = ''; await saveData(); renderAdmin(); }
async function editPrice(id) { const p = prices.find(x => x.id === id), n = prompt('Услуга:', p.name), pr = n !== null ? prompt('Цена:', p.price) : null; if (n && pr) { p.name = n.trim(); p.price = pr.trim(); await saveData(); renderAdmin(); } }
async function addSlot() { const d = document.getElementById('new-date').value, t = document.getElementById('new-time').value; if (!d || !t) return alert('Выберите дату и время!'); slots.push({ id: Date.now(), date: d, time: t, client: '' }); await saveData(); renderAdmin(); }
async function editSlotTime(id) { const s = slots.find(x => x.id === id), d = prompt('Дата:', s.date), t = d !== null ? prompt('Время:', s.time) : null; if (d && t) { s.date = d.trim(); s.time = t.trim(); await saveData(); renderAdmin(); } }
async function editSlotClient(id) { const s = slots.find(x => x.id === id), c = prompt('Клиент:', s.client); if (c !== null) { s.client = c.trim(); await saveData(); renderAdmin(); } }

renderAll(); loadData(); setInterval(loadData, 10000);
