document.addEventListener('DOMContentLoaded', () => {
    const userData = localStorage.getItem('user');
    const user = userData ? JSON.parse(userData) : null;

    // Проверка прав (если не админ - выход на главную)
    if (!user || user.role !== 'admin') {
        alert('Доступ запрещен!');
        window.location.href = 'index.html';
        return;
    }

    loadAllOrders();
});

async function loadAllOrders() {
    const list = document.getElementById('admin-orders-list');
    try {
        const response = await fetch('http://localhost:3000/admin/orders');
        const orders = await response.json();

        list.innerHTML = '';
        orders.forEach(order => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${order.id}</td>
                <td>${order.customer_name}<br><small>${order.customer_phone}</small></td>
                <td><b>${order.total_price} BYN</b></td>
                <td>${new Date(order.created_at).toLocaleDateString()}</td>
                <td>
                    <select id="status-${order.id}" class="status-select">
                        <option value="Новый" ${order.status === 'Новый' ? 'selected' : ''}>Новый</option>
                        <option value="Оплачен" ${order.status === 'Оплачен' ? 'selected' : ''}>Оплачен</option>
                        <option value="В работе" ${order.status === 'В работе' ? 'selected' : ''}>В работе</option>
                        <option value="Доставлен" ${order.status === 'Доставлен' ? 'selected' : ''}>Доставлен</option>
                        <option value="Отменен" ${order.status === 'Отменен' ? 'selected' : ''}>Отменен</option>
                    </select>
                </td>
                <td>
                    <button class="btn-update" onclick="updateOrderStatus(${order.id})">Сохранить</button>
                </td>
            `;
            list.appendChild(tr);
        });

        // Уведомление для админа
        const newOrdersCount = orders.filter(o => o.status === 'Новый').length;
        if (newOrdersCount > 0) {
            setTimeout(() => {
                showToast(`Внимание! У вас ${newOrdersCount} новых необработанных заказов.`, "warning");
            }, 500);
        } else {
            showToast("Все заказы обработаны. Хорошая работа!", "success");
        }

    } catch (err) {
        console.error(err);
    }
}

async function updateOrderStatus(orderId) {
    const newStatus = document.getElementById(`status-${orderId}`).value;
    try {
        const response = await fetch(`http://localhost:3000/admin/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });

        if (response.ok) {
            showToast(`Статус заказа №${orderId} успешно изменен!`, "success");
        }
    } catch (err) {
        alert('Ошибка при обновлении статуса');
    }
}