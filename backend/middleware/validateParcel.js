const SERVICE_TYPES = ['standard', 'express'];

// Checks the POST /parcels body before any database call
module.exports = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const errors = [];

  if (!originHubId) errors.push('originHubId is required');
  if (typeof destinationCity !== 'string' || !destinationCity.trim()) {
    errors.push('destinationCity must not be empty');
  }
  if (weightKg === undefined || weightKg === null || weightKg === '' || Number.isNaN(Number(weightKg))) {
    errors.push('weightKg must be a number');
  }
  if (serviceType !== undefined && !SERVICE_TYPES.includes(serviceType)) {
    errors.push('serviceType must be standard or express');
  }

  if (errors.length) {
    return res.status(400).json({ success: false, message: errors.join(', '), errors });
  }
  next();
};
