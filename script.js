// === ВАША ССЫЛКА NPOINT.IO ===
const NPOINT_URL = "https://api.npoint.io/a4938c17216d6aa5d074";

// === НАСТРОЙКИ ПОЧТЫ (EmailJS) ===
const EMAILJS_PUBLIC_KEY = "bPhnl3PZqIoNpZ0qL";
const EMAILJS_SERVICE_ID = "service_fwvmzps";
const EMAILJS_TEMPLATE_ID = "template_qmdgnpi";

let cache = JSON.parse(localStorage.getItem('lash_cache')) || {};
let masterInfo = cache.masterInfo || { master: 'Света (сертифицированный лэшмейкер)', address: 'ул. Будённого, д. 67, кв.', phone: '+7 (961) 440-21-37' };
let prices = cache.prices || [{ id: 1, name: 'Наращивание', price: '-₽' }, { id: 2, name: 'Ламинирование', price: '-₽' }, { id: 3, name: 'Коррекция', price: '-₽' }, { id: 4, name: 'Окрашивание', price: '-₽' }];
let slots = cache.slots || [];
let reviews = cache.reviews || [];
let selectedSlotId = null;

function saveCache() {
    localStorage.setItem('lash_cache', JSON.stringify({ masterInfo, prices, slots, reviews }));
}

// Быстрая загрузка данных из npoint.io
async function loadData() {
    try {
        const res = await fetch(NPOINT_URL);
        const data = await res.json();
        if (data && data.masterInfo) {
            masterInfo = data.masterInfo;
            prices = data.prices || [];
            slots = data.slots || [];
            reviews = data.reviews || [];
            saveCache();
            renderAll();
            if (document.getElementById('admin-panel').style.display === 'block') renderAdmin();
        } else {
            await saveData();
        }
    } catch (e) { console.log('Ошибка загрузки:', e); }
}

// Сохранение данных в npoint.io
async function saveData() {
    saveCache();
    renderAll();
    await fetch(NPOINT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masterInfo, prices, slots, reviews })
    });
}

function renderAll() {
    document.getElementById('about-block').innerHTML = `<strong>Мастер:</strong> ${masterInfo.master}<br><strong>Где проходит:</strong> ${masterInfo.address}<br><strong>Телефон / WhatsApp:</strong> ${masterInfo.phone}`;
    document.getElementById('price-list-container').innerHTML = prices.map(p => `<div class="price-item"><span>${p.name}</span> <strong>${p.price}</strong></div>`).join('');

    const slotsEl = document.getElementById('slots-container');
    slotsEl.innerHTML = '';
    slots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    slots.forEach(s => {
        const div = document.createElement('div');
        div.className = 'slot' + (s.client ? ' booked' : '');
        div.innerHTML = `<strong>${s.date}</strong><br>${s.time}<br><small>${s.client ? 'Занято' : 'Свободно'}</small>`;
        if (!s.client) div.onclick = () => openBooking(s);
        slotsEl.appendChild(div);
    });

    const revEl = document.getElementById('reviews-container');
    revEl.innerHTML = reviews.length ? '' : '<p style="text-align:center; color:#888;">Пока нет отзывов.</p>';
    reviews.forEach(r => {
        const card = document.createElement('div');
        card.className = 'review-card';
        card.innerHTML = `<div class="review-header"><strong></strong><span class="review-date"></span></div><div class="rev-txt"></div>`;
        card.querySelector('strong').textContent = r.name;
        card.querySelector('.review-date').textContent = r.date;
        card.querySelector('.rev-txt').textContent = r.text;
        revEl.appendChild(card);
    });
}

function openBooking(slot) {
    selectedSlotId = slot.id;
    document.getElementById('selected-slot-text').textContent = `${slot.date} в ${slot.time}`;
    document.getElementById('booking-modal').style.display = 'block';
}

function closeModal() { document.getElementById('booking-modal').style.display = 'none'; }

async function confirmBooking() {
    const name = document.getElementById('client-name').value.trim();
    const phone = document.getElementById('client-phone').value.trim();
    if (!name || !phone) return alert('Заполните имя и телефон!');
    await loadData();
    const slot = slots.find(s => s.id === selectedSlotId);
    if (!slot || slot.client) { alert('Это время уже заняли!'); closeModal(); return; }
    slot.client = `${name} (${phone})`;
    await saveData();
    sendMail(slot.date, slot.time, name, phone);
    alert('Вы успешно записаны!');
    document.getElementById('client-name').value = '';
    document.getElementById('client-phone').value = '';
    closeModal();
}

function sendMail(date, time, name, phone) {
    if (EMAILJS_PUBLIC_KEY === "bPhnl3PZqIoNpZ0qL") return;
    fetch('https://emailjs.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            service_id: EMAILJS_SERVICE_ID,
            template_id: EMAILJS_TEMPLATE_ID,
            user_id: EMAILJS_PUBLIC_KEY,
            template_params: { date, time, name, phone }
        })
    });
}

async function addReview() {
    const name = document.getElementById('review-name').value.trim();
    const text = document.getElementById('review-text').value.trim();
    if (!name || !text) return alert('Укажите имя и текст отзыва!');
    await loadData();
    reviews.unshift({ id: Date.now(), name, date: new Date().toLocaleDateString('ru-RU'), text });
    await saveData();
    document.getElementById('review-name').value = '';
    document.getElementById('review-text').value = '';
    alert('Спасибо за отзыв!');
}

let clickCount = 0, clickTimer = null;
document.getElementById('secret-btn').addEventListener('click', () => {
    clickCount++;
    clearTimeout(clickTimer);
    if (clickCount === 3) {
        clickCount = 0;
        if (prompt('Пароль:') === '2846') {
            document.getElementById('admin-panel').style.display = 'block';
            renderAdmin();
        }
    }
    clickTimer = setTimeout(() => { clickCount = 0; }, 1000);
});

function renderAdmin() {
    document.getElementById('edit-master').value = masterInfo.master;
    document.getElementById('edit-address').value = masterInfo.address;
    document.getElementById('edit-phone').value = masterInfo.phone;
    document.getElementById('admin-prices-list').innerHTML = prices.map(p => `<div class="admin-row"><div><b>${p.name}</b> — ${p.price}</div><div><button class="btn-edit" onclick="editPrice(${p.id})">Изм.</button> <button class="btn-del" onclick="deletePrice(${p.id})">Х</button></div></div>`).join('');
    document.getElementById('admin-slots-list').innerHTML = slots.map(s => `<div class="admin-row"><div><b>${s.date} ${s.time}</b><br><span style="color:${s.client ? 'green' : 'gray'}">${s.client || 'Свободно'}</span></div><div><button class="btn-edit" onclick="editDateTime(${s.id})">Время</button> <button class="btn-edit" onclick="editClient(${s.id})">Клиент</button> <button class="btn-del" onclick="deleteSlot(${s.id})">Х</button></div></div>`).join('');
    const revList = document.getElementById('admin-reviews-list');
    revList.innerHTML = '';
    reviews.forEach(r => {
        const row = document.createElement('div');
        row.className = 'admin-row';
        row.innerHTML = `<div><b></b> <small>(${r.date})</small><br><span></span></div><button class="btn-del">Удалить</button>`;
        row.querySelector('b').textContent = r.name;
        row.querySelector('span').textContent = r.text;
        row.querySelector('button').onclick = () => deleteReview(r.id);
        revList.appendChild(row);
    });
}

async function saveInfo() {
    masterInfo = { master: document.getElementById('edit-master').value.trim(), address: document.getElementById('edit-address').value.trim(), phone: document.getElementById('edit-phone').value.trim() };
    await saveData();
    alert('Сохранено!');
}

async function addPrice() {
    const name = document.getElementById('new-service-name').value.trim(), price = document.getElementById('new-service-price').value.trim();
    if (!name || !price) return alert('Заполните поля!');
    prices.push({ id: Date.now(), name, price });
    document.getElementById('new-service-name').value = '';
    document.getElementById('new-service-price').value = '';
    await saveData(); renderAdmin();
}

async function editPrice(id) {
    const p = prices.find(x => x.id === id);
    const n = prompt('Услуга:', p.name), pr = n !== null ? prompt('Цена:', p.price) : null;
    if (n && pr) { p.name = n.trim(); p.price = pr.trim(); await saveData(); renderAdmin(); }
}

async function deletePrice(id) { if (confirm('Удалить?')) { prices = prices.filter(x => x.id !== id); await saveData(); renderAdmin(); } }

async function addSlot() {
    const date = document.getElementById('new-date').value, time = document.getElementById('new-time').value;
    if (!date || !time) return alert('Выберите дату и время!');
    slots.push({ id: Date.now(), date, time, client: '' });
    await saveData(); renderAdmin();
}

async function editDateTime(id) {
    const s = slots.find(x => x.id === id);
    const d = prompt('Дата:', s.date), t = d !== null ? prompt('Время:', s.time) : null;
    if (d && t) { s.date = d.trim(); s.time = t.trim(); await saveData(); renderAdmin(); }
}

async function editClient(id) {
    const s = slots.find(x => x.id === id);
    const c = prompt('Клиент:', s.client);
    if (c !== null) { s.client = c.trim(); await saveData(); renderAdmin(); }
}

async function deleteSlot(id) { if (confirm('Удалить?')) { slots = slots.filter(x => x.id !== id); await saveData(); renderAdmin(); } }
async function deleteReview(id) { if (confirm('Удалить?')) { reviews = reviews.filter(x => x.id !== id); await saveData(); renderAdmin(); } }
function closeAdmin() { document.getElementById('admin-panel').style.display = 'none'; }

renderAll();
loadData();
setInterval(loadData, 10000);
