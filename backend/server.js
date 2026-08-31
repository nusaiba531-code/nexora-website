const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const Admin = require('./models/Admin');
const authRoutes = require('./routes/authRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');

const app = express();

// Security and Parsers
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Basic Rate Limiting for Public Submissions (prevents spam abuse)
const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // limit each IP to 15 inquiries per windowMs
  message: { success: false, message: 'Too many requests created from this IP, please try again after 15 minutes.' }
});

// Serve static frontend files directly
app.use(express.static(path.join(__dirname, '../frontend')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/inquiries', inquiryLimiter, inquiryRoutes);

// Explicit routes for SPA/Multi-page handling
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/admin.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Seed default admin if none exists
async function seedDefaultAdmin() {
  try {
    const existing = await Admin.findOne();
    if (!existing) {
      const email = process.env.ADMIN_DEFAULT_EMAIL || 'admin@nexora.studio';
      const password = process.env.ADMIN_DEFAULT_PASSWORD || 'AdminSecure2026!';
      await Admin.create({ email, password });
      console.log(`[AUTH] Default admin created: ${email}`);
    }
  } catch (err) {
    console.error('[AUTH] Admin seeding error:', err.message);
  }
}

// Database Connection & Server Init
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nexora';

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('[DB] Connected to MongoDB database successfully.');
    await seedDefaultAdmin();
    app.listen(PORT, () => {
      console.log(`[SERVER] Nexora API listening on http://localhost:${PORT}`);
      console.log(`[ADMIN] Dashboard available at http://localhost:${PORT}/admin`);
    });
  })
  .catch((err) => {
    console.error('[DB] MongoDB connection failure:', err.message);
    process.exit(1);
  });