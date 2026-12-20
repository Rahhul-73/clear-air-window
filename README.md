# 🏏 Clear Air Window — Winter Smog Practice Intelligence

> Built for **Winter Hacks | Bharat Builds Tour** on AWS.

**Live App:** https://clear-air-window-lc5cba.amplify.app.com  
**Live API:** https://zlqe127h8k.execute-api.us-east-1.amazonaws.com/default/get-aqi-recommendation  
**Region:** `us-east-1` (N. Virginia)

---

## 🧩 The Problem & The Hard Part

A campus cricket captain needs to pick a safe practice ground and time during winter smog.

**The hard part:** making a useful comparison when:
- **Ground A** has an air-quality station right next door (fresh data), and
- **Ground B** only has a distant city station whose last reading is hours old.

Raw AQI alone is misleading. A stale, far-away reading of `95` can be riskier than a fresh nearby reading of `118` because the true pollution level is uncertain.

---

## 💡 Our Solution: Uncertainty Bands + Confidence Score

Instead of comparing raw AQI numbers, Clear Air Window computes **risk-adjusted confidence scores** and **uncertainty ranges**.

### Formulas

**Confidence Score** *(lower is better)*:
```text
Score = (0.5 × Effective AQI) + (10 × AgeHours) + (5 × DistanceKm)
