// При загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Вывод суммы
    const totalElement = document.getElementById('checkout-total');
    if (totalElement) totalElement.textContent = total;

    // Если корзина пуста -> на главную
    if (cart.length === 0) {
        alert("Корзина пуста");
        window.location.href = "index.html";
    }
});

// Переключение Самовывоз / Доставка
function toggleAddress() {
    const deliveryType = document.querySelector('input[name="delivery"]:checked').value;
    const addressBlock = document.getElementById('address-block');
    const addressInput = document.getElementById('address');

    if (deliveryType === 'delivery') {
        addressBlock.classList.remove('hidden');
        addressInput.required = true;
    } else {
        addressBlock.classList.add('hidden');
        addressInput.required = false;
        addressInput.value = '';
    }
}

// Маска для номера телефона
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

        // Проверка кода оператора
        if (numbersValue.length >= 4) {
            const firstDigitOfCode = numbersValue[3];
            if (!['2', '3', '4'].includes(firstDigitOfCode)) {
                // Если ввели не ту цифру, удаляет
                numbersValue = numbersValue.substring(0, 3); 
            }
        }
        // Проверка всего кода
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

    // Запрет удалять "+375"
    phoneInput.addEventListener('keydown', function(e) {
        if (e.key === 'Backspace' && e.target.value.length <= 4) {
            e.preventDefault();
        }
    });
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

    if (cart.length === 0) {
        alert('Корзина пуста!');
        return;
    }
    if (!name || !phone) {
        alert('Заполните обязательные поля (Имя и Телефон)');
        return;
    }
    
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length !== 12) {
        alert('Пожалуйста, введите номер телефона полностью: +375 (XX) XXX-XX-XX');
        return;
    }

    const orderData = {
        name: name,
        phone: phone,
        email: email,
        delivery_type: deliveryRadio ? deliveryRadio.value : 'pickup',
        address: address,
        payment_type: paymentRadio ? paymentRadio.value : 'cash',
        comment: comment,
        items: cart,
        total: total
    };

    try {
        const response = await fetch('/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });

        if (response.ok) {
            const result = await response.json();
            alert(`Спасибо! Ваш заказ №${result.orderId} принят.`);
            
            // Очищаем корзину и возвращаем на главную
            localStorage.removeItem('cart');
            window.location.href = 'index.html';
        } else {
            alert('Ошибка сервера. Попробуйте позже.');
        }
    } catch (error) {
        console.error(error);
        alert('Ошибка сети или сервера');
    }
}