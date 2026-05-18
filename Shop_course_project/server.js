const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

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

// Маршруты (API)
// Получить список товаров (с возможностью поиска)
app.get('/products', async (req, res) => {
  try {
    const { search } = req.query; 

    let query = 'SELECT * FROM products';
    let params = [];

    if (search) {
      query += ' WHERE title ILIKE $1';
      params.push(`%${search}%`);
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
    const { 
        name, 
        phone, 
        email, 
        delivery_type, 
        address, 
        payment_type, 
        comment, 
        items, 
        total 
    } = req.body;

    await client.query('BEGIN');
    const sqlInsertOrder = `
        INSERT INTO orders 
        (customer_name, customer_phone, email, delivery_type, address, payment_type, comment, total_price) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
        RETURNING id
    `;
    const orderValues = [name, phone, email, delivery_type, address, payment_type, comment, total];
    
    const orderRes = await client.query(sqlInsertOrder, orderValues);
    const orderId = orderRes.rows[0].id;

    for (const item of items) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity) VALUES ($1, $2, $3)',
        [orderId, item.id, item.quantity]
      );
    }

    await client.query('COMMIT');
    
    console.log(`Заказ №${orderId} успешно создан!`);
    res.json({ message: 'Заказ успешен', orderId: orderId });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Ошибка при создании заказа:', err);
    res.status(500).send('Ошибка сервера при создании заказа');
  } finally {
    client.release();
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

// Запуск сервера на порту 3000
app.listen(3000, () => {
  console.log('Сервер запущен на порту 3000');
});