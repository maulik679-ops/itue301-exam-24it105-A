const express = require('express');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const calculateCharge = require('../utils/charge');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

// POST /api/v1/parcels - customer books a parcel
router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, serviceType = 'standard' } = req.body;
    const weightKg = Number(req.body.weightKg);

    // (a) hub must exist and be operational
    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational' });
    }

    const customer = await Customer.findById(req.user.id);
    if (!customer) {
      return res.status(401).json({ success: false, message: 'Account no longer exists' });
    }

    // (b)(c) charge and trackingId are always made on the server
    const trackingId = `SP${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
    const parcel = await Parcel.create({
      trackingId,
      customerId: customer._id,
      originHubId: hub._id,
      destinationCity,
      weightKg,
      serviceType,
      charge: calculateCharge(weightKg, serviceType),
    });

    // Fire and forget: the listener runs in the background
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer.email,
    });

    res.status(201).json({ success: true, data: parcel });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/parcels - agent only, list all parcels newest first
router.get('/', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email');
    res.json({ success: true, count: parcels.length, data: parcels });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/parcels/my - logged-in customer's parcels, newest first
router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');
    res.json({ success: true, count: parcels.length, data: parcels });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/parcels/:id/cancel - owner only, and only while status is "booked"
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });

    if (String(parcel.customerId) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own parcels' });
    }
    if (parcel.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled' });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    res.json({ success: true, data: parcel });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/parcels/:id/status - agent only, one step forward at a time
router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ success: false, message: 'status is required' });

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });

    const current = FLOW.indexOf(parcel.status);
    if (current === -1) {
      return res.status(400).json({ success: false, message: `A ${parcel.status} parcel cannot be updated` });
    }
    if (FLOW.indexOf(status) !== current + 1) {
      const next = FLOW[current + 1] || 'none (already delivered)';
      return res.status(400).json({
        success: false,
        message: `Cannot move from ${parcel.status} to ${status}. Next allowed status: ${next}`,
      });
    }

    parcel.status = status;
    await parcel.save();
    await parcel.populate([
      { path: 'originHubId', select: 'name city' },
      { path: 'customerId', select: 'name email' },
    ]);

    res.json({ success: true, data: parcel });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
