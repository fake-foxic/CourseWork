document.addEventListener('DOMContentLoaded', () => {
    const userData = localStorage.getItem('user');
    if (!userData) { window.location.href = 'index.html'; return; }

    const user = JSON.parse(userData);
    const profileInfoBox = document.getElementById('profile-info');

    // Кнопка Админа
    let adminBtn = '';
    if (user.role === 'admin') {
        adminBtn = `<a href="admin.html" style="background: #444; color: white; text-decoration: none; display: flex; align-items: center; justify-content: center; height: 45px; border-radius: 8px; font-size: 15px; font-weight: bold; width: 100%; box-sizing: border-box; margin-bottom: 10px;">В админку</a>`;
    }

    profileInfoBox.innerHTML = `
        <div style="margin-bottom: 25px; line-height: 1.6; font-size: 16px;">
            <p style="margin: 5px 0;"><strong>Имя:</strong> ${user.name}</p>
            <p style="margin: 5px 0;"><strong>Email:</strong> ${user.email}</p>
        </div>
        <div style="display: flex; flex-direction: column; width: 100%;">
            ${adminBtn}
            <button onclick="logout()" style="background: #ff4d4d; color: white; border: none; cursor: pointer; height: 45px; border-radius: 8px; font-weight: bold; font-size: 15px; display: flex; align-items: center; justify-content: center; width: 100%; box-sizing: border-box;">Выйти из аккаунта</button>
        </div>
    `;

    displaySavedCards();
    loadUserOrders(user.id);
});

function displaySavedCards() {
    const userData = localStorage.getItem('user');
    const user = JSON.parse(userData);
    const container = document.getElementById('saved-card-display');
    if (!container) return;

    const savedData = localStorage.getItem(`saved_cards_${user.id}`);
    const cards = savedData ? JSON.parse(savedData) : [];

    container.innerHTML = '';

    if (cards.length > 0) {
        cards.forEach((card, index) => {
            const div = document.createElement('div');
            // Жесткий стиль виджета с flexbox
            div.style = "display: flex; align-items: center; justify-content: space-between; background: #fff; padding: 20px; border-radius: 12px; border: 1px solid #e0e0e0; margin-bottom: 15px; box-shadow: 0 4px 10px rgba(0,0,0,0.04);";
            div.innerHTML = `
                <div style="display: flex; align-items: center; gap: 20px;">
                    <div style="font-size: 30px; line-height: 1;">💳</div>
                    <div>
                        <div style="font-size: 13px; color: #888; margin-bottom: 4px;">Карта Покупателя</div>
                        <div style="font-family: monospace; font-size: 18px; color: #222; font-weight: bold; letter-spacing: 1.5px; white-space: nowrap;">
                            ${card.masked}
                        </div>
                    </div>
                </div>
                <button onclick="deleteCard(${index})" style="background: #fff0f0; border: 1px solid #ffcccc; color: #ff4d4d; cursor: pointer; padding: 8px 15px !important; border-radius: 6px; font-size: 13px; font-weight: bold; width: auto !important; min-width: 90px; flex-shrink: 0; margin: 0 !important; display: inline-block !important;">Удалить</button>
            `;
            container.appendChild(div);
        });
        container.innerHTML += `<button onclick="openAddCardModal()" style="background: #f4f4f4; color: #555; border: 1px dashed #ccc; padding: 15px; width: 100%; border-radius: 12px; cursor: pointer; font-weight: bold; font-size: 15px; margin-top: 5px;">+ Добавить еще одну карту</button>`;
    } else {
        container.innerHTML = `<button onclick="openAddCardModal()" style="background: #f4f4f4; color: #555; border: 2px dashed #ccc; padding: 20px; width: 100%; border-radius: 12px; cursor: pointer; font-weight: bold; font-size: 16px;">+ Привязать карту для оплаты</button>`;
    }
}

// Функции модалки
function openAddCardModal() { document.getElementById('add-card-modal').classList.remove('hidden'); }
function closeAddCardModal() { document.getElementById('add-card-modal').classList.add('hidden'); }

function saveCardFromProfile() {
    const numInput = document.getElementById('new-card-number');
    if (numInput.value.length < 19) { alert("Введите 16 цифр"); return; }
    const user = JSON.parse(localStorage.getItem('user'));
    const masked = `**** **** **** ${numInput.value.slice(-4)}`;
    let cards = JSON.parse(localStorage.getItem(`saved_cards_${user.id}`)) || [];
    if (!cards.find(c => c.masked === masked)) {
        cards.push({ masked: masked });
        localStorage.setItem(`saved_cards_${user.id}`, JSON.stringify(cards));
    }
    closeAddCardModal();
    displaySavedCards();
}

function deleteCard(index) {
    if (confirm('Удалить карту?')) {
        const user = JSON.parse(localStorage.getItem('user'));
        let cards = JSON.parse(localStorage.getItem(`saved_cards_${user.id}`)) || [];
        cards.splice(index, 1);
        localStorage.setItem(`saved_cards_${user.id}`, JSON.stringify(cards));
        displaySavedCards();
    }
}

// Заказы
async function loadUserOrders(userId) {
    const ordersList = document.getElementById('orders-list');
    try {
        const response = await fetch(`http://localhost:3000/orders/user/${userId}`);
        const orders = await response.json();

        if (orders.length === 0) {
            ordersList.innerHTML = '<p style="color: #999;">У вас пока нет заказов.</p>';
            return;
        }

        ordersList.innerHTML = '';
        orders.forEach(order => {
            const dateStr = order.created_at ? new Date(order.created_at).toLocaleString('ru-RU') : '---';
            let statusColor = 'orange';
            if (order.status === 'Доставлен' || order.status === 'Выполнен') statusColor = 'green';
            if (order.status === 'Оплачен') statusColor = 'blue';
            if (order.status === 'Отменен') statusColor = 'red';

            const delivery = order.delivery_type === 'delivery' ? 'Курьером' : 'Самовывоз';
            const payment = order.payment_type === 'online' ? 'Онлайн' : 'При получении';

            const orderCard = document.createElement('div');
            orderCard.style = "border: 1px solid #eee; padding: 20px; border-radius: 12px; margin-bottom: 15px; background: #fafafa;";
            
            // Заголовок, Статус, Сумма, Серый блок с иконками
            orderCard.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <h4 style="margin: 0; font-size: 16px;">Заказ №${order.id}</h4>
                    <span style="font-size: 13px; color: #999;">${dateStr}</span>
                </div>
                <p style="margin: 5px 0;">Статус: <span style="color: ${statusColor}; font-weight: bold;">${order.status || 'Новый'}</span></p>
                <p style="margin: 5px 0;">Сумма: <b style="color: green;">${order.total_price} BYN</b></p>
                
                <div style="font-size: 13px; color: #555; background: #eee; padding: 12px; border-radius: 8px; margin-top: 15px;">
                    <div style="margin-bottom: 5px;">🚚 <b>Способ получения:</b> ${delivery}</div>
                    <div style="margin-bottom: 0;">💳 <b>Оплата:</b> ${payment}</div>
                </div>

                ${(order.status === 'Доставлен') ? 
                    `<button style="margin-top:15px; background:#6f42c1; color:white; border:none; padding:8px 15px; border-radius:6px; cursor:pointer; font-weight:bold; font-size:13px;" onclick="viewOrderItems(${order.id})">Оставить отзыв</button>` : ''}
                
                <div id="items-for-order-${order.id}" style="margin-top:15px; display:none; border-top:1px dashed #ddd; padding-top:15px;"></div>
            `;
            ordersList.appendChild(orderCard);
        });
    } catch (e) { ordersList.innerHTML = '<p>Ошибка загрузки истории заказов.</p>'; }
}

async function viewOrderItems(orderId) {
    const container = document.getElementById(`items-for-order-${orderId}`);
    if (container.style.display === 'block') { container.style.display = 'none'; return; }
    const response = await fetch(`http://localhost:3000/order-items/${orderId}`);
    const items = await response.json();
    container.innerHTML = '<p style="font-size:13px; color:#666; margin-bottom:10px;">Выберите товар:</p>';
    items.forEach(item => {
        const div = document.createElement('div');
        div.style = "display:flex; align-items:center; gap:12px; margin-bottom:10px; background:white; padding:8px; border-radius:6px; border:1px solid #eee;";
        div.innerHTML = `<img src="${item.image_url}" width="35"> <span style="flex-grow:1; font-size:14px; font-weight: bold;">${item.title}</span> <a href="product.html?id=${item.product_id}#review-form" class="nav-btn" style="font-size:10px; padding:5px 10px; background:#6f42c1; text-decoration:none;">Написать</a>`;
        container.appendChild(div);
    });
    container.style.display = 'block';
}

document.addEventListener('input', (e) => {
    if (e.target.id === 'new-card-number') {
        let v = e.target.value.replace(/\D/g, '');
        e.target.value = v.match(/.{1,4}/g)?.join(' ') || '';
    }
    if (e.target.id === 'new-card-date') {
        let v = e.target.value.replace(/\D/g, '');
        if (v.length >= 2) {
            let m = v.substring(0, 2);
            if (parseInt(m) > 12) m = "12";
            if (m === "00") m = "01";
            e.target.value = m + '/' + v.substring(2, 4);
        } else e.target.value = v;
    }
});