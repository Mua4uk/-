const EMAILJS_PUBLIC_KEY = "bPhnl3PZqIoNpZ0qL";
const EMAILJS_SERVICE_ID = "service_fwvmzps";
const EMAILJS_TEMPLATE_ID = "template_qmdgnpi";

if (typeof emailjs !== 'undefined' && EMAILJS_PUBLIC_KEY !== "bPhnl3PZqIoNpZ0qL") {
    emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

let masterInfo = JSON.parse(localStorage.getItem('lash_info')) || {
    master: 'Светлана (сертифицированный лэшмейкер)',
    address: 'улица Будённого, дом 67, кв. ',
    phone: '+7 (961) 440-21-37'
};

let prices = JSON.parse(localStorage.getItem('lash_prices')) || [
    { id: 1, name: 'Наращивание', price: '' },
    { id: 2, name: 'Ламинирование', price: '' },
    { id: 3, name: 'Коррекция', price: '' },
    { id: 4, name: 'Окрашивание', price: '' }
];

let slots = JSON.parse(localStorage.getItem('lash_slots')) || [
    { id: 1, date: '2026-12-12', time: '10:00', client: '' }
];

let reviews = JSON.parse(localStorage.getItem('lash_reviews')) || [
    { id: 1, name: '', date: '', text: '' }
];

let selectedSlotId = null;

function renderAll() {
    renderInfo();
    renderPrices();
    renderSlots();
    renderReviews();
}

function renderInfo() {
    const el = document.getElementById('about-block');
    el.innerHTML = `<strong>Мастер:</strong> ${masterInfo.master}<br><strong>Где проходит:</strong> ${masterInfo.address}<br><strong>Телефон / Макс:</strong> ${masterInfo.phone}`;
    localStorage.setItem('lash_info', JSON.stringify(masterInfo));
}

function renderPrices() {
    const el = document.getElementById('price-list-container');
    el.innerHTML = prices.map(p => `<div class="price-item"><span>${p.name}</span> <strong>${p.price}</strong></div>`).join('');
    localStorage.setItem('lash_prices', JSON.stringify(prices));
}

function renderSlots() {
    const el = document.getElementById('slots-container');
    el.innerHTML = '';
    slots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    slots.forEach(s => {
        const div = document.createElement('div');
        div.className = 'slot' + (s.client ? ' booked' : '');
        div.innerHTML = `<strong>${s.date}</strong><br>${s.time}<br><small>${s.client ? 'Занято' : 'Свободно'}</small>`;
        if (!s.client) div.onclick = () => openBooking(s);
        el.appendChild(div);
    });
    localStorage.setItem('lash_slots', JSON.stringify(slots));
}

function renderReviews() {
    const el = document.getElementById('reviews-container');
    el.innerHTML = reviews.length ? '' : '<p style="text-align:center; color:#888;">Пока нет отзывов. Будьте первой!</p>';
    reviews.forEach(r => {
        const card = document.createElement('div');
        card.className = 'review-card';
        card.innerHTML = `<div class="review-header"><strong></strong><span class="review-date"></span></div><div class="rev-txt"></div>`;
        card.querySelector('strong').textContent = r.name;
        card.querySelector('.review-date').textContent = r.date;
        card.querySelector('.rev-txt').textContent = r.text;
        el.appendChild(card);
    });
    localStorage.setItem('lash_reviews', JSON.stringify(reviews));
}

function openBooking(slot) {
    selectedSlotId = slot.id;
    document.getElementById('selected-slot-text').textContent = `${slot.date} в ${slot.time}`;
    const m = document.getElementById('booking-modal');
    m.style.display = 'block';
    m.scrollIntoView({ behavior: 'smooth' });
}

function closeModal() {
    document.getElementById('booking-modal').style.display = 'none';
}

function confirmBooking() {
    const name = document.getElementById('client-name').value.trim();
    const phone = document.getElementById('client-phone').value.trim();
    if (!name || !phone) return alert('Заполните имя и телефон!');
    const slot = slots.find(s => s.id === selectedSlotId);
    slot.client = `${name} (${phone})`;
    sendEmailNotification(slot.date, slot.time, name, phone);
    alert('Вы успешно записаны!');
    document.getElementById('client-name').value = '';
    document.getElementById('client-phone').value = '';
    closeModal();
    renderSlots();
    renderAdmin();
}

function addReview() {
    const name = document.getElementById('review-name').value.trim();
    const text = document.getElementById('review-text').value.trim();
    if (!name || !text) return alert('Пожалуйста, укажите имя и текст отзыва!');
    reviews.unshift({ id: Date.now(), name, date: new Date().toLocaleDateString('ru-RU'), text });
    document.getElementById('review-name').value = '';
    document.getElementById('review-text').value = '';
    renderReviews();
    renderAdmin();
    alert('Спасибо за ваш отзыв!');
}

let clickCount = 0, clickTimer = null;
document.getElementById('secret-btn').addEventListener('click', () => {
    clickCount++;
    clearTimeout(clickTimer);
    if (clickCount === 3) {
        clickCount = 0;
        const pass = prompt('Введите пароль администратора:');
        if (pass === '2846') {
            const p = document.getElementById('admin-panel');
            p.style.display = 'block';
            p.scrollIntoView({ behavior: 'smooth' });
            renderAdmin();
        } else if (pass !== null) alert('Неверный пароль!');
    }
    clickTimer = setTimeout(() => { clickCount = 0; }, 1000);
});

function renderAdmin() {
    document.getElementById('edit-master').value = masterInfo.master;
    document.getElementById('edit-address').value = masterInfo.address;
    document.getElementById('edit-phone').value = masterInfo.phone;

    document.getElementById('admin-prices-list').innerHTML = prices.map(p => `
        <div class="admin-row">
            <div><b>${p.name}</b> — ${p.price}</div>
            <div style="display:flex; gap:4px;">
                <button class="btn-edit" onclick="editPrice(${p.id})">Изм.</button>
                <button class="btn-del" onclick="deletePrice(${p.id})">Х</button>
            </div>
        </div>`).join('');

    document.getElementById('admin-slots-list').innerHTML = slots.map(s => `
        <div class="admin-row">
            <div><b>${s.date} ${s.time}</b><br><span style="color:${s.client ? 'green' : 'gray'}">${s.client || 'Свободно'}</span></div>
            <div style="display:flex; gap:4px;">
                <button class="btn-edit" onclick="editDateTime(${s.id})">Время</button>
                <button class="btn-edit" onclick="editClient(${s.id})">Клиент</button>
                <button class="btn-del" onclick="deleteSlot(${s.id})">Х</button>
            </div>
        </div>`).join('');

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

function saveInfo() {
    masterInfo = {
        master: document.getElementById('edit-master').value.trim(),
        address: document.getElementById('edit-address').value.trim(),
        phone: document.getElementById('edit-phone').value.trim()
    };
    renderInfo();
    alert('Данные обновлены!');
}

function addPrice() {
    const name = document.getElementById('new-service-name').value.trim();
    const price = document.getElementById('new-service-price').value.trim();
    if (!name || !price) return alert('Введите название и цену!');
    prices.push({ id: Date.now(), name, price });
    document.getElementById('new-service-name').value = '';
    document.getElementById('new-service-price').value = '';
    renderPrices();
    renderAdmin();
}

function editPrice(id) {
    const p = prices.find(x => x.id === id);
    const n = prompt('Название услуги:', p.name);
    const pr = n !== null ? prompt('Цена:', p.price) : null;
    if (n && pr) { p.name = n.trim(); p.price = pr.trim(); renderPrices(); renderAdmin(); }
}

function deletePrice(id) {
    if (confirm('Удалить услугу?')) { prices = prices.filter(x => x.id !== id); renderPrices(); renderAdmin(); }
}

function addSlot() {
    const date = document.getElementById('new-date').value;
    const time = document.getElementById('new-time').value;
    if (!date || !time) return alert('Выберите дату и время!');
    slots.push({ id: Date.now(), date, time, client: '' });
    renderSlots();
    renderAdmin();
}

function editDateTime(id) {
    const s = slots.find(x => x.id === id);
    const d = prompt('Новая дата (ГГГГ-ММ-ДД):', s.date);
    const t = d !== null ? prompt('Новое время (ЧЧ:ММ):', s.time) : null;
    if (d && t) { s.date = d.trim(); s.time = t.trim(); renderSlots(); renderAdmin(); }
}

function editClient(id) {
    const s = slots.find(x => x.id === id);
    const c = prompt('Кто записан (пусто — свободно):', s.client);
    if (c !== null) { s.client = c.trim(); renderSlots(); renderAdmin(); }
}

function deleteSlot(id) {
    if (confirm('Удалить окошко?')) { slots = slots.filter(x => x.id !== id); renderSlots(); renderAdmin(); }
}

function deleteReview(id) {
    if (confirm('Удалить отзыв?')) { reviews = reviews.filter(x => x.id !== id); renderReviews(); renderAdmin(); }
}

function closeAdmin() {
    document.getElementById('admin-panel').style.display = 'none';
}

function sendEmailNotification(date, time, name, phone) {
    if (typeof emailjs === 'undefined' || EMAILJS_PUBLIC_KEY === "bPhnl3PZqIoNpZ0qL") return;
    emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { date, time, name, phone })
        .catch(err => console.log('Ошибка отправки:', err));
}

renderAll();
