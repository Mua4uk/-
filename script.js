const DB_URL = "https://resnicy-9e572-default-rtdb.firebaseio.com/";
const EMAILJS_PUBLIC_KEY = "bPhnl3PZqIoNpZ0qL";
const EMAILJS_SERVICE_ID = "service_fwvmzps";
const EMAILJS_TEMPLATE_ID = "template_qmdgnpi";

if (typeof emailjs !== 'undefined' && EMAILJS_PUBLIC_KEY !== "bPhnl3PZqIoNpZ0qL") {
    emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

let masterInfo = { master: 'Света (сертифицированный лэшмейкер)', address: 'ул. Будённого, д. 67, кв.', phone: '+7 (961) 440-21-37' };
let prices = [{ id: 1, name: 'Наращивание', price: '' }, { id: 2, name: 'Ламинирование', price: '' }];
let slots = [];
let reviews = [];
let selectedSlotId = null;

async function loadData() {
    if (DB_URL.includes("ВСТАВЬТЕ")) return renderAll();
    try {
        const res = await fetch(DB_URL + "/site.json");
        const data = await res.json();
        if (data) {
            if (data.masterInfo) masterInfo = data.masterInfo;
            if (data.prices) prices = data.prices;
            if (data.slots) slots = data.slots;
            if (data.reviews) reviews = data.reviews;
        } else {
            await saveData();
        }
    } catch (e) { console.log(e); }
    renderAll();
    if (document.getElementById('admin-panel').style.display === 'block') renderAdmin();
}

async function saveData() {
    renderAll();
    if (DB_URL.includes("ВСТАВЬТЕ")) return;
    await fetch(DB_URL + "/site.json", {
        method: 'PUT',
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
    if (typeof emailjs !== 'undefined' && EMAILJS_PUBLIC_KEY !== "bPhnl3PZqIoNpZ0qL") {
        emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { date: slot.date, time: slot.time, name, phone });
    }
    alert('Вы успешно записаны!');
    document.getElementById('client-name').value = '';
    document.getElementById('client-phone').value = '';
    closeModal();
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
