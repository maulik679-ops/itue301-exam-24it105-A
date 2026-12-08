const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables from .env
dotenv.config();

const app = express();

// Enable CORS and JSON body parsing
app.use(cors());
app.use(express.json());

// Basic health check endpoint
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true });
});

// Connect to MongoDB, then start the HTTP server
async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    app.listen(process.env.PORT, () => {
      console.log(`Server running on port ${process.env.PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
