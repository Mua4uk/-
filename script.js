// === НАСТРОЙКИ EMAILJS (вставьте свои ключи в кавычки) ===
const EMAILJS_PUBLIC_KEY = "ВАШ_PUBLIC_KEY";
const EMAILJS_SERVICE_ID = "ВАШ_SERVICE_ID";
const EMAILJS_TEMPLATE_ID = "ВАШ_TEMPLATE_ID";

// Безопасная инициализация EmailJS (не сломает сайт, если ключи ещё не вписаны)
if (typeof emailjs !== 'undefined' && EMAILJS_PUBLIC_KEY !== "ВАШ_PUBLIC_KEY") {
    emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

// Начальные данные
let slots = JSON.parse(localStorage.getItem('lash_slots')) || [
    { id: 1, date: '2026-12-12', time: '10:00', client: '' },
    { id: 2, date: '2026-12-12', time: '14:00', client: 'Мария (+79001112233)' }
];
let selectedSlotId = null;

// 1. Логика тройного нажатия на "Цены"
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
            adminPanel.scrollIntoView({ behavior: 'smooth' }); // Плавно прокрутит экран к панели
            renderAdmin();
        } else if (pass !== null) {
            alert('Неверный пароль!');
        }
    }
    
    clickTimer = setTimeout(() => { clickCount = 0; }, 1000);
});

// 2. Отрисовка окошек для клиентов
function renderSlots() {
    const container = document.getElementById('slots-container');
    container.innerHTML = '';
    
    // Сортируем окошки по дате и времени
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

// 3. Запись клиента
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

// 4. Функции админки (для тёти)
function renderAdmin() {
    const list = document.getElementById('admin-slots-list');
    list.innerHTML = '';
    
    slots.forEach(slot => {
        const row = document.createElement('div');
        row.className = 'admin-row';
        row.innerHTML = `
            <div>
                <b>${slot.date} ${slot.time}</b><br>
                <span style="color:${slot.client ? 'green' : 'gray'}">${slot.client || 'Свободно'}</span>
            </div>
            <div style="display:flex; gap:4px;">
                <button class="btn-edit" onclick="editDateTime(${slot.id})">Время</button>
                <button class="btn-edit" onclick="editClient(${slot.id})">Клиент</button>
                <button class="btn-del" onclick="deleteSlot(${slot.id})">Х</button>
            </div>
        `;
        list.appendChild(row);
    });
}

function addSlot() {
    const date = document.getElementById('new-date').value;
    const time = document.getElementById('new-time').value;
    if (!date || !time) return alert('Сначала выберите и дату, и время!');
    
    slots.push({ id: Date.now(), date, time, client: '' });
    renderSlots();
    renderAdmin();
}

function editDateTime(id) {
    const slot = slots.find(s => s.id === id);
    const newDate = prompt('Введите новую дату (формат ГГГГ-ММ-ДД):', slot.date);
    if (newDate === null) return;
    
    const newTime = prompt('Введите новое время (формат ЧЧ:ММ):', slot.time);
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
    const newClient = prompt('Кто записан (оставьте пустым, чтобы освободить окошко):', slot.client);
    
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

// 5. Отправка уведомления через EmailJS
function sendEmailNotification(date, time, name, phone) {
    if (typeof emailjs === 'undefined' || EMAILJS_PUBLIC_KEY === "ВАШ_PUBLIC_KEY") {
        console.log('EmailJS ещё не настроен. Данные записи:', { date, time, name, phone });
        return;
    }

    const templateParams = { date, time, name, phone };

    emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams)
        .then(function(response) {
            console.log('Письмо успешно отправлено!', response.status);
        }, function(error) {
            console.log('Ошибка отправки письма:', error);
        });
}

// Запуск при открытии страницы
renderSlots();
