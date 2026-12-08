const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulates sending an SMS (2 seconds). Runs in the background, never blocks the API.
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(`[NOTIFY] start ${new Date().toISOString()} - ${trackingId} to ${destinationCity} (${email})`);
    await delay(2000);
    console.log(`[NOTIFY] done ${new Date().toISOString()} - ${trackingId}`);
  } catch (err) {
    console.error('[NOTIFY] failed:', err.message);
  }
});
