// Получение ID из URL
const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get('id');

const cartCountElement = document.getElementById('cart-count');

async function loadProduct() {
    if (!productId) {
        document.querySelector('main').innerHTML = '<h2>Товар не выбран</h2>';
        return;
    }

    try {
        const response = await fetch(`/products/${productId}`);
        if (!response.ok) throw new Error('Товар не найден');
        
        const product = await response.json();

        document.getElementById('p-img').src = product.image_url;
        document.getElementById('p-title').textContent = product.title;
        document.getElementById('p-price').textContent = product.price;
        document.getElementById('p-desc').textContent = product.full_description || product.description; 

        // Рейтинг приходит подсчитанный сервером
        document.getElementById('p-rating').textContent = product.rating || 'Нет оценок';

        // Отзывы
        const reviewsList = document.getElementById('reviews-list');
        const reviewsCount = document.getElementById('reviews-count');
        
        reviewsList.innerHTML = '';
        
        // Массив отзывов, который прислал сервер
        const reviews = product.reviews || [];
        reviewsCount.textContent = reviews.length;

        if (reviews.length === 0) {
            reviewsList.innerHTML = '<p>Пока нет отзывов. Будьте первым!</p>';
        } else {
            reviews.forEach(review => {
                const div = document.createElement('div');
                div.className = 'review';
                div.innerHTML = `
                    <div class="review-author">${review.author} <span style="font-weight:normal; color:#888; font-size:0.8em;">(${new Date(review.created_at).toLocaleDateString()})</span></div>
                    <div style="color: #ffc107;">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</div>
                    <p>${review.text}</p>
                `;
                reviewsList.appendChild(div);
            });
        }
        
        // Характеристики (разбиение строки по точке с запятой)
        const specsList = document.getElementById('p-specs');
        if (product.specs) {
            const specsArray = product.specs.split(';');
            specsArray.forEach(spec => {
                const li = document.createElement('li');
                li.textContent = spec.trim();
                specsList.appendChild(li);
            });
        } else {
            specsList.innerHTML = '<li>Нет данных</li>';
        }

        // Кнопка "В корзину"
        const btn = document.getElementById('add-btn');
        btn.onclick = () => addToCart(product);

        // Показ контента
        document.getElementById('loading').style.display = 'none';
        document.getElementById('product-content').classList.remove('hidden');
        document.getElementById('reviews-block').classList.remove('hidden');
        
        updateCartButton(product.id); // Проверка, может он уже в корзине
        
        // Настройка формы отзыва
        setupReviewForm();

    } catch (err) {
        document.querySelector('main').innerHTML = `<h2>Ошибка: ${err.message}</h2>`;
    }
}

// Функция автозаполнения имени автора, если он авторизован
function setupReviewForm() {
    const userData = localStorage.getItem('user');
    const authorInput = document.getElementById('review-author');

    if (userData && authorInput) {
        const user = JSON.parse(userData);
        authorInput.value = user.name;
        authorInput.readOnly = true;
        authorInput.style.backgroundColor = "#f0f0f0";
        authorInput.title = "Имя заполнено из вашего профиля";
    }
}

// Логика корзины
function addToCart(product) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    updateCartButton(product.id);
    alert('Товар добавлен!');
}

function updateCartCount() {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartCountElement) cartCountElement.textContent = count;
}

function updateCartButton(id) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const item = cart.find(p => p.id == id);
    const btn = document.getElementById('add-btn');

    if (item) {
        btn.textContent = `В корзине: ${item.quantity} шт. (+1)`;
        btn.style.background = "#28a745";
    } else {
        btn.textContent = "В корзину";
    }
}

async function submitReview() {
    const author = document.getElementById('review-author').value;
    const rating = document.getElementById('review-rating').value;
    const text = document.getElementById('review-text').value;

    if (!text.trim()) {
        alert('Пожалуйста, напишите текст отзыва');
        return;
    }

    try {
        const response = await fetch('/reviews', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                product_id: productId, 
                author,
                rating,
                text
            })
        });

        if (response.ok) {
            alert('Спасибо за отзыв!');
            // Очистка формы (имя автора останется, если он в системе)
            document.getElementById('review-text').value = '';
            loadProduct();
        } else {
            alert('Ошибка при отправке');
        }
    } catch (err) {
        console.error(err);
        alert('Ошибка сети');
    }
}

// Запуск
loadProduct();
updateCartCount();