const cartItemsContainer = document.getElementById('cart-items');
const totalSumElement = document.getElementById('total-sum');

function loadCart() {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<tr><td colspan="3" style="text-align:center;">Корзина пуста</td></tr>';
        totalSumElement.textContent = 0;
        return;
    }

    cart.forEach((product) => {
        // Считаем сумму строки (цена * кол-во)
        const rowSum = product.price * product.quantity;
        total += rowSum;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <!-- Оборачиваем картинку и название в ссылку -->
                <!-- product.html?id=${product.id} - ведет на страницу конкретного товара -->
                <a href="product.html?id=${product.id}" style="display: flex; align-items: center; text-decoration: none; color: inherit;">
                    <img src="${product.image_url}" width="50" style="margin-right: 10px; border-radius: 4px;">
                    <span style="font-weight: bold;">${product.title}</span>
                </a>
            </td>
            <td>
                <!-- Кнопки управления количеством -->
                <div style="display: flex; align-items: center; gap: 10px;">
                    <button class="qty-btn" onclick="changeQty(${product.id}, -1)">-</button>
                    <span>${product.quantity}</span>
                    <button class="qty-btn" onclick="changeQty(${product.id}, 1)">+</button>
                </div>
                <div style="font-size: 0.8em; color: gray; margin-top: 5px;">
                    ${product.price} BYN/шт.
                </div>
            </td>
            <td>
                <b>${rowSum} BYN</b>
            </td>
        `;
        cartItemsContainer.appendChild(row);
    });

    totalSumElement.textContent = total;
}

// Функция изменения количества (change может быть +1 или -1)
function changeQty(id, change) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    // Находим товар
    const item = cart.find(p => p.id === id);

    if (item) {
        item.quantity += change;

        // Если количество стало 0 - удаляем товар
        if (item.quantity <= 0) {
            // Оставляем только те товары, у которых ID НЕ совпадает с текущим
            cart = cart.filter(p => p.id !== id);
        }
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    loadCart();
}

function checkout() {
    alert('Заказ оформлен и отправлен на сервер!');
}

loadCart();