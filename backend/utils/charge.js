// charge = 50 + 20 x weightKg, x1.5 for express, rounded to the nearest rupee
module.exports = function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  return Math.round(serviceType === 'express' ? base * 1.5 : base);
};
