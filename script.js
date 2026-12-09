// === НАСТРОЙКИ EMAILJS (вставьте свои ключи в кавычки) ===
const EMAILJS_PUBLIC_KEY = "bPhnl3PZqIoNpZ0qL";
const EMAILJS_SERVICE_ID = "service_fwvmzps";
const EMAILJS_TEMPLATE_ID = "template_qmdgnpi";

if (typeof emailjs !== 'undefined' && EMAILJS_PUBLIC_KEY !== "bPhnl3PZqIoNpZ0qL") {
    emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

// === НАЧАЛЬНЫЕ ДАННЫЕ (сохраняются в памяти браузера) ===
let masterInfo = JSON.parse(localStorage.getItem('lash_info')) || {
    master: 'Светлана (сертифицированный лэшмейкер)',
    address: 'улица Будённого, дом 67, кв. ',
    phone: '+7 (961) 440-21-37'
};

let prices = JSON.parse(localStorage.getItem('lash_prices')) || [
    { id: 1, name: 'Классическое наращивание', price: '1 500 ₽' },
    { id: 2, name: 'Объём 2D', price: '1 800 ₽' },
    { id: 3, name: 'Объём 3D', price: '2 100 ₽' },
    { id: 4, name: 'Снятие чужой работы', price: '300 ₽' }
];

let slots = JSON.parse(localStorage.getItem('lash_slots')) || [
    { id: 1, date: '2026-12-12', time: '10:00', client: '' },
    { id: 2, date: '2026-12-12', time: '14:00', client: '' }
];

let selectedSlotId = null;

// === 1. ОТРИСОВКА ОСНОВНОГО ЭКРАНА ===
function renderAll() {
    renderInfo();
    renderPrices();
    renderSlots();
}

function renderInfo() {
    document.getElementById('about-block').innerHTML = `
        <strong>Мастер:</strong> ${masterInfo.master}<br>
        <strong>Где проходит:</strong> ${masterInfo.address}<br>
        <strong>Телефон / WhatsApp:</strong> ${masterInfo.phone}
    `;
    localStorage.setItem('lash_info', JSON.stringify(masterInfo));
}

function renderPrices() {
    const container = document.getElementById('price-list-container');
    container.innerHTML = '';
    prices.forEach(item => {
        container.innerHTML += `<div class="price-item"><span>${item.name}</span> <strong>${item.price}</strong></div>`;
    });
    localStorage.setItem('lash_prices', JSON.stringify(prices));
}

function renderSlots() {
    const container = document.getElementById('slots-container');
    container.innerHTML = '';
    
    slots.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    
    slots.forEach(slot => {
        const div = document.createElement('div');
        div.className = 'slot' + (slot.client ? ' booked' : '');
        div.innerHTML = `<strong>${slot.date}</strong><br>${slot.time}<br><small>${slot.client ? 'Занято' : 'Свободно'}</small>`;
        
        if (!slot.client) {
            div.onclick = () => openBooking(slot);
        }
        container.appendChild(div);
    });
    
    localStorage.setItem('lash_slots', JSON.stringify(slots));
}

// === 2. ЗАПИСЬ КЛИЕНТА ===
function openBooking(slot) {
    selectedSlotId = slot.id;
    document.getElementById('selected-slot-text').innerText = `${slot.date} в ${slot.time}`;
    document.getElementById('booking-modal').style.display = 'block';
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

// === 3. СЕКРЕТНЫЙ ВХОД В АДМИНКУ (3 клика на "Цены") ===
let clickCount = 0;
let clickTimer = null;

document.getElementById('secret-btn').addEventListener('click', () => {
    clickCount++;
    clearTimeout(clickTimer);
    
    if (clickCount === 3) {
        clickCount = 0;
        const pass = prompt('Введите пароль администратора:');
        if (pass === '2846') {
            const adminPanel = document.getElementById('admin-panel');
            adminPanel.style.display = 'block';
            adminPanel.scrollIntoView({ behavior: 'smooth' });
            renderAdmin();
        } else if (pass !== null) {
            alert('Неверный пароль!');
        }
    }
    
    clickTimer = setTimeout(() => { clickCount = 0; }, 1000);
});

// === 4. ФУНКЦИИ ПАНЕЛИ АДМИНИСТРАТОРА ===
function renderAdmin() {
    // Заполняем поля данных мастера
    document.getElementById('edit-master').value = masterInfo.master;
    document.getElementById('edit-address').value = masterInfo.address;
    document.getElementById('edit-phone').value = masterInfo.phone;

    // Отрисовка списка цен для редактирования
    const pricesList = document.getElementById('admin-prices-list');
    pricesList.innerHTML = '';
    prices.forEach(item => {
        pricesList.innerHTML += `
            <div class="admin-row">
                <div><b>${item.name}</b> — ${item.price}</div>
                <div style="display:flex; gap:4px;">
                    <button class="btn-edit" onclick="editPrice(${item.id})">Изм.</button>
                    <button class="btn-del" onclick="deletePrice(${item.id})">Х</button>
                </div>
            </div>
        `;
    });

    // Отрисовка расписания
    const slotsList = document.getElementById('admin-slots-list');
    slotsList.innerHTML = '';
    slots.forEach(slot => {
        slotsList.innerHTML += `
            <div class="admin-row">
                <div>
                    <b>${slot.date} ${slot.time}</b><br>
                    <span style="color:${slot.client ? 'green' : 'gray'}">${slot.client || 'Свободно'}</span>
                </div>
                <div style="display:flex; gap:4px;">
                    <button class="btn-edit" onclick="editDateTime(${slot.id})">Дата/Время</button>
                    <button class="btn-edit" onclick="editClient(${slot.id})">Клиент</button>
                    <button class="btn-del" onclick="deleteSlot(${slot.id})">Х</button>
                </div>
            </div>
        `;
    });
}

// Сохранение данных мастера и адреса
function saveInfo() {
    masterInfo.master = document.getElementById('edit-master').value.trim();
    masterInfo.address = document.getElementById('edit-address').value.trim();
    masterInfo.phone = document.getElementById('edit-phone').value.trim();
    renderInfo();
    alert('Данные мастера и адрес обновлены!');
}

// Управление ценами
function addPrice() {
    const name = document.getElementById('new-service-name').value.trim();
    const price = document.getElementById('new-service-price').value.trim();
    if (!name || !price) return alert('Введите название услуги и цену!');

    prices.push({ id: Date.now(), name, price });
    document.getElementById('new-service-name').value = '';
    document.getElementById('new-service-price').value = '';
    renderPrices();
    renderAdmin();
}

function editPrice(id) {
    const item = prices.find(p => p.id === id);
    const newName = prompt('Название услуги:', item.name);
    if (newName === null) return;
    const newPrice = prompt('Цена:', item.price);
    if (newPrice === null) return;

    if (newName.trim() && newPrice.trim()) {
        item.name = newName.trim();
        item.price = newPrice.trim();
        renderPrices();
        renderAdmin();
    }
}

function deletePrice(id) {
    if (confirm('Удалить эту услугу из прайса?')) {
        prices = prices.filter(p => p.id !== id);
        renderPrices();
        renderAdmin();
    }
}

// Управление расписанием и клиентами
function addSlot() {
    const date = document.getElementById('new-date').value;
    const time = document.getElementById('new-time').value;
    if (!date || !time) return alert('Выберите дату и время!');
    
    slots.push({ id: Date.now(), date, time, client: '' });
    renderSlots();
    renderAdmin();
}

function editDateTime(id) {
    const slot = slots.find(s => s.id === id);
    const newDate = prompt('Новая дата (ГГГГ-ММ-ДД):', slot.date);
    if (newDate === null) return;
    const newTime = prompt('Новое время (ЧЧ:ММ):', slot.time);
    if (newTime === null) return;

    if (newDate.trim() && newTime.trim()) {
        slot.date = newDate.trim();
        slot.time = newTime.trim();
        renderSlots();
        renderAdmin();
    }
}

function editClient(id) {
    const slot = slots.find(s => s.id === id);
    const newClient = prompt('Кто записан (оставьте пустым, чтобы освободить время):', slot.client);
    if (newClient !== null) {
        slot.client = newClient.trim();
        renderSlots();
        renderAdmin();
    }
}

function deleteSlot(id) {
    if (confirm('Удалить это окошко?')) {
        slots = slots.filter(s => s.id !== id);
        renderSlots();
        renderAdmin();
    }
}

function closeAdmin() {
    document.getElementById('admin-panel').style.display = 'none';
}

// === 5. ОТПРАВКА ПИСЬМА НА ПОЧТУ ===
function sendEmailNotification(date, time, name, phone) {
    if (typeof emailjs === 'undefined' || EMAILJS_PUBLIC_KEY === "bPhnl3PZqIoNpZ0qL") {
        console.log('EmailJS не настроен. Запись:', { date, time, name, phone });
        return;
    }

    emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { date, time, name, phone })
        .then(res => console.log('Письмо отправлено!', res.status))
        .catch(err => console.log('Ошибка отправки:', err));
}

// Запуск при открытии сайта
renderAll();
