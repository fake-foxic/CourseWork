let currentOrderToPay = null;

document.addEventListener('DOMContentLoaded', () => {
    // 1. Инициализация корзины и суммы
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const totalElement = document.getElementById('checkout-total');
    if (totalElement) totalElement.textContent = total;

    if (cart.length === 0) {
        alert("Корзина пуста");
        window.location.href = "index.html";
        return;
    }

    // 2. Автозаполнение данных профиля
    const userData = localStorage.getItem('user');
    if (userData) {
        const user = JSON.parse(userData);
        if (document.getElementById('name')) document.getElementById('name').value = user.name;
        if (document.getElementById('email')) document.getElementById('email').value = user.email;
    }

    // 3. Маска для номера телефона
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function (e) {
            let input = e.target;
            let numbersValue = input.value.replace(/\D/g, '');
            
            if (!numbersValue) {
                input.value = "";
                return;
            }

            if (["3", "37", "375"].indexOf(numbersValue) > -1) {
                 input.value = "+375";
                 return;
            }

            // Проверка кода оператора (первая цифра: 2, 3, 4)
            if (numbersValue.length >= 4) {
                const firstDigitOfCode = numbersValue[3];
                if (!['2', '3', '4'].includes(firstDigitOfCode)) {
                    numbersValue = numbersValue.substring(0, 3); 
                }
            }

            // Проверка всего кода (25, 29, 33, 44)
            if (numbersValue.length >= 5) {
                const code = numbersValue.substring(3, 5);
                const allowedCodes = ['29', '33', '44', '25'];
                if (!allowedCodes.includes(code)) {
                    numbersValue = numbersValue.substring(0, 4);
                }
            }

            // Форматирование
            let formattedValue = "+375";
            if (numbersValue.length > 3) {
                formattedValue += " (" + numbersValue.substring(3, 5);
            }
            if (numbersValue.length >= 6) {
                formattedValue += ") " + numbersValue.substring(5, 8);
            }
            if (numbersValue.length >= 9) {
                formattedValue += "-" + numbersValue.substring(8, 10);
            }
            if (numbersValue.length >= 11) {
                formattedValue += "-" + numbersValue.substring(10, 12);
            }
            input.value = formattedValue;
        });

        // Запрет на удаление префикса
        phoneInput.addEventListener('keydown', function(e) {
            if (e.key === 'Backspace' && e.target.value.length <= 4) {
                e.preventDefault();
            }
        });
    }

    // 4. Маски для банковской карты
    const cardInput = document.getElementById('card-number');
    const dateInput = document.getElementById('card-date');

    if (cardInput) {
        cardInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            let formatted = value.match(/.{1,4}/g)?.join(' ') || '';
            e.target.value = formatted;
        });
    }

    if (dateInput) {
        dateInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length >= 2) {
                let month = value.substring(0, 2);
                
                if (parseInt(month) > 12) month = "12"; // Если ввели >12 -> станет 12
                if (month === "00") month = "01";       // Если ввели 00 -> станет 01
                
                e.target.value = month + '/' + value.substring(2, 4);
            } else {
                e.target.value = value;
            }
        });
    }
});

// Функции управления модальным окном оплаты

// Показать окно оплаты + подгрузить карты
function showPaymentModal(orderId, amount) {
    currentOrderToPay = orderId;
    document.getElementById('modal-total').textContent = amount;
    
    // Проверка сохраненных карт
    const userData = localStorage.getItem('user');
    if (userData) {
        const user = JSON.parse(userData);
        const savedCards = JSON.parse(localStorage.getItem(`saved_cards_${user.id}`)) || [];
        
        if (savedCards.length > 0) {
            const selector = document.getElementById('saved-cards-selector');
            const select = document.getElementById('card-select');
            selector.classList.remove('hidden');
            
            select.innerHTML = '<option value="">-- Выберите карту --</option>';
            savedCards.forEach((card, index) => {
                select.innerHTML += `<option value="${index}">${card.masked}</option>`;
            });
        }
    }
     document.getElementById('payment-modal').classList.remove('hidden');
}

function closePaymentModal() {
    document.getElementById('payment-modal').classList.add('hidden');
}

// Автозаполнение полей при выборе карты
function fillCardData(index) {
    if (index === "") return;
    const user = JSON.parse(localStorage.getItem('user'));
    const savedCards = JSON.parse(localStorage.getItem(`saved_cards_${user.id}`)) || [];
    const card = savedCards[index];
    
    document.getElementById('card-number').value = card.masked;
    document.getElementById('card-date').value = "**/ **"; // Реальный срок не хранится
    document.getElementById('card-cvv').value = "***";     // CVV тоже не хранится
}

// Отправка заказа на сервер
async function submitOrder() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const name = document.getElementById('name').value;
    const phone = document.getElementById('phone').value;
    const email = document.getElementById('email').value;
    const deliveryRadio = document.querySelector('input[name="delivery"]:checked');
    const paymentRadio = document.querySelector('input[name="payment"]:checked');
    const address = document.getElementById('address').value;
    const comment = document.getElementById('comment').value;

    if (!name || !phone) {
        alert('Заполните обязательные поля (Имя и Телефон)');
        return;
    }

    // Проверка полноты номера телефона
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length !== 12) {
        alert('Введите номер телефона полностью');
        return;
    }

    const userData = localStorage.getItem('user');
    const currentUserId = userData ? JSON.parse(userData).id : null;

    const orderData = {
        user_id: currentUserId,
        name, phone, email,
        delivery_type: deliveryRadio ? deliveryRadio.value : 'pickup',
        address,
        payment_type: paymentRadio ? paymentRadio.value : 'cash',
        comment, items: cart, total
    };

    try {
        const response = await fetch('/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });

        if (response.ok) {
            const result = await response.json();
            if (paymentRadio && paymentRadio.value === 'online') {
                showPaymentModal(result.orderId, total);
            } else {
                alert(`Спасибо! Ваш заказ №${result.orderId} принят.`);
                localStorage.removeItem('cart');
                window.location.href = 'index.html';
            }
        } else {
            alert('Ошибка сервера при создании заказа');
        }
    } catch (err) {
        console.error(err);
        alert('Ошибка связи с сервером');
    }
}

async function processPayment() {
    const btn = document.getElementById('pay-button');
    const statusText = document.getElementById('payment-status');
    const cardNumber = document.getElementById('card-number').value;
    const saveCheck = document.getElementById('save-card-checkbox');

    if (cardNumber.length < 19) { alert("Введите полный номер карты"); return; }

    btn.disabled = true;
    btn.textContent = "Связь с банком...";

    // 1. Попытка сохранить карту
    try {
        const userData = localStorage.getItem('user');
        if (userData && saveCheck && saveCheck.checked) {
            const user = JSON.parse(userData);
            const masked = cardNumber.includes('*') ? cardNumber : `**** **** **** ${cardNumber.slice(-4)}`;
            
            // Загрузка списка или создание нового массива
            let cards = [];
            const existingData = localStorage.getItem(`saved_cards_${user.id}`);
            if (existingData) {
                cards = JSON.parse(existingData);
            }

            if (!cards.find(c => c.masked === masked)) {
                cards.push({ masked: masked });
                localStorage.setItem(`saved_cards_${user.id}`, JSON.stringify(cards));
                console.log("Карта сохранена");
            }
        }
    } catch (e) {
        console.error("Ошибка при сохранении карты:", e);
    }

    // 2. Сама оплата
    setTimeout(async () => {
        try {
            const response = await fetch(`/order/${currentOrderToPay}/pay`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' }
            });

            if (response.ok) {
                statusText.textContent = "Оплата прошла успешно!";
                statusText.style.color = "green";
                setTimeout(() => {
                    localStorage.removeItem('cart');
                    window.location.href = 'index.html';
                }, 1000);
            } else {
                throw new Error("Ошибка сервера");
            }
        } catch (err) {
            statusText.textContent = "Ошибка банка. Попробуйте еще раз.";
            statusText.style.color = "red";
            btn.disabled = false;
            btn.textContent = "Оплатить";
        }
    }, 2000);
}

// Переключение блока адреса
function toggleAddress() {
    const deliveryType = document.querySelector('input[name="delivery"]:checked').value;
    const addressBlock = document.getElementById('address-block');
    if (addressBlock) {
        if (deliveryType === 'delivery') {
            addressBlock.classList.remove('hidden');
        } else {
            addressBlock.classList.add('hidden');
        }
    }
}