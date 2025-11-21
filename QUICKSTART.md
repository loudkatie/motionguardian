# MotionGuardian - Quick Start Guide

## 🚀 5-Minute Setup

### Step 1: Update .env File (2 minutes)

Open `.env` and replace with your real credentials:

```env
ANTHROPIC_API_KEY=sk-ant-your-actual-key-here
POSTMAN_WEBHOOK=https://your-actual-webhook-url
REDIS_URL=rediss://default:your-redis-password@your-redis-host.upstash.io:6379
```

**Where to get these:**
- **Anthropic API Key**: https://console.anthropic.com/settings/keys
- **Postman Webhook**: Create a new webhook in Postman or use any webhook service (webhook.site for testing)
- **Redis URL**: Already in your .env (Upstash dashboard if you need to regenerate)

### Step 2: Verify Setup (1 minute)

```bash
cd /Users/katiemacair-2025/04_Developer/motionguardian
node verify-setup.js
```

If you see "ALL CHECKS PASSED", proceed to Step 3.

If checks fail:
```bash
npm install  # Install dependencies if needed
```

### Step 3: Start Server (30 seconds)

```bash
npm start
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

### Step 4: Test Demo (1 minute)

Open three browser tabs:

1. **Main App**: http://localhost:3000
2. **Learning History**: http://localhost:3000/history
3. **Health Check**: http://localhost:3000/healthz

Click "Simulate Fall (Demo)" button 15 times. Watch the /history page refresh to show agent learning and transitioning to adaptive mode.

---

## 🎬 Demo Script for Judges (90 seconds)

### Opening (10 sec)
"I'm going to show you an AI agent that starts knowing nothing and teaches itself in real-time."

### Demo Flow (60 sec)

1. **Show clean state** (http://localhost:3000)
   - "Fresh agent, zero knowledge, ready to learn"

2. **Trigger first anomaly**
   - Click "Simulate Fall"
   - "First detection - using naive fixed threshold"

3. **Show learning history**
   - Open http://localhost:3000/history
   - "Initial Learning Phase - need 10 samples"

4. **Feed the agent data**
   - Click "Simulate Fall" 12 more times quickly
   - "Feeding motion patterns..."

5. **Show transformation**
   - Refresh /history
   - Point to: "Adaptive Learning Active"
   - Show Statistical Learning Model section
   - "The agent autonomously upgraded itself - now using z-scores"

6. **Trigger smart detection**
   - Simulate one more fall
   - Read Claude's message
   - "Notice how it references learning history - contextually aware"

### Closing (20 sec)
"This is what self-improving AI looks like. Starts naive, learns continuously, makes autonomous decisions, gets smarter over time. Perfect for elderly care, health monitoring, any scenario where one-size-fits-all doesn't work."

---

## 🎯 Key Points to Emphasize

1. **"Starts with zero knowledge"** - Not pre-trained
2. **"Autonomous transition"** - Agent decides when to switch modes
3. **"Statistical learning"** - Mean, std dev, z-scores
4. **"Context-aware AI"** - Claude references history
5. **"Measurable improvement"** - /history shows proof

---

## 📱 Alternative: Mobile Demo

If you want to use real motion data from your phone:

1. Open http://localhost:3000 on your phone
2. Click "Start Learning"
3. Grant motion permission
4. Move phone gently for 15 seconds
5. Shake phone dramatically
6. Check laptop /history page for results

**Pro tip**: Use laptop simulation for consistency and speed during hackathon.

---

## 🐛 Troubleshooting

**Server won't start**
```bash
# Check if port 3000 is in use
lsof -ti:3000 | xargs kill -9

# Restart
npm start
```

**Redis connection failed**
- Double-check REDIS_URL in .env
- Verify you're using `rediss://` (double s for TLS)
- Check Upstash dashboard for correct URL

**Claude API errors**
- Verify API key starts with `sk-ant-`
- Check you have credits at https://console.anthropic.com
- Test key with: `curl https://api.anthropic.com/v1/messages -H "x-api-key: YOUR_KEY"`

**Postman webhook not receiving**
- Use webhook.site for testing (free, no signup)
- Check webhook logs in Postman
- Verify POSTMAN_WEBHOOK URL is correct

---

## 📊 What Judges Will See

### Main Interface
- Clean, modern UI with gradient background
- Real-time metrics (baseline, current, anomalies, events)
- Simulate button for easy demo
- Learning indicator (pulsing dot)

### Learning History
- Agent status banner (Initial vs Adaptive mode)
- Statistical learning model (mean, std dev, threshold)
- Timeline of all events with badges
- Visual proof of improvement

### Health Check
- JSON response with all agent stats
- Service status (Redis, Anthropic, Postman)
- Learning mode indicator
- Uptime and event counters

---

## 🔥 Demo Tips

1. **Clear Redis before demo** for fresh start:
   ```javascript
   // In server.js, add temporarily:
   // await redis.flushDb();
   ```

2. **Increase simulate speed** by clicking rapidly (keyboard shortcut)

3. **Pre-load /history in tab** so you can switch quickly

4. **Zoom browser to 125%** for better visibility

5. **Show console logs** if judges want technical depth

6. **Refresh /history** after feeding data to show real-time update

7. **Open /healthz** at end to show all services healthy

---

## 🏆 Winning Strategy

**Hook**: "Traditional AI is static. We built one that learns."

**Demo**: Show it learning in real-time (90 seconds)

**Impact**: "Perfect for elderly care - adapts to individuals, not averages"

**Tech depth**: "Redis for learning, Claude for intelligence, statistical z-scores for detection"

**Scalability**: "We have AWS integration designs ready - S3, DynamoDB, IoT Core"

**Close**: "This is Loud Labs' vision - ambient intelligence that learns your life"

---

## 📁 File Reference

- **README.md** - Full documentation
- **DEMO.md** - Detailed demo scripts and talking points
- **AWS_INTEGRATIONS.md** - Bonus AWS architecture proposals
- **server.js** - Self-learning agent backend
- **motion.html** - Frontend interface
- **verify-setup.js** - Pre-demo environment check

---

## ✅ Pre-Demo Checklist

5 minutes before presenting:

- [ ] Run `node verify-setup.js` - all green
- [ ] Server running on port 3000
- [ ] Browser tabs open (main, /history, /healthz)
- [ ] Redis cleared for fresh demo (optional)
- [ ] Laptop brightness at 100%
- [ ] Browser zoom at 125%
- [ ] Terminal window visible (for logs)
- [ ] Phone connected to WiFi (if using mobile)
- [ ] Demo script printed or on second screen
- [ ] Confident mindset - YOU GOT THIS!

---

**LET'S WIN THIS HACKATHON! 🔥**

Built with 💜 by Loud Labs
