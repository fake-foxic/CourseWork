const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Настройки подключения к базе данных
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',       
  database: 'myShop',     
  password: 'f3gk10*C',
  port: 5432,
});

const JWT_SECRET = 'super-secret-key-for-coursework'; // Секретный ключ для токенов

// 1. Регистрация
app.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Проверка, есть ли уже такой email
    const userExists = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
    }

    // Шифрование пароля
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Добавление в БД
    const newUser = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, role',
      [name, email, passwordHash]
    );

    res.status(201).json({ message: 'Регистрация успешна', user: newUser.rows[0] });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Ошибка сервера при регистрации' });
  }
});

// 2. Логин
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Поиск пользователя по email
    const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ error: 'Неверный email или пароль' });
    }

    const user = userResult.rows[0];

    // Сравнение паролей
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Неверный email или пароль' });
    }

    // Создание JWT токена
    const token = jwt.sign(
      { id: user.id, role: user.role }, 
      JWT_SECRET, 
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Вход успешен',
      token: token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Ошибка сервера при входе' });
  }
});

// Маршруты (API)
// Получить список товаров (с возможностью поиска)
app.get('/products', async (req, res) => {
  try {
    const { search, minPrice, maxPrice } = req.query; 

    let query = 'SELECT * FROM products WHERE 1=1'; // Хитрость для удобного добавления "AND"
    let params = [];
    let paramIndex = 1;

    // Если есть поиск по названию
    if (search) {
      query += ` AND title ILIKE $${paramIndex}`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    // Если указана минимальная цена
    if (minPrice) {
      query += ` AND price >= $${paramIndex}`;
      params.push(minPrice);
      paramIndex++;
    }

    // Если указана максимальная цена
    if (maxPrice) {
      query += ` AND price <= $${paramIndex}`;
      params.push(maxPrice);
      paramIndex++;
    }

    query += ' ORDER BY id ASC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Ошибка сервера');
  }
});

// Получить товар + его отзывы + посчитать рейтинг
app.get('/products/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const productResult = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    
    if (productResult.rows.length === 0) {
      return res.status(404).json({ error: 'Товар не найден' });
    }
    const product = productResult.rows[0];

    const reviewsResult = await pool.query(
      'SELECT * FROM reviews WHERE product_id = $1 ORDER BY id DESC', 
      [id]
    );
    const reviews = reviewsResult.rows;

    let averageRating = 0;
    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
      averageRating = (sum / reviews.length).toFixed(1);
    }
    res.json({
      ...product,
      rating: averageRating,
      reviews: reviews
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Ошибка сервера');
  }
});

// Оформление заказа
app.post('/order', async (req, res) => {
  const client = await pool.connect();
  try {
    const { user_id, name, phone, email, delivery_type, address, payment_type, comment, items, total } = req.body;

    await client.query('BEGIN');
    
    const sqlInsertOrder = `
        INSERT INTO orders 
        (user_id, customer_name, customer_phone, email, delivery_type, address, payment_type, comment, total_price) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
        RETURNING id
    `;
    // user_id на первом место в массиве
    const orderValues = [user_id || null, name, phone, email, delivery_type, address, payment_type, comment, total];
    
    const orderRes = await client.query(sqlInsertOrder, orderValues);
    const orderId = orderRes.rows[0].id;

    for (const item of items) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity) VALUES ($1, $2, $3)',
        [orderId, item.id, item.quantity]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Заказ успешен', orderId: orderId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Ошибка заказа:', err);
    res.status(500).send('Ошибка сервера при создании заказа');
  } finally {
    client.release();
  }
});

// Получение истории заказов для личного кабинета
app.get('/orders/user/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM orders WHERE user_id = $1 ORDER BY id DESC', [id]);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Ошибка сервера');
  }
});

// Добавить отзыв
app.post('/reviews', async (req, res) => {
  try {
    const { product_id, author, rating, text } = req.body;
    
    await pool.query(
      'INSERT INTO reviews (product_id, author, rating, text) VALUES ($1, $2, $3, $4)',
      [product_id, author, rating, text]
    );
    
    res.json({ message: 'Отзыв добавлен' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Ошибка при добавлении отзыва');
  }
});

// Получить историю заказов конкретного пользователя
app.get('/orders/user/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Поиск всех заказов, где user_id совпадает, сортировка от новых к старым
    const result = await pool.query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY id DESC',
      [id]
    );
    
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Ошибка сервера при получении истории заказов');
  }
});

app.patch('/order/:id/pay', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('UPDATE orders SET status = $1 WHERE id = $2', ['Оплачен', id]);
    
    if (result.rowCount === 0) {
        return res.status(404).send('Заказ не найден');
    }
    
    res.json({ message: 'Статус обновлен на Оплачен' });
  } catch (err) {
    console.error("Ошибка PATCH:", err.message);
    res.status(500).send(err.message);
  }
});

// Админ: Получить все заказы
app.get('/admin/orders', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM orders ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).send('Ошибка сервера');
  }
});

// Админ: Изменить статус любого заказа
app.patch('/admin/orders/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    await pool.query('UPDATE orders SET status = $1 WHERE id = $2', [status, id]);
    res.json({ message: 'Статус успешно изменен' });
  } catch (err) {
    res.status(500).send('Ошибка сервера');
  }
});

// Получить список товаров в конкретном заказе (с названиями и фото)
app.get('/order-items/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const query = `
      SELECT oi.product_id, p.title, p.image_url 
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = $1
    `;
    const result = await pool.query(query, [orderId]);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Ошибка при получении товаров заказа');
  }
});

// Запуск сервера на порту 3000
app.listen(3000, () => {
  console.log('Сервер запущен на порту 3000');
});