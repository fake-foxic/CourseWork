const productsContainer = document.getElementById('products-grid');
const cartCountElement = document.getElementById('cart-count');

let allProducts = [];

function checkAuth() {
    const userMenu = document.getElementById('user-menu');
    if (!userMenu) return; 

    const userData = localStorage.getItem('user');

    if (userData) {
        userMenu.innerHTML = `<a href="profile.html" class="nav-btn">Личный кабинет</a>`;
    } else {
        userMenu.innerHTML = `<a href="auth.html" class="nav-btn">Войти / Регистрация</a>`;
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});

// Загрузка товаров с учетом всех фильтров
async function loadProducts(search = '', minPrice = '', maxPrice = '') {
    let url = `/products?search=${encodeURIComponent(search)}&minPrice=${minPrice}&maxPrice=${maxPrice}`;

    const response = await fetch(url);
    allProducts = await response.json();
    
    renderProducts();
    updateCartCount();
}

function renderProducts() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if(!productsContainer) return; // Защита, если не на главной
    
    productsContainer.innerHTML = '';

    allProducts.forEach(product => {
        const cartItem = cart.find(item => item.id === product.id);
        const quantity = cartItem ? cartItem.quantity : 0;

        const card = document.createElement('div');
        card.className = 'card';
        
        const buttonText = quantity > 0 ? `В корзине: ${quantity} шт. (+)` : 'В корзину';
        const buttonStyle = quantity > 0 ? 'background: #28a745;' : '';

        card.innerHTML = `
            <a href="product.html?id=${product.id}" style="text-decoration: none; color: inherit; display: block;">
                <img src="${product.image_url}" alt="${product.title}">
                <h3>${product.title}</h3>
            </a>
            <p>${product.description || 'Описание отсутствует'}</p>
            <div class="price">${product.price} BYN</div>
            <button style="${buttonStyle}" onclick="addToCart(${product.id})">${buttonText}</button>
        `;
        productsContainer.appendChild(card);
    });
}

function addToCart(id) {
    const product = allProducts.find(p => p.id === id);
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    const existingItem = cart.find(item => item.id === id);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    renderProducts();
}

function updateCartCount() {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartCountElement) cartCountElement.textContent = count;
}

// Функция поиска (собирает данные из всех инпутов)
function searchProducts() {
    const searchValue = document.getElementById('search-input').value.trim();
    const minPrice = document.getElementById('min-price').value;
    const maxPrice = document.getElementById('max-price').value;

    loadProducts(searchValue, minPrice, maxPrice);
}

const searchInput = document.getElementById('search-input');
if(searchInput) {
    searchInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') searchProducts();
    });
}

// Запуск загрузки товаров только если контейнер существует
if(productsContainer) {
    loadProducts();
}

function showToast(message, type = 'info') {
    let container = document.getElementById('notification-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'notification-container';
        document.body.appendChild(container);
    }

    // Проверка на дубликаты
    const existingToasts = container.querySelectorAll('.toast');
    for (let t of existingToasts) {
        if (t.innerText.includes(message)) return;
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span style="font-size: 20px;">${type === 'success' ? '✅' : 'ℹ️'}</span>
        <div style="flex-grow:1;">${message}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 500);
    }, 5000);
}