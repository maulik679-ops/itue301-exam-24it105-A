// Run with: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');

const hubs = [
  { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Surat Sorting Centre', city: 'Surat', pincode: '395003', isOperational: true },
  { name: 'Anand Collection Point', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Vadodara Depot', city: 'Vadodara', pincode: '390001', isOperational: false },
];

const AGENT_EMAIL = 'agent@swiftparcel.in';
const AGENT_PASSWORD = 'Agent@123';

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    if ((await Hub.countDocuments()) === 0) {
      await Hub.insertMany(hubs);
      console.log(`Seeded ${hubs.length} hubs (Vadodara is not operational)`);
    } else {
      console.log('Hubs already exist, skipping');
    }

    if (!(await Customer.findOne({ email: AGENT_EMAIL }))) {
      await Customer.create({
        name: 'Delivery Agent',
        email: AGENT_EMAIL,
        password: await bcrypt.hash(AGENT_PASSWORD, 10),
        phone: '9000000000',
        role: 'agent',
      });
      console.log(`Created agent account: ${AGENT_EMAIL} / ${AGENT_PASSWORD}`);
    } else {
      console.log('Agent account already exists, skipping');
    }
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
