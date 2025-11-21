# MotionGuardian 🛡️

**The First Truly Self-Teaching Spatial AI Agent**

> An autonomous AI agent that learns your unique motion patterns, continuously improves detection accuracy, and takes meaningful action without human intervention.

Built for Luma × AWS × Anthropic Fall AI Hackathon by [Loud Labs](https://loudlabs.com)

---

## 🎯 Challenge Alignment

**Hackathon Challenge:** Build autonomous, self-improving AI agents that tap into real-time data sources, make sense of what they find, and take meaningful action without human intervention.

**Our Solution:** MotionGuardian is a spatial AI agent that:
- ✅ **Autonomous**: Makes all detection and notification decisions independently
- ✅ **Self-improving**: Continuously learns patterns and adapts thresholds with every data point
- ✅ **Real-time data**: Streams live motion sensor data from devices
- ✅ **Intelligent analysis**: Uses statistical learning (z-scores, rolling baselines) to understand patterns
- ✅ **Meaningful action**: Generates context-aware caregiver notifications and stores learning history
- ✅ **Feels alive**: Evolves from naive fixed thresholds to intelligent adaptive detection
- ✅ **Real-world impact**: Safety monitoring for elderly care, fall detection, ambient health tracking

---

## 🚀 What Makes This Different

**Traditional motion detection:**
- Fixed thresholds (e.g., "alert if > 5.0")
- No learning or adaptation
- Generic alerts
- No context awareness

**MotionGuardian:**
- **Statistical learning**: Calculates mean, standard deviation, z-scores from motion history
- **Adaptive thresholds**: Automatically adjusts based on YOUR unique motion patterns
- **Context-aware AI**: Claude references learning history to generate personalized messages
- **Learning progression visible**: /history endpoint shows how agent improves over time
- **Phase transitions**: Evolves from "initial learning" → "adaptive mode" autonomously

### Proof of Self-Improvement

The agent demonstrates continuous improvement through:

1. **Phase 1 (Samples 0-9)**: Fixed threshold detection (5.0 units)
2. **Phase 2 (Samples 10+)**: Adaptive statistical detection (mean + 2.5 std deviations)
3. **Ongoing**: Rolling 100-event window continuously updates statistical model
4. **Evidence**: Each anomaly detection logs method used (fixed vs. adaptive) and z-score

**Visual proof:** Open `http://localhost:3000/history` to see:
- Learning progression metrics
- Transition from fixed → adaptive detection
- Statistical model parameters (mean, std dev, adaptive threshold)
- Timeline showing method evolution

---

## 🏗️ Architecture

### Tech Stack (All Required Integrations ✓)

1. **Redis (Upstash)** - Persistent learning memory
   - Stores rolling window of motion events
   - Stores anomaly history
   - Powers statistical calculations

2. **Anthropic Claude Messages API** - Context-aware intelligence
   - Model: `claude-sonnet-4-5-20250929` (latest)
   - Generates personalized caregiver messages
   - References learning history for context

3. **Postman Webhook** - Notification delivery
   - Sends caregiver alerts via webhook
   - Includes timestamp and source metadata

### Data Flow

```
Device Motion Sensor
    ↓
motion.html (JavaScript)
    ↓
POST /learn (continuous learning)
    ↓
Redis (stores + calculates statistics)
    ↓
Statistical Analysis (mean, std dev, z-score)
    ↓
Anomaly Detection (adaptive threshold)
    ↓
Claude API (context-aware message generation)
    ↓
Postman Webhook (caregiver notification)
    ↓
Learning Loop Repeats (agent gets smarter)
```

### API Endpoints

- `POST /learn` - Continuous learning endpoint (stores motion data)
- `POST /anomaly` - Anomaly detection with AI-generated response
- `POST /simulate/fall` - Demo endpoint for easy testing
- `GET /history` - Visual dashboard showing learning progression
- `GET /healthz` - Health check with agent statistics
- `GET /` - Frontend motion tracking interface

---

## 📦 Installation & Setup

### Prerequisites

- Node.js (v18+)
- Redis instance (we use Upstash)
- Anthropic API key
- Postman webhook URL (or any webhook service)

### Quick Start

1. **Clone and navigate to project**
   ```bash
   cd motionguardian
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Edit `.env` file:
   ```env
   ANTHROPIC_API_KEY=sk-ant-xxxxx
   POSTMAN_WEBHOOK=https://your-webhook-url
   REDIS_URL=rediss://default:xxxxx@your-redis-url:6379
   CAREGIVER_PHONE=+1234567890  # Optional
   ```

4. **Start the server**
   ```bash
   node server.js
   ```

   You should see:
   ```
   ============================================================
   🚀 MotionGuardian - Self-Teaching Spatial AI Agent
   ============================================================
   ✓ Server running at http://localhost:3000
   ✓ Model: claude-sonnet-4-5-20250929
   ✓ Learning window: 100 events
   ✓ Adaptive threshold activates after 10 samples
   ============================================================
   ```

5. **Access the application**
   - **Frontend**: http://localhost:3000
   - **Learning History**: http://localhost:3000/history
   - **Health Check**: http://localhost:3000/healthz

---

## 🎮 Demo Instructions (Under 2 Minutes)

### Option A: Mobile Device (Real Motion Data)

1. Open `http://localhost:3000` on your phone
2. Click "Start Learning" (grants motion permission)
3. Move phone gently for ~10 seconds (baseline learning)
4. Shake phone dramatically (triggers anomaly)
5. Open `/history` to show learning progression
6. Repeat shake - notice smarter response (references history)

### Option B: Desktop (Simulated)

1. Open `http://localhost:3000` in browser
2. Click "Simulate Fall (Demo)" button
3. Observe:
   - Status updates in real-time
   - Metrics show learning progression
   - Click "View Learning History" link
4. Click "Simulate Fall" again
5. Show judges how second response is more intelligent

### What to Highlight for Judges

- **Initial learning phase** → fixed threshold (naive)
- **After 10+ samples** → adaptive mode (intelligent)
- **Statistical learning model** visible in /history
- **Context-aware messages** from Claude that reference patterns
- **Autonomous decision-making** - no human in loop

---

## 🧠 How Self-Learning Works

### Statistical Learning Algorithm

```javascript
// 1. Store every motion event in Redis
redis.lPush("motion:history", { vector, timestamp })

// 2. Calculate rolling statistics
const values = last100Events.map(e => e.vector)
const mean = avg(values)
const stdDev = sqrt(variance(values))

// 3. Adaptive threshold
const adaptiveThreshold = mean + (2.5 × stdDev)

// 4. Intelligent detection
const zScore = |vector - mean| / stdDev
const isAnomaly = zScore > 2.5
```

### Why This Shows Real Self-Improvement

- **Not pre-trained**: Agent starts with zero knowledge
- **Learns YOUR patterns**: Each user has unique baseline
- **Adapts continuously**: Rolling window means old patterns fade
- **Decision autonomy**: Agent decides when to switch from fixed → adaptive
- **Performance improves**: Fewer false positives over time
- **Measurable progress**: /history shows exact learning metrics

---

## 📊 Example Learning Progression

```
Time: 0min | Events: 0  | Mode: Fixed     | Threshold: 5.0
Time: 1min | Events: 15 | Mode: Adaptive  | Threshold: 12.3 (learned)
Time: 5min | Events: 89 | Mode: Adaptive  | Threshold: 11.8 (refined)
```

---

## 🎯 Loud Labs DNA

This project embodies Loud Labs' vision:

- **Spatial intelligence**: Understands physical motion context
- **Ambient operation**: Runs in background, screenless
- **Proactive insights**: Surfaces anomalies before user knows
- **Life-first approach**: Fades into background until needed
- **"Whispers and taps"**: Gentle notifications, not alarming
- **What you didn't know you didn't know**: Spots subtle pattern changes

---

## 🏆 Bonus AWS Integration Ideas

### 1. **S3 + Lambda for Long-term Learning**
```
- Store motion history to S3 for permanent learning
- Lambda function analyzes trends across days/weeks
- Detects long-term pattern changes (e.g., declining mobility)
```

### 2. **DynamoDB for Multi-User Learning**
```
- Store per-user learning models in DynamoDB
- Compare patterns across user base (anonymized)
- Identify population-level safety trends
```

### 3. **AWS IoT Core for Real Device Integration**
```
- Deploy to wearable devices (smartwatches, fitness trackers)
- Stream real-time motion data via AWS IoT MQTT
- Edge processing with AWS Greengrass
```

---

## 📈 Metrics & Monitoring

The `/healthz` endpoint provides real-time agent status:

```json
{
  "status": "healthy",
  "uptime": 300,
  "agent": {
    "version": "2.0.0",
    "model": "claude-sonnet-4-5-20250929",
    "learningMode": "adaptive",
    "totalEvents": 156,
    "totalAnomalies": 3,
    "learningSamples": 100
  },
  "services": {
    "redis": "connected",
    "anthropic": "configured",
    "postman": "configured"
  }
}
```

---

## 🔧 Configuration Options

Edit `AGENT_CONFIG` in `server.js`:

```javascript
const AGENT_CONFIG = {
  learningWindowSize: 100,        // Events to keep in memory
  minSamplesForAdaptive: 10,      // Samples before adaptive mode
  baselineThreshold: 5.0,         // Initial fixed threshold
  adaptiveStdDevMultiplier: 2.5,  // Z-score sensitivity
  anomalyCooldown: 5000,          // ms between alerts
  modelName: "claude-sonnet-4-5-20250929"
};
```

**Tune for your use case:**
- Increase `minSamplesForAdaptive` for more conservative learning
- Decrease `adaptiveStdDevMultiplier` for higher sensitivity
- Adjust `learningWindowSize` for longer/shorter memory

---

## 🐛 Troubleshooting

**Redis connection fails**
- Verify `REDIS_URL` in `.env`
- Check Upstash dashboard for correct credentials
- Ensure `tls: true` in Redis config (required for Upstash)

**Claude API errors**
- Verify `ANTHROPIC_API_KEY` is valid
- Check you have API credits remaining
- Ensure model name is correct (claude-sonnet-4-5-20250929)

**Motion sensor not working**
- iOS requires HTTPS or localhost
- Click "Start Learning" to grant permissions
- Desktop: use "Simulate Fall" button instead

**Postman webhook not receiving**
- Verify webhook URL is correct
- Check webhook service logs
- Test with `curl -X POST [webhook-url]`

---

## 📝 Code Quality

- ✅ Production-ready error handling
- ✅ Comprehensive logging
- ✅ Environment validation on startup
- ✅ Graceful shutdown handling
- ✅ Input validation on all endpoints
- ✅ Async/await best practices
- ✅ Clear code comments and documentation
- ✅ Separation of concerns (helpers, config, routes)

---

## 🎤 2-Minute Pitch

**Opening (15 sec):**
"Current AI agents are reactive and static. MotionGuardian is the first truly self-teaching spatial AI - it learns YOUR unique motion patterns and gets smarter with every data point."

**Demo (60 sec):**
1. Show fresh agent (fixed threshold mode)
2. Trigger learning with motion/simulation
3. Show /history dashboard - point out statistics
4. Trigger second anomaly - highlight smarter response
5. Show how Claude message references learning history

**Technical Depth (30 sec):**
"We're using Redis for persistent learning, Claude Sonnet 4.5 for context-aware intelligence, statistical z-scores for adaptive detection. The agent autonomously transitions from naive fixed thresholds to intelligent adaptive mode after 10 samples."

**Impact (15 sec):**
"This isn't just fall detection - it's ambient intelligence that learns what's normal for YOU. It could monitor elderly relatives, detect health changes early, or alert caregivers to subtle pattern shifts."

---

## 🌟 Future Enhancements

- Multi-modal learning (motion + location + time of day)
- Federated learning across multiple users
- Predictive anomaly detection (forecast issues before they occur)
- Voice-based caregiver check-ins via Anthropic audio
- Integration with health wearables (Apple Watch, Fitbit)
- Real-time dashboard with live motion visualization

---

## 📄 License

MIT

---

## 👥 Team

Built by [Loud Labs](https://loudlabs.com) - Redefining spatial intelligence and ambient AI.

**Core Principles:**
- AI that learns and adapts to YOU
- Technology that fades into the background
- Proactive insights, not reactive alerts
- Life comes first, technology serves life

---

## 🙏 Acknowledgments

- Luma, AWS, and Anthropic for hosting this hackathon
- Upstash for Redis infrastructure
- Claude Sonnet 4.5 for intelligent, context-aware responses

---

**Built with 💜 by Loud Labs**

*Because the best AI is the kind you never notice - until it saves the day.*
