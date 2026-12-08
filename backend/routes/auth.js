const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const router = express.Router();

const publicUser = (c) => ({ id: c._id, name: c.name, email: c.email, phone: c.phone, role: c.role });

// POST /api/v1/auth/register - role is always "customer", whatever the client sends
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const hashed = await bcrypt.hash(String(password), 10);
    const customer = await Customer.create({ name, email, password: hashed, phone, role: 'customer' });

    res.status(201).json({ success: true, data: publicUser(customer) });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/auth/login - returns a JWT (id + role) valid for 1 hour
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const customer = await Customer.findOne({ email: String(email).toLowerCase() }).select('+password');
    const ok = customer && (await bcrypt.compare(String(password), customer.password));
    if (!ok) {
      return res.status(401).json({ success: false, message: 'Incorrect email or password' });
    }

    const token = jwt.sign({ id: customer._id, role: customer.role }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });
    res.status(200).json({ success: true, token, customer: publicUser(customer) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
