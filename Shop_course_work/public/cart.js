const cartItemsContainer = document.getElementById('cart-items');
const totalSumElement = document.getElementById('total-sum');

function loadCart() {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<tr><td colspan="4" style="text-align:center;">Корзина пуста</td></tr>';
        totalSumElement.textContent = 0;
        return;
    }

    cart.forEach((product) => {
        const rowSum = product.price * product.quantity;
        total += rowSum;

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <a href="product.html?id=${product.id}" style="display: flex; align-items: center; text-decoration: none; color: inherit;">
                    <img src="${product.image_url}" width="50" style="margin-right: 10px; border-radius: 4px;">
                    <span style="font-weight: bold;">${product.title}</span>
                </a>
            </td>
            <td>
                <div style="display: flex; align-items: center; gap: 5px;">
                    <button class="qty-btn" onclick="changeQty(${product.id}, -1)">-</button>
                    
                    <!-- Поле для ручного изменения количества -->
                    <input type="number" 
                           value="${product.quantity}" 
                           min="1" 
                           max="99" 
                           onchange="updateQtyDirectly(${product.id}, this.value)"
                           style="width: 45px; text-align: center; border: 1px solid #ccc; border-radius: 4px; padding: 3px;">
                    
                    <button class="qty-btn" onclick="changeQty(${product.id}, 1)">+</button>
                </div>
                <div style="font-size: 0.8em; color: gray; margin-top: 5px;">
                    ${product.price} BYN/шт.
                </div>
            </td>
            <td>
                <b>${rowSum} BYN</b>
            </td>
            
            <td style="text-align: center; vertical-align: middle;">
                <button onclick="removeItem(${product.id})" 
                        style="background: #fff0f0; border: 1px solid #ffcccc; cursor: pointer; color: #ff4d4d; 
                               width: 36px; height: 36px; border-radius: 6px; display: inline-flex; 
                               align-items: center; justify-content: center; transition: 0.2s;"
                        title="Удалить товар">
                    <span style="font-size: 18px; line-height: 1; pointer-events: none;">🗑</span>
                </button>
            </td>
        `;
        cartItemsContainer.appendChild(row);
    });

    totalSumElement.textContent = total;
}

// Изменение количества через кнопки +/-
function changeQty(id, change) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const item = cart.find(p => p.id === id);

    if (item) {
        item.quantity += change;
        // Количество не может упасть ниже 1 через кнопки
        if (item.quantity < 1) item.quantity = 1;
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    loadCart();
    if (typeof updateCartCount === 'function') updateCartCount();
}

// Прямое изменение количества через поле ввода
function updateQtyDirectly(id, value) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const item = cart.find(p => p.id === id);

    if (item) {
        let newQty = parseInt(value);
        // Если введено не число или меньше 1, сброс на 1
        if (isNaN(newQty) || newQty < 1) newQty = 1;
        item.quantity = newQty;
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    loadCart();
    if (typeof updateCartCount === 'function') updateCartCount();
}

// Функция полного удаления товара из корзины
function removeItem(id) {
    if (confirm('Удалить этот товар из корзины?')) {
        let cart = JSON.parse(localStorage.getItem('cart')) || [];
        cart = cart.filter(p => p.id !== id);
        localStorage.setItem('cart', JSON.stringify(cart));
        loadCart();
        if (typeof updateCartCount === 'function') updateCartCount();
    }
}

function checkout() {
    window.location.href = 'checkout.html';
}

loadCart();