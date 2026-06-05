const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const http = require('http');

const app = express();
const PORT = process.env.PORT || 3000;
const JAVA_SERVICE_URL = 'http://localhost:5000/predict';

app.use(cors());
app.use(express.json());

// Paths to data files
const METADATA_PATH = path.join(__dirname, 'data', 'disease_metadata.json');
const FACILITIES_PATH = path.join(__dirname, 'data', 'facilities.json');
const TRENDS_PATH = path.join(__dirname, 'data', 'trends.json');

// Ensure trends.json exists and seed if empty
function initializeTrends() {
  const dir = path.dirname(TRENDS_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(TRENDS_PATH)) {
    // Seed data representing cases from remote communities over the past 2 weeks
    const now = new Date();
    const seedData = [];
    const diseases = ['Malaria', 'Typhoid', 'Gastroenteritis', 'Bronchial Asthma', 'Fungal infection', 'Common Cold'];
    const regions = ['Chitindiva', 'Kazangarare', 'Kebvunde', 'Mwami', 'Karoi', 'Magunje'];
    
    // Create 45 historical records
    for (let i = 0; i < 45; i++) {
      const disease = diseases[Math.floor(Math.random() * diseases.length)];
      const region = regions[Math.floor(Math.random() * regions.length)];
      const date = new Date();
      date.setDate(now.getDate() - Math.floor(Math.random() * 14)); // random day in last 14 days
      
      let severity = 'Low';
      if (['Malaria', 'Typhoid', 'Bronchial Asthma'].includes(disease)) {
        severity = 'High';
      } else if (disease === 'Gastroenteritis') {
        severity = 'Medium';
      }

      seedData.push({
        disease,
        region,
        timestamp: date.toISOString(),
        severity
      });
    }

    fs.writeFileSync(TRENDS_PATH, JSON.stringify(seedData, null, 2));
    console.log('trends.json database initialized with historical seed records.');
  }
}

initializeTrends();

// Helper: Haversine formula to calculate distance between two coordinates in km
function getHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(1)); // return distance in km (rounded to 1 decimal place)
}

// REST Route: POST /api/predict
app.post('/api/predict', (req, res) => {
  const { symptoms, userLocation } = req.body;

  if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) {
    return res.status(400).json({ error: 'Symptoms array is required and must not be empty.' });
  }

  // Fallback coords: Chitindiva Village center if not provided
  const lat = userLocation && userLocation.latitude ? userLocation.latitude : -16.25;
  const lon = userLocation && userLocation.longitude ? userLocation.longitude : 29.85;

  // Make request to Java Downstream Service
  const postData = JSON.stringify({ symptoms });
  
  const javaReqOptions = {
    hostname: 'localhost',
    port: 5000,
    path: '/predict',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const javaReq = http.request(javaReqOptions, (javaRes) => {
    let rawData = '';
    javaRes.setEncoding('utf8');
    
    javaRes.on('data', (chunk) => { rawData += chunk; });
    
    javaRes.on('end', () => {
      try {
        if (javaRes.statusCode !== 200) {
          throw new Error(`Java service returned status code ${javaRes.statusCode}`);
        }
        
        const javaResult = JSON.parse(rawData);
        const predictedDisease = javaResult.disease;
        const confidence = javaResult.confidence;
        
        // Load metadata
        const metadata = JSON.parse(fs.readFileSync(METADATA_PATH, 'utf8'));
        const diseaseInfo = metadata[predictedDisease] || {
          severity: 'Medium',
          longevity: 'Unknown',
          medications: ['Generic treatment'],
          advice: ['Please seek professional medical consultation.']
        };

        // Load facilities and compute distances
        const facilities = JSON.parse(fs.readFileSync(FACILITIES_PATH, 'utf8'));
        const nearbyFacilities = facilities.map(f => {
          const dist = getHaversineDistance(lat, lon, f.latitude, f.longitude);
          return { ...f, distance: dist };
        }).sort((a, b) => a.distance - b.distance);

        const closestFacility = nearbyFacilities[0];
        
        // Record anonymous surveillance trend
        // Map user location to approximate nearest region based on closest clinic
        let regionName = 'Hurungwe Central';
        if (closestFacility.name.includes('Chitindiva')) regionName = 'Chitindiva';
        else if (closestFacility.name.includes('Kazangarare')) regionName = 'Kazangarare';
        else if (closestFacility.name.includes('Kebvunde')) regionName = 'Kebvunde';
        else if (closestFacility.name.includes('Mwami')) regionName = 'Mwami';
        else if (closestFacility.name.includes('Chidamoyo')) regionName = 'Chidamoyo';
        else if (closestFacility.name.includes('Magunje')) regionName = 'Magunje';
        else if (closestFacility.name.includes('Karoi')) regionName = 'Karoi';

        const newLog = {
          disease: predictedDisease,
          region: regionName,
          timestamp: new Date().toISOString(),
          severity: diseaseInfo.severity
        };

        // Append to trends file safely
        try {
          const trends = JSON.parse(fs.readFileSync(TRENDS_PATH, 'utf8'));
          trends.push(newLog);
          fs.writeFileSync(TRENDS_PATH, JSON.stringify(trends, null, 2));
        } catch (e) {
          console.error('Failed to log trend record:', e);
        }

        // Return enriched payload
        return res.json({
          disease: predictedDisease,
          confidence: parseFloat((confidence * 100).toFixed(1)), // Return as percentage (e.g. 98.5)
          metadata: diseaseInfo,
          nearbyFacilities: nearbyFacilities
        });

      } catch (err) {
        console.error('Error parsing prediction payload:', err);
        return res.status(500).json({ error: 'Failed to process ML prediction response.', details: err.message });
      }
    });
  });

  javaReq.on('error', (err) => {
    console.error('Error connecting to Java ML service:', err);
    return res.status(503).json({
      error: 'Java ML Prediction service is currently unavailable. Please verify it is running on port 5000.',
      details: err.message
    });
  });

  javaReq.write(postData);
  javaReq.end();
});

// REST Route: GET /api/facilities
app.get('/api/facilities', (req, res) => {
  const { lat, lon } = req.query;
  try {
    const facilities = JSON.parse(fs.readFileSync(FACILITIES_PATH, 'utf8'));
    
    if (lat && lon) {
      const latitude = parseFloat(lat);
      const longitude = parseFloat(lon);
      const enriched = facilities.map(f => {
        const dist = getHaversineDistance(latitude, longitude, f.latitude, f.longitude);
        return { ...f, distance: dist };
      }).sort((a, b) => a.distance - b.distance);
      return res.json(enriched);
    }
    
    return res.json(facilities);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load health facilities.', details: err.message });
  }
});

// REST Route: GET /api/trends
app.get('/api/trends', (req, res) => {
  try {
    const trends = JSON.parse(fs.readFileSync(TRENDS_PATH, 'utf8'));

    // 1. Count by disease
    const diseaseCounts = {};
    // 2. Count by region
    const regionCounts = {};
    // 3. Count by date (past 7 days)
    const dateCounts = {};
    
    const now = new Date();
    const past7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dateCounts[dateStr] = 0;
      past7Days.push(dateStr);
    }

    // Process logs
    trends.forEach(log => {
      // 1. Disease aggregate
      diseaseCounts[log.disease] = (diseaseCounts[log.disease] || 0) + 1;
      
      // 2. Region aggregate
      regionCounts[log.region] = (regionCounts[log.region] || 0) + 1;
      
      // 3. Daily trends (past 7 days check)
      const logDate = log.timestamp.split('T')[0];
      if (dateCounts.hasOwnProperty(logDate)) {
        dateCounts[logDate]++;
      }
    });

    // 4. Check for potential outbreaks
    // Outbreak definition: Region has > 3 cases of a HIGH severity disease (Malaria, Typhoid) in the last 7 days.
    const outbreakAlerts = [];
    const highSeverityCasesByRegion = {};

    trends.forEach(log => {
      const logDate = new Date(log.timestamp);
      const diffTime = Math.abs(now - logDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays <= 7 && log.severity === 'High') {
        const key = `${log.region}:${log.disease}`;
        highSeverityCasesByRegion[key] = (highSeverityCasesByRegion[key] || 0) + 1;
      }
    });

    Object.keys(highSeverityCasesByRegion).forEach(key => {
      const count = highSeverityCasesByRegion[key];
      if (count >= 3) {
        const [region, disease] = key.split(':');
        outbreakAlerts.push({
          region,
          disease,
          casesCount: count,
          alertLevel: count >= 5 ? 'CRITICAL' : 'WARNING',
          message: `${region} region is showing an unusual surge of ${count} ${disease} cases in the past week.`
        });
      }
    });

    // Format chart ready data
    const diseaseChart = Object.keys(diseaseCounts).map(name => ({ name, count: diseaseCounts[name] })).sort((a,b) => b.count - a.count);
    const regionChart = Object.keys(regionCounts).map(name => ({ name, count: regionCounts[name] })).sort((a,b) => b.count - a.count);
    const dailyChart = past7Days.map(date => ({ date: date.substring(5), count: dateCounts[date] }));

    return res.json({
      summary: {
        totalReports: trends.length,
        outbreakAlerts: outbreakAlerts
      },
      charts: {
        diseaseChart,
        regionChart,
        dailyChart
      }
    });

  } catch (err) {
    return res.status(500).json({ error: 'Failed to aggregate disease trends.', details: err.message });
  }
});

// REST Route: GET /api/health
app.get('/api/health', (req, res) => {
  // Check Node status and check Java health
  const statusPayload = {
    backend: 'UP',
    javaPredictor: 'DOWN',
    timestamp: new Date().toISOString()
  };

  const javaReq = http.request({
    hostname: 'localhost',
    port: 5000,
    path: '/health',
    method: 'GET'
  }, (javaRes) => {
    let data = '';
    javaRes.on('data', (c) => data += c);
    javaRes.on('end', () => {
      if (javaRes.statusCode === 200) {
        statusPayload.javaPredictor = 'UP';
      }
      return res.json(statusPayload);
    });
  });

  javaReq.on('error', () => {
    return res.json(statusPayload); // Return with DOWN for Java service
  });

  javaReq.end();
});

// Start Server
app.listen(PORT, () => {
  console.log(`Node.js API Gateway is listening on port ${PORT}`);
});
