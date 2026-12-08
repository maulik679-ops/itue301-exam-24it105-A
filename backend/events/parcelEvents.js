const EventEmitter = require('events');

class ParcelEvents extends EventEmitter {}

// One shared instance for the whole app
module.exports = new ParcelEvents();
