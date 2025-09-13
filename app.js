const mongoose = require('mongoose');

mongoose.connect(
  'mongodb+srv://prithvi:prithvi@geofencecluster.nfcx94a.mongodb.net/geo-fence-db?retryWrites=true&w=majority&appName=GeoFenceCluster'
).then(() => {
  console.log('✅ Connected to MongoDB Atlas');
}).catch((error) => {
  console.error('❌ MongoDB connection error:', error);
});



const locationSchema = new mongoose.Schema({
  lat: Number,
  lon: Number,
  status: String,
  timestamp: { type: Date, default: Date.now }
});

const Location = mongoose.model('Location', locationSchema);

const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

const safeZone = {
  lat: 17.385044,
  lon: 78.486671,
  radius: 500
};

const toRad = deg => deg * Math.PI / 180;

function isInsideGeoFence(userLat, userLon) {
  const R = 6371000;
  const dLat = toRad(safeZone.lat - userLat);
  const dLon = toRad(safeZone.lon - userLon);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(userLat)) * Math.cos(toRad(safeZone.lat)) *
            Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return distance <= safeZone.radius;
}

app.post('/location', async (req, res) => {
  const { lat, lon } = req.body;
  if (!lat || !lon) {
    return res.status(400).json({ error: 'Missing coordinates' });
  }


// ✅ Step 1: Define center point
const center = {
  lat: 17.385044,
  lon: 78.486671
};

// ✅ Step 2: Convert degrees to radians
const toRad = deg => deg * Math.PI / 180;

// ✅ Step 3: Calculate distance using Haversine formula
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// ✅ Step 4: Determine zone
const distance = getDistance(lat, lon, center.lat, center.lon);
let zone = '';
let alertMessage = '';

if (distance <= 800) {
  zone = 'green';
} else if (distance <= 1000) {
  zone = 'yellow';
  alertMessage = '⚠️ Caution: Tourist entered yellow zone. Notify guide.';
} else {
  zone = 'red';
  alertMessage = '🚨 Emergency: Tourist entered red zone. Trigger rescue protocol.';
}

// ✅ Step 5: Save to MongoDB
const newEntry = new Location({
  lat,
  lon,
  status: zone,
  alert: alertMessage
});

await newEntry.save();

// ✅ Step 6: Respond to frontend
res.json({ zone, alert: alertMessage });
  

  const status = isInsideGeoFence(lat, lon) ? 'safe' : 'danger';
  const alert = status === 'danger';

  try {
    const newEntry = new Location({ lat, lon, status, alert });
    await newEntry.save();
    res.json({ status, alert });
  } catch (err) {
    console.error('Error saving to MongoDB:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});