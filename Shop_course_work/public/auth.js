// Функция переключения между формами входа и регистрации
function toggleAuth(type) {
    const loginSection = document.getElementById('login-section');
    const regSection = document.getElementById('register-section');

    if (type === 'register') {
        loginSection.classList.add('hidden');
        regSection.classList.remove('hidden');
    } else {
        loginSection.classList.remove('hidden');
        regSection.classList.add('hidden');
    }
}

// Функция "Показать пароль"
function togglePasswordVisibility(inputId1, inputId2 = null) {
    const input1 = document.getElementById(inputId1);
    if (input1.type === "password") {
        input1.type = "text";
    } else {
        input1.type = "password";
    }

    // Если передан второй ID (для повтора пароля), меняем и его
    if (inputId2) {
        const input2 = document.getElementById(inputId2);
        input2.type = input1.type;
    }
}

// Обработка регистрации
document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault(); // Остановка перезагрузки страницы

    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-password-confirm').value;

    // Проверка
    if (password !== confirmPassword) {
        alert('Пароли не совпадают! Проверьте ввод.');
        return; // Остановка отправки на сервер
    }

    try {
        const response = await fetch('http://localhost:3000/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            alert('Регистрация успешна! Теперь вы можете войти.');
            toggleAuth('login'); // Переход на форму входа
            document.getElementById('register-form').reset();
        } else {
            alert(data.error || 'Ошибка при регистрации');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка связи с сервером');
    }
});

// Обработка входа (Логин)
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch('http://localhost:3000/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            alert('Вход успешен!');
            // Сохранение "пропуска" (токена) и данные юзера в память браузера
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            
            // Перенаправление на главную страницу
            window.location.href = 'index.html';
        } else {
            alert(data.error || 'Неверный email или пароль');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка связи с сервером');
    }
});

