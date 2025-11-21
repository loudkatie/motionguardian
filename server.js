/**
 * MotionGuardian - Self-Teaching Spatial AI Agent
 *
 * An autonomous AI agent that learns motion patterns, adapts detection thresholds,
 * and takes meaningful action without human intervention.
 *
 * Key Features:
 * - Self-improving: Rolling baselines with adaptive thresholds
 * - Autonomous: Makes decisions independently based on learned patterns
 * - Real-time: Continuous learning from motion sensor streams
 * - Context-aware: References historical data for intelligent responses
 */

const express = require("express");
const bodyParser = require("body-parser");
const Redis = require("redis");
const Anthropic = require("@anthropic-ai/sdk");
require("dotenv").config();

// ===== CONFIGURATION & INITIALIZATION =====

const app = express();
app.use(bodyParser.json());
app.use(express.static(".")); // Serve HTML files

// Environment validation
const requiredEnv = ["REDIS_URL", "ANTHROPIC_API_KEY", "POSTMAN_WEBHOOK"];
const missingEnv = requiredEnv.filter(key => !process.env[key]);
if (missingEnv.length > 0) {
  console.error(`❌ Missing required environment variables: ${missingEnv.join(", ")}`);
  console.error("Please check your .env file");
  process.exit(1);
}

// Redis client with TLS (required for Upstash)
const redis = Redis.createClient({
  url: process.env.REDIS_URL,
  socket: {
    tls: true,
    rejectUnauthorized: false
  }
});

// Redis event handlers
redis.on("error", (err) => {
  console.error("❌ Redis connection error:", err.message);
});

redis.on("connect", () => {
  console.log("✓ Redis connected");
});

redis.on("ready", () => {
  console.log("✓ Redis ready");
});

// Initialize Redis connection
(async () => {
  try {
    await redis.connect();
  } catch (err) {
    console.error("❌ Failed to connect to Redis:", err);
    process.exit(1);
  }
})();

// Anthropic client - using latest Claude Sonnet 4.5
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

// Postman webhook for caregiver notifications
const POSTMAN_WEBHOOK = process.env.POSTMAN_WEBHOOK;

// Agent configuration
const AGENT_CONFIG = {
  learningWindowSize: 100, // Keep last 100 motion events
  minSamplesForAdaptive: 10, // Minimum samples before using adaptive thresholds
  baselineThreshold: 5.0, // Initial fixed threshold
  adaptiveStdDevMultiplier: 2.5, // Number of std deviations for adaptive threshold
  anomalyCooldown: 5000, // Milliseconds between anomaly reports
  modelName: "claude-sonnet-4-5-20250929" // Latest Claude Sonnet 4.5
};

// Agent state
const agentState = {
  totalEvents: 0,
  totalAnomalies: 0,
  lastAnomalyTime: 0,
  startTime: Date.now()
};

// ===== REDIS KEYS =====
const KEYS = {
  motionHistory: "motion:history",
  anomalyHistory: "anomaly:history",
  statistics: "motion:statistics",
  agentMetadata: "agent:metadata"
};

// ===== HELPER FUNCTIONS =====

/**
 * Calculate statistical measures from motion history
 */
async function calculateStatistics() {
  try {
    const historyJson = await redis.lRange(KEYS.motionHistory, 0, AGENT_CONFIG.learningWindowSize - 1);

    if (historyJson.length === 0) {
      return null;
    }

    const values = historyJson.map(json => {
      const data = JSON.parse(json);
      return data.vector;
    });

    const n = values.length;
    const mean = values.reduce((sum, val) => sum + val, 0) / n;

    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);

    const sorted = [...values].sort((a, b) => a - b);
    const median = n % 2 === 0
      ? (sorted[n/2 - 1] + sorted[n/2]) / 2
      : sorted[Math.floor(n/2)];

    return {
      count: n,
      mean,
      stdDev,
      median,
      min: Math.min(...values),
      max: Math.max(...values),
      adaptiveThreshold: mean + (stdDev * AGENT_CONFIG.adaptiveStdDevMultiplier)
    };
  } catch (err) {
    console.error("Error calculating statistics:", err);
    return null;
  }
}

/**
 * Determine if motion is anomalous based on adaptive or fixed threshold
 */
async function isAnomaly(vector, baseline, diff) {
  const stats = await calculateStatistics();

  // Use adaptive threshold if we have enough samples
  if (stats && stats.count >= AGENT_CONFIG.minSamplesForAdaptive) {
    const zScore = Math.abs(vector - stats.mean) / (stats.stdDev || 1);
    const isAnomalous = zScore > AGENT_CONFIG.adaptiveStdDevMultiplier;

    console.log(`📊 Adaptive detection: z-score=${zScore.toFixed(2)}, threshold=${AGENT_CONFIG.adaptiveStdDevMultiplier}, anomaly=${isAnomalous}`);

    return {
      isAnomaly: isAnomalous,
      method: "adaptive",
      zScore,
      threshold: stats.adaptiveThreshold,
      stats
    };
  }

  // Fall back to fixed threshold for initial learning phase
  const isAnomalous = diff > AGENT_CONFIG.baselineThreshold;
  console.log(`📊 Fixed threshold detection: diff=${diff.toFixed(2)}, threshold=${AGENT_CONFIG.baselineThreshold}, anomaly=${isAnomalous}`);

  return {
    isAnomaly: isAnomalous,
    method: "fixed",
    diff,
    threshold: AGENT_CONFIG.baselineThreshold,
    stats: null
  };
}

/**
 * Generate context-aware caregiver message using Claude
 */
async function generateCaregiverMessage(anomalyData) {
  const { vector, baseline, diff, detection, stats } = anomalyData;

  // Get recent anomaly history for context
  const recentAnomaliesJson = await redis.lRange(KEYS.anomalyHistory, 0, 4);
  const recentAnomalies = recentAnomaliesJson.map(json => JSON.parse(json));

  const timeSinceStart = Math.floor((Date.now() - agentState.startTime) / 1000 / 60); // minutes

  // Build context-rich prompt
  const contextInfo = [];

  if (stats) {
    contextInfo.push(`Statistical Learning: Mean=${stats.mean.toFixed(1)}, StdDev=${stats.stdDev.toFixed(1)}, Samples=${stats.count}`);
    contextInfo.push(`Detection Method: Adaptive (z-score=${detection.zScore.toFixed(2)})`);
  } else {
    contextInfo.push(`Detection Method: Fixed threshold (initial learning phase)`);
  }

  if (recentAnomalies.length > 1) {
    contextInfo.push(`Historical Pattern: ${recentAnomalies.length} anomalies detected in recent history`);
  }

  contextInfo.push(`Agent Runtime: ${timeSinceStart} minutes, ${agentState.totalEvents} total motion events analyzed`);

  const prompt = `You are MotionGuardian, a self-teaching spatial AI agent that learns motion patterns and proactively monitors for safety concerns.

CURRENT ANOMALY DETECTED:
- Motion vector: ${vector.toFixed(2)}
- Expected baseline: ${baseline.toFixed(2)}
- Deviation: ${diff.toFixed(2)}

AGENT LEARNING CONTEXT:
${contextInfo.join("\n")}

TASK:
Write a brief, calm, non-medical message to a caregiver suggesting they check in. The message should:
1. Be reassuring but prompt action
2. Reference that you've been learning their patterns (if applicable)
3. Be specific about what you detected
4. Keep it under 2 sentences
5. Sound natural and caring, not robotic

DO NOT use medical terminology or diagnosis language.`;

  try {
    const completion = await anthropic.messages.create({
      model: AGENT_CONFIG.modelName,
      max_tokens: 100,
      temperature: 0.7,
      messages: [{ role: "user", content: prompt }]
    });

    return completion.content[0].text.trim();
  } catch (err) {
    console.error("❌ Claude API error:", err.message);
    // Fallback message if API fails
    return "I detected unusual motion patterns. You might want to check in to make sure everything is okay.";
  }
}

/**
 * Send notification via Postman webhook
 */
async function sendNotification(message) {
  try {
    const response = await fetch(POSTMAN_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: process.env.CAREGIVER_PHONE || "+1XXXXXXXXXX",
        message: message,
        timestamp: new Date().toISOString(),
        source: "MotionGuardian AI Agent"
      })
    });

    if (!response.ok) {
      console.error(`❌ Postman webhook failed: ${response.status}`);
      return false;
    }

    console.log("✓ Notification sent via Postman webhook");
    return true;
  } catch (err) {
    console.error("❌ Notification error:", err.message);
    return false;
  }
}

// ===== API ENDPOINTS =====

/**
 * POST /learn - Continuous learning endpoint
 * Stores motion data for statistical learning
 */
app.post("/learn", async (req, res) => {
  try {
    const { vector, timestamp } = req.body;

    if (typeof vector !== "number" || !timestamp) {
      return res.status(400).json({ error: "Invalid request: vector (number) and timestamp required" });
    }

    // Store motion event in history (keep window size limited)
    const eventData = JSON.stringify({ vector, timestamp });
    await redis.lPush(KEYS.motionHistory, eventData);
    await redis.lTrim(KEYS.motionHistory, 0, AGENT_CONFIG.learningWindowSize - 1);

    agentState.totalEvents++;

    // Calculate updated statistics
    const stats = await calculateStatistics();

    res.json({
      ok: true,
      learned: true,
      totalEvents: agentState.totalEvents,
      stats: stats ? {
        mean: stats.mean.toFixed(2),
        stdDev: stats.stdDev.toFixed(2),
        samples: stats.count,
        adaptiveThreshold: stats.adaptiveThreshold.toFixed(2)
      } : null
    });
  } catch (err) {
    console.error("❌ /learn error:", err);
    res.status(500).json({ error: "Learning failed", details: err.message });
  }
});

/**
 * POST /anomaly - Anomaly detection and response endpoint
 * Analyzes motion anomaly, generates AI response, sends notification
 */
app.post("/anomaly", async (req, res) => {
  try {
    const { vector, baseline, diff, timestamp } = req.body;

    // Validation
    if (typeof vector !== "number" || typeof baseline !== "number" || typeof diff !== "number") {
      return res.status(400).json({ error: "Invalid request: vector, baseline, and diff must be numbers" });
    }

    // Check anomaly cooldown to prevent spam
    const now = Date.now();
    if (now - agentState.lastAnomalyTime < AGENT_CONFIG.anomalyCooldown) {
      return res.json({
        ok: true,
        message: "Cooldown period - anomaly noted but not processed",
        cooldown: true
      });
    }

    // Determine if this is truly anomalous using adaptive logic
    const detection = await isAnomaly(vector, baseline, diff);

    if (!detection.isAnomaly) {
      return res.json({
        ok: true,
        message: "Motion within expected parameters",
        anomaly: false
      });
    }

    // This is a real anomaly - process it
    agentState.lastAnomalyTime = now;
    agentState.totalAnomalies++;

    // Store anomaly in history
    const anomalyRecord = {
      vector,
      baseline,
      diff,
      timestamp: timestamp || now,
      detection: detection.method,
      zScore: detection.zScore || null
    };

    await redis.lPush(KEYS.anomalyHistory, JSON.stringify(anomalyRecord));
    await redis.lTrim(KEYS.anomalyHistory, 0, 99); // Keep last 100 anomalies

    console.log(`⚠️  Anomaly #${agentState.totalAnomalies} detected via ${detection.method} method`);

    // Generate context-aware caregiver message
    const caregiverMessage = await generateCaregiverMessage({
      vector,
      baseline,
      diff,
      detection,
      stats: detection.stats
    });

    // Send notification
    await sendNotification(caregiverMessage);

    res.json({
      ok: true,
      anomaly: true,
      message: caregiverMessage,
      detection: {
        method: detection.method,
        threshold: detection.threshold,
        zScore: detection.zScore
      },
      agentState: {
        totalAnomalies: agentState.totalAnomalies,
        totalEvents: agentState.totalEvents
      }
    });
  } catch (err) {
    console.error("❌ /anomaly error:", err);
    res.status(500).json({ error: "Anomaly processing failed", details: err.message });
  }
});

/**
 * POST /simulate/fall - Simulate fall event for demo purposes
 */
app.post("/simulate/fall", async (req, res) => {
  try {
    const { timestamp } = req.body;
    const now = timestamp || Date.now();

    // Simulate a dramatic motion spike
    const stats = await calculateStatistics();
    const simulatedVector = stats
      ? stats.mean + (stats.stdDev * 4) // 4 standard deviations above mean
      : 25.0; // Fixed high value if no stats yet

    const baseline = stats ? stats.mean : 10.0;
    const diff = Math.abs(simulatedVector - baseline);

    console.log(`🎬 Simulating fall: vector=${simulatedVector.toFixed(2)}, baseline=${baseline.toFixed(2)}`);

    // Process as anomaly
    agentState.lastAnomalyTime = now;
    agentState.totalAnomalies++;

    const detection = await isAnomaly(simulatedVector, baseline, diff);

    const anomalyRecord = {
      vector: simulatedVector,
      baseline,
      diff,
      timestamp: now,
      simulated: true,
      detection: detection.method,
      zScore: detection.zScore || null
    };

    await redis.lPush(KEYS.anomalyHistory, JSON.stringify(anomalyRecord));
    await redis.lTrim(KEYS.anomalyHistory, 0, 99);

    const caregiverMessage = await generateCaregiverMessage({
      vector: simulatedVector,
      baseline,
      diff,
      detection,
      stats: detection.stats
    });

    await sendNotification(caregiverMessage);

    res.json({
      ok: true,
      simulated: true,
      vector: simulatedVector,
      baseline,
      message: caregiverMessage,
      detection: {
        method: detection.method,
        threshold: detection.threshold,
        zScore: detection.zScore
      }
    });
  } catch (err) {
    console.error("❌ /simulate/fall error:", err);
    res.status(500).json({ error: "Simulation failed", details: err.message });
  }
});

/**
 * GET /history - View learning progression and anomaly history
 * Shows how the agent has improved over time
 */
app.get("/history", async (req, res) => {
  try {
    const stats = await calculateStatistics();

    const motionHistoryJson = await redis.lRange(KEYS.motionHistory, 0, -1);
    const motionHistory = motionHistoryJson.map(json => JSON.parse(json));

    const anomalyHistoryJson = await redis.lRange(KEYS.anomalyHistory, 0, -1);
    const anomalyHistory = anomalyHistoryJson.map(json => JSON.parse(json));

    const runtimeMinutes = Math.floor((Date.now() - agentState.startTime) / 1000 / 60);

    // Generate HTML response showing learning progression
    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>MotionGuardian - Learning History</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      padding: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      margin: 0;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
      background: white;
      padding: 30px;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }
    h1 {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin: 0 0 10px 0;
    }
    .subtitle {
      color: #666;
      margin-bottom: 30px;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
      margin: 20px 0;
    }
    .stat-card {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 12px;
      border-left: 4px solid #667eea;
    }
    .stat-label {
      font-size: 12px;
      color: #999;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .stat-value {
      font-size: 28px;
      font-weight: 700;
      color: #667eea;
      margin-top: 5px;
    }
    .section {
      margin: 30px 0;
    }
    .section-title {
      font-size: 20px;
      font-weight: 600;
      margin-bottom: 15px;
      color: #333;
    }
    .timeline {
      border-left: 3px solid #e0e0e0;
      padding-left: 20px;
      margin-left: 10px;
    }
    .timeline-item {
      margin-bottom: 15px;
      padding: 12px;
      background: #f8f9fa;
      border-radius: 8px;
      position: relative;
    }
    .timeline-item::before {
      content: '';
      position: absolute;
      left: -26px;
      top: 18px;
      width: 10px;
      height: 10px;
      background: #667eea;
      border-radius: 50%;
      border: 3px solid white;
    }
    .timeline-item.anomaly::before {
      background: #f5576c;
    }
    .timeline-time {
      font-size: 11px;
      color: #999;
    }
    .timeline-data {
      font-size: 13px;
      color: #555;
      margin-top: 5px;
    }
    .badge {
      display: inline-block;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      margin-left: 8px;
    }
    .badge-adaptive {
      background: #d4edda;
      color: #155724;
    }
    .badge-fixed {
      background: #fff3cd;
      color: #856404;
    }
    .badge-simulated {
      background: #f8d7da;
      color: #721c24;
    }
    .learning-status {
      padding: 15px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 12px;
      margin-bottom: 20px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>MotionGuardian Learning History</h1>
    <p class="subtitle">Self-teaching spatial AI agent - Real-time learning progression</p>

    <div class="learning-status">
      <strong>Agent Status:</strong> ${stats && stats.count >= AGENT_CONFIG.minSamplesForAdaptive ? "Adaptive Learning Active" : "Initial Learning Phase"} |
      Runtime: ${runtimeMinutes} minutes |
      Detection Method: ${stats && stats.count >= AGENT_CONFIG.minSamplesForAdaptive ? "Statistical (Adaptive)" : "Fixed Threshold"}
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Total Events</div>
        <div class="stat-value">${agentState.totalEvents}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Anomalies Detected</div>
        <div class="stat-value">${agentState.totalAnomalies}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Learning Samples</div>
        <div class="stat-value">${stats ? stats.count : 0}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Detection Rate</div>
        <div class="stat-value">${agentState.totalEvents > 0 ? ((agentState.totalAnomalies / agentState.totalEvents) * 100).toFixed(1) : 0}%</div>
      </div>
    </div>

    ${stats ? `
    <div class="section">
      <div class="section-title">Statistical Learning Model</div>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Mean</div>
          <div class="stat-value">${stats.mean.toFixed(2)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Std Deviation</div>
          <div class="stat-value">${stats.stdDev.toFixed(2)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Adaptive Threshold</div>
          <div class="stat-value">${stats.adaptiveThreshold.toFixed(2)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Range</div>
          <div class="stat-value">${stats.min.toFixed(1)} - ${stats.max.toFixed(1)}</div>
        </div>
      </div>
    </div>
    ` : `
    <div class="section">
      <div class="section-title">Learning Status</div>
      <p>Agent is in initial learning phase. Need ${AGENT_CONFIG.minSamplesForAdaptive - (stats ? stats.count : 0)} more samples to activate adaptive detection.</p>
    </div>
    `}

    <div class="section">
      <div class="section-title">Anomaly History (${anomalyHistory.length} total)</div>
      ${anomalyHistory.length > 0 ? `
      <div class="timeline">
        ${anomalyHistory.slice(0, 20).map(a => `
          <div class="timeline-item anomaly">
            <div class="timeline-time">${new Date(a.timestamp).toLocaleString()}</div>
            <div class="timeline-data">
              <strong>Vector:</strong> ${a.vector.toFixed(2)} |
              <strong>Baseline:</strong> ${a.baseline.toFixed(2)} |
              <strong>Diff:</strong> ${a.diff.toFixed(2)}
              <span class="badge badge-${a.detection}">${a.detection}</span>
              ${a.simulated ? '<span class="badge badge-simulated">SIMULATED</span>' : ''}
              ${a.zScore ? `<br><strong>Z-Score:</strong> ${a.zScore.toFixed(2)}` : ''}
            </div>
          </div>
        `).join('')}
      </div>
      ` : '<p>No anomalies detected yet.</p>'}
    </div>

    <div class="section">
      <div class="section-title">Recent Motion Events (last 20)</div>
      ${motionHistory.length > 0 ? `
      <div class="timeline">
        ${motionHistory.slice(0, 20).map(m => `
          <div class="timeline-item">
            <div class="timeline-time">${new Date(m.timestamp).toLocaleString()}</div>
            <div class="timeline-data">
              <strong>Vector:</strong> ${m.vector.toFixed(2)}
            </div>
          </div>
        `).join('')}
      </div>
      ` : '<p>No motion data collected yet.</p>'}
    </div>
  </div>
</body>
</html>
    `;

    res.type("html").send(html);
  } catch (err) {
    console.error("❌ /history error:", err);
    res.status(500).json({ error: "Failed to retrieve history", details: err.message });
  }
});

/**
 * GET /healthz - Health check endpoint
 */
app.get("/healthz", async (req, res) => {
  try {
    // Check Redis connection
    await redis.ping();

    const stats = await calculateStatistics();
    const runtimeSeconds = Math.floor((Date.now() - agentState.startTime) / 1000);

    res.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: runtimeSeconds,
      agent: {
        version: "2.0.0",
        model: AGENT_CONFIG.modelName,
        learningMode: stats && stats.count >= AGENT_CONFIG.minSamplesForAdaptive ? "adaptive" : "initial",
        totalEvents: agentState.totalEvents,
        totalAnomalies: agentState.totalAnomalies,
        learningSamples: stats ? stats.count : 0
      },
      services: {
        redis: "connected",
        anthropic: "configured",
        postman: POSTMAN_WEBHOOK ? "configured" : "not configured"
      }
    });
  } catch (err) {
    console.error("❌ Health check failed:", err);
    res.status(503).json({
      status: "unhealthy",
      error: err.message
    });
  }
});

/**
 * GET / - Serve motion.html
 */
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/motion.html");
});

// ===== SERVER STARTUP =====

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("\n" + "=".repeat(60));
  console.log("🚀 MotionGuardian - Self-Teaching Spatial AI Agent");
  console.log("=".repeat(60));
  console.log(`✓ Server running at http://localhost:${PORT}`);
  console.log(`✓ Model: ${AGENT_CONFIG.modelName}`);
  console.log(`✓ Learning window: ${AGENT_CONFIG.learningWindowSize} events`);
  console.log(`✓ Adaptive threshold activates after ${AGENT_CONFIG.minSamplesForAdaptive} samples`);
  console.log("=".repeat(60) + "\n");
});

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🛑 Shutting down gracefully...");
  await redis.quit();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n🛑 Shutting down gracefully...");
  await redis.quit();
  process.exit(0);
});
