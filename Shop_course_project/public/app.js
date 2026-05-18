const productsContainer = document.getElementById('products-grid');
const cartCountElement = document.getElementById('cart-count');

let allProducts = [];

// Загрузка товаров
async function loadProducts(search = '') {
    let url = '/products';
    if (search) {
        url += `?search=${encodeURIComponent(search)}`;
    }

    const response = await fetch(url);
    allProducts = await response.json();
    
    renderProducts();
    updateCartCount();
}

// Отрисовка карточек
function renderProducts() {
    // Смотрит в текущую корзину, чтобы проверить, что уже куплено
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    productsContainer.innerHTML = '';

    allProducts.forEach(product => {
        // Поиск товара в корзине
        const cartItem = cart.find(item => item.id === product.id);
        const quantity = cartItem ? cartItem.quantity : 0;

        const card = document.createElement('div');
        card.className = 'card';
        
        const buttonText = quantity > 0 
            ? `В корзине: ${quantity} шт. (+)` 
            : 'В корзину';
            
        const buttonStyle = quantity > 0 ? 'background: #28a745;' : '';

        card.innerHTML = `
            <!-- Ссылка на страницу товара -->
            <a href="product.html?id=${product.id}" style="text-decoration: none; color: inherit; display: block;">
                <img src="${product.image_url}" alt="${product.title}">
                <h3>${product.title}</h3>
            </a>
            
            <p>${product.description || 'Описание отсутствует'}</p>
            <div class="price">${product.price} BYN</div>
            
            <!-- Кнопка остается как была -->
            <button style="${buttonStyle}" onclick="addToCart(${product.id})">${buttonText}</button>
        `;
        productsContainer.appendChild(card);
    });
}

// Добавление в корзину
function addToCart(id) {
    const product = allProducts.find(p => p.id === id);
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    // Проверка, есть ли уже такой товар
    const existingItem = cart.find(item => item.id === id);

    if (existingItem) {
        existingItem.quantity += 1;
        cart.push({ ...product, quantity: 1 });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    
    updateCartCount();
    renderProducts();
}

function updateCartCount() {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    // Подсчет общего количества
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartCountElement) {
        cartCountElement.textContent = count;
    }
}

// Функция, которую вызывает кнопка "Найти"
function searchProducts() {
    const input = document.getElementById('search-input');
    const value = input.value.trim();
    loadProducts(value);
}

// Поиск по нажатию Enter в поле ввода
document.getElementById('search-input').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        searchProducts();
    }
});

loadProducts();