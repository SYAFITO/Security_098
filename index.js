const express = require('express');
const path = require('path');
const crypto = require('crypto');
const mysql = require('mysql2');
const app = express();
const port = 3000;

// middleware untuk JSON
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// koneksi ke database
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  port: 3307,
  password: 'Bismillah123',
  database: 'apikey_db'
});

db.connect((err) => {
  if (err) {
    console.error('❌ Database connection failed:', err);
  } else {
    console.log('✅ Connected to MySQL database');
  }
});

// halaman utama
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// endpoint untuk membuat API key baru
app.post('/create', (req, res) => {
  const key = crypto.randomBytes(16).toString('hex');
  const createdAt = new Date();

  const sql = 'INSERT INTO apikeys (apikey, created_at) VALUES (?, ?)';
  db.query(sql, [key, createdAt], (err) => {
    if (err) {
      console.error('❌ Error saving API key:', err);
      return res.status(500).json({ message: 'Failed to save API key' });
    }
    res.json({ apikey: key, message: 'API key saved successfully!' });
  });
});

// ✅ endpoint untuk validasi API key
app.post('/validate', (req, res) => {
  const { apikey } = req.body;

  if (!apikey) {
    return res.status(400).json({ message: 'API key is required' });
  }

  const sql = 'SELECT * FROM apikeys WHERE apikey = ?';
  db.query(sql, [apikey], (err, results) => {
    if (err) {
      console.error('❌ Database error during validation:', err);
      return res.status(500).json({ message: 'Server error' });
    }

    if (results.length === 0) {
      return res.status(401).json({ valid: false, message: 'Invalid API key' });
    }

    // valid
    res.json({ valid: true, message: 'API key is valid' });
  });
});

// 🔒 middleware untuk proteksi endpoint lain
function checkApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey) {
    return res.status(401).json({ message: 'API key missing in header' });
  }

  db.query('SELECT * FROM apikeys WHERE apikey = ?', [apiKey], (err, results) => {
    if (err) {
      console.error('❌ Error checking API key:', err);
      return res.status(500).json({ message: 'Server error' });
    }

    if (results.length === 0) {
      return res.status(403).json({ message: 'Invalid API key' });
    }

    next(); // lanjut ke endpoint berikutnya
  });
}

// contoh endpoint yang butuh API key
app.get('/protected', checkApiKey, (req, res) => {
  res.json({ message: 'Access granted. You are authorized!' });
});

app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});
