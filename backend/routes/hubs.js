const express = require('express');
const Hub = require('../models/Hub');
const cache = require('../utils/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const HUBS_KEY = 'hubs:all';

// GET /api/v1/hubs - public, cached for 60s. X-Cache shows HIT or MISS.
router.get('/', async (req, res, next) => {
  try {
    const cached = cache.get(HUBS_KEY);
    if (cached !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.json({ success: true, count: cached.length, data: cached });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(HUBS_KEY, hubs);
    res.set('X-Cache', 'MISS');
    res.json({ success: true, count: hubs.length, data: hubs });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/hubs/:id - agent only, toggles isOperational and clears the cache
router.patch('/:id', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) return res.status(404).json({ success: false, message: 'Hub not found' });

    hub.isOperational = !hub.isOperational;
    await hub.save();
    cache.del(HUBS_KEY); // next GET will be a MISS and show the new value

    res.json({ success: true, data: hub });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
