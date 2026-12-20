import { useState, useMemo, useEffect } from 'react'
import './App.css'

const SLOTS = [
  { id: 'dawn', label: 'Early Dawn', time: '6:00 AM – 8:00 AM', mult: 0.85, tag: 'Best visibility', icon: '🌅' },
  { id: 'morning', label: 'Late Morning', time: '8:00 AM – 10:00 AM', mult: 1.05, tag: 'Smog rising', icon: '🌤️' },
  { id: 'evening', label: 'Evening Nets', time: '4:00 PM – 6:00 PM', mult: 1.25, tag: 'Peak inversion', icon: '🌫️' },
]

const BASE_SCENARIOS = {
  default: {
    name: 'Campus Live Feed',
    desc: 'Ground A has a nearby fresh station; Ground B is far & stale.',
    grounds: [
      { id: 'a', short: 'Ground A', name: 'Main Campus Nets', stationName: 'Campus Gate Sensor', baseAqi: 118, ageHours: 0.2, distanceKm: 0.4, status: 'fresh' },
      { id: 'b', short: 'Ground B', name: 'North Sports Complex', stationName: 'City Ring Road Station', baseAqi: 95, ageHours: 4.5, distanceKm: 6.2, status: 'stale' },
    ],
  },
  offline: {
    name: 'Ground A Sensor Offline',
    desc: 'Nearby sensor dropped out — Ground B becomes fallback with low confidence.',
    grounds: [
      { id: 'a', short: 'Ground A', name: 'Main Campus Nets', stationName: 'Campus Gate Sensor', baseAqi: 118, ageHours: 6.2, distanceKm: 0.4, status: 'offline' },
      { id: 'b', short: 'Ground B', name: 'North Sports Complex', stationName: 'City Ring Road Station', baseAqi: 95, ageHours: 4.5, distanceKm: 6.2, status: 'stale' },
    ],
  },
  upgradedB: {
    name: 'Ground B Gets New Sensor',
    desc: 'Ground B now has a fresh local reading — it wins on proximity.',
    grounds: [
      { id: 'a', short: 'Ground A', name: 'Main Campus Nets', stationName: 'Campus Gate Sensor', baseAqi: 124, ageHours: 0.4, distanceKm: 0.4, status: 'fresh' },
      { id: 'b', short: 'Ground B', name: 'North Sports Complex', stationName: 'North Complex Rooftop', baseAqi: 88, ageHours: 0.1, distanceKm: 0.6, status: 'fresh' },
    ],
  },
}

const MAX_SCALE = 240

function aqiMeta(aqi) {
  if (aqi <= 50) return { label: 'Good', color: '#34d399' }
  if (aqi <= 100) return { label: 'Moderate', color: '#fbbf24' }
  if (aqi <= 150) return { label: 'Poor / Smoggy', color: '#fb7185' }
  return { label: 'Hazardous', color: '#c084fc' }
}

function formatAge(h) {
  const mins = Math.round(h * 60)
  if (mins < 60) return `${mins} min ago`
  return `${h.toFixed(1)} hrs ago`
}

function evaluate(grounds, mult) {
  const out = grounds.map((g) => {
    const aqi = Math.round(g.baseAqi * mult)
    const offlinePen = g.status === 'offline' ? 90 : 0
    const aqiC = +(aqi * 0.5).toFixed(1)
    const ageC = +(g.ageHours * 10 + offlinePen).toFixed(1)
    const distC = +(g.distanceKm * 5).toFixed(1)
    const score = +(aqiC + ageC + distC).toFixed(1)
    const unc = 10 + g.ageHours * 6 + g.distanceKm * 2.5
    const low = Math.max(0, Math.round(aqi * (1 - unc / 100)))
    const high = Math.round(aqi * (1 + unc / 100))
    return { ...g, aqi, aqiLow: low, aqiHigh: high, unc: Math.round(unc), aqiC, ageC, distC, score }
  })
  out.sort((a, b) => a.score - b.score)
  out[0].recommended = true
  return out
}

function GaugeRing({ value, color }) {
  const pct = Math.min(value / 300, 1)
  const r = 46
  const c = 2 * Math.PI * r
  const offset = c * (1 - pct)
  return (
    <div className="gauge-wrap">
      <svg width="116" height="116" viewBox="0 0 116 116">
        <circle cx="58" cy="58" r={r} className="gauge-track" strokeWidth="9" fill="none" />
        <circle
          cx="58" cy="58" r={r} stroke={color} strokeWidth="9" fill="none"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset}
          className="gauge-progress"
        />
      </svg>
      <div className="gauge-center">
        <span className="gauge-number">{value}</span>
        <span className="gauge-sub">AQI</span>
      </div>
    </div>
  )
}

function UncertaintyChart({ grounds }) {
  return (
    <div className="unc-chart">
      {grounds.map((g) => {
        const meta = aqiMeta(g.aqi)
        const lowPct = Math.min((g.aqiLow / MAX_SCALE) * 100, 100)
        const highPct = Math.min((g.aqiHigh / MAX_SCALE) * 100, 100)
        const dotPct = Math.min((g.aqi / MAX_SCALE) * 100, 100)
        return (
          <div className="unc-row" key={g.id}>
            <div className="unc-label">
              <span className="unc-short">{g.short}</span>
              <span className="unc-range">
                {g.aqi} <em>[{g.aqiLow}–{g.aqiHigh}]</em> ±{g.unc}%
              </span>
            </div>
            <div className="unc-track">
              <div
                className="unc-band"
                style={{
                  left: `${lowPct}%`,
                  width: `${Math.max(highPct - lowPct, 2)}%`,
                  background: meta.color,
                }}
              />
              <div className="unc-dot" style={{ left: `${dotPct}%`, background: meta.color }} />
            </div>
          </div>
        )
      })}
      <div className="unc-scale">
        <span>0</span><span>60</span><span>120</span><span>180</span><span>240</span>
      </div>
    </div>
  )
}

export default function App() {
  const [slotId, setSlotId] = useState('dawn')
  const [scenarioKey, setScenarioKey] = useState('default')
  const [liveGrounds, setLiveGrounds] = useState(null)
  const [liveStatus, setLiveStatus] = useState('demo')

  useEffect(() => {
    const url = import.meta.env.VITE_API_URL
    if (!url) return
    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length >= 2) {
          const mapped = data.map((item) => ({
            id: item.id || item.short || item.ground,
            short: item.short || 'Ground',
            name: item.ground || 'Ground',
            stationName: item.stationName || 'Sensor',
            baseAqi: item.aqi,
            ageHours: item.ageHours ?? 0,
            distanceKm: item.distanceKm ?? 0,
            status: item.status || 'fresh',
          }))
          setLiveGrounds(mapped)
          setLiveStatus('live')
        }
      })
      .catch(() => {})
  }, [])

  const slot = SLOTS.find((s) => s.id === slotId)
  const scenario =
    scenarioKey === 'live' && liveGrounds
      ? { name: 'Live AWS Telemetry', desc: 'Fetched live from Lambda + DynamoDB.', grounds: liveGrounds }
      : BASE_SCENARIOS[scenarioKey] || BASE_SCENARIOS.default

  const evaluated = useMemo(() => evaluate(scenario.grounds, slot.mult), [scenario, slot])
  const winner = evaluated[0]
  const runner = evaluated[1]
  const winMeta = aqiMeta(winner.aqi)
  const runMeta = aqiMeta(runner.aqi)

  const scenarioButtons = [
    ...(liveGrounds ? [['live', 'Live AWS Telemetry']] : []),
    ...Object.entries(BASE_SCENARIOS).map(([k, v]) => [k, v.name]),
  ]

  const brief = `Pick ${winner.name} at ${slot.time}. Its ${winner.unc}% uncertainty band [${winner.aqiLow}–${winner.aqiHigh}] stays safer than ${runner.name} [${runner.aqiLow}–${runner.aqiHigh}], even though ${runner.short} shows a lower raw reading. ${runner.ageHours > 1 ? `${runner.ageHours.toFixed(1)}h-stale data` : 'Fresh data'} plus ${runner.distanceKm} km sensor distance pushes its risk score to ${runner.score}.`

  const tips = [
    winner.aqi > 100
      ? 'High AQI window — keep spells short and hydrate every 15 minutes.'
      : 'AQI is playable — normal warm-up is fine.',
    'Prefer the 6–8 AM window before winter inversion peaks.',
    'Masks during warm-up; keep inhalers at the nets.',
  ]

  return (
    <div className="page">
      <div className="ambient blob1" />
      <div className="ambient blob2" />
      <div className="smog" />

      <div className="shell">
        {/* Topbar */}
        <header className="topbar">
          <div className="brand">
            <div className="brand-icon">🏏</div>
            <div className="brand-text">
              <h1>Clear Air Window</h1>
              <p>Winter Smog Practice Intelligence</p>
            </div>
          </div>
          <div className={`live-badge ${liveStatus}`}>
            <span className="pulse-dot" />
            {liveStatus === 'live' ? 'LIVE AWS TELEMETRY' : 'DEMO SCENARIO · FALLBACK'}
          </div>
        </header>

        {/* Hero */}
        <section className="hero">
          <div className="hero-main">
            <span className="eyebrow">✅ RECOMMENDED PRACTICE WINDOW</span>
            <h2>
              {winner.name} <span className="hero-time">@ {slot.time}</span>
            </h2>
            <p className="hero-sub">{scenario.desc}</p>
            <div className="why-chips">
              <span className="chip">⏱ {formatAge(winner.ageHours)}</span>
              <span className="chip">📍 {winner.distanceKm} km</span>
              <span className="chip">📊 ±{winner.unc}% band</span>
            </div>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <span className="stat-label">Effective AQI</span>
              <span className="stat-val" style={{ color: winMeta.color }}>{winner.aqi}</span>
              <span className="stat-sub">{winMeta.label}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Confidence</span>
              <span className="stat-val">{winner.score}</span>
              <span className="stat-sub">lower is better</span>
            </div>
            <div className="stat">
              <span className="stat-label">Smog Index</span>
              <span className="stat-val">{slot.mult}×</span>
              <span className="stat-sub">{slot.tag}</span>
            </div>
          </div>
        </section>

        {/* Time slots */}
        <section className="section">
          <div className="section-head">
            <h3>Practice Time Slot</h3>
            <span className="hint">Adjust winter inversion multiplier</span>
          </div>
          <div className="slot-grid">
            {SLOTS.map((s) => (
              <button
                key={s.id}
                className={`slot ${s.id === slotId ? 'active' : ''}`}
                onClick={() => setSlotId(s.id)}
              >
                <div className="slot-top">
                  <span className="slot-icon">{s.icon}</span>
                  <span className="slot-mult">×{s.mult}</span>
                </div>
                <strong>{s.label}</strong>
                <div className="slot-time">{s.time}</div>
                <div className="slot-tag">{s.tag}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Uncertainty chart — the hard part */}
        <section className="unc-panel">
          <div className="section-head">
            <h3>📊 Why the raw AQI lies — Uncertainty Bands</h3>
            <span className="hint">Band widens with staleness + distance</span>
          </div>
          <UncertaintyChart grounds={evaluated} />
          <p className="unc-note">
            {runner.aqi < winner.aqi
              ? `${runner.short} looks cleaner (${runner.aqi} vs ${winner.aqi}), but its ±${runner.unc}% band reaches ${runner.aqiHigh} — riskier than ${winner.short}'s upper bound of ${winner.aqiHigh}.`
              : `${winner.short} wins on both raw AQI and tighter uncertainty band.`}
          </p>
        </section>

        {/* Ground cards */}
        <section className="section">
          <div className="section-head">
            <h3>Ground Telemetry Comparison</h3>
            <span className="hint">Score = 0.5×AQI + 10×AgeHrs + 5×DistKm</span>
          </div>
          <div className="ground-grid">
            {evaluated.map((g) => {
              const meta = aqiMeta(g.aqi)
              const agePct = Math.min((g.ageHours / 6) * 100, 100)
              const distPct = Math.min((g.distanceKm / 8) * 100, 100)
              return (
                <article key={g.id} className={`ground-card ${g.recommended ? 'winner' : ''}`}>
                  <div className="card-head">
                    <div>
                      <span className="ground-tag">{g.short}</span>
                      <div className="ground-name">{g.name}</div>
                      <div className="station-name">📡 {g.stationName}</div>
                    </div>
                    {g.recommended
                      ? <span className="badge-best">BEST CHOICE</span>
                      : <span className="badge-runner">RUNNER-UP</span>}
                  </div>

                  <div className="card-mid">
                    <GaugeRing value={g.aqi} color={meta.color} />
                    <div className="mid-info">
                      <span className="aqi-pill" style={{ color: meta.color }}>● {meta.label}</span>
                      <div className="meta-row">
                        <span>⏱ Last reported</span>
                        <strong>
                          {formatAge(g.ageHours)}
                          {g.status === 'offline' && <em className="danger">OFFLINE</em>}
                          {g.status === 'stale' && <em className="warn">STALE</em>}
                        </strong>
                      </div>
                      <div className="meta-row">
                        <span>📍 Station distance</span>
                        <strong>{g.distanceKm} km</strong>
                      </div>
                      <div className="meta-row">
                        <span>🧮 Confidence score</span>
                        <strong>{g.score}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="breakdown">
                    <div className="bar-row">
                      <span>AQI Impact ({g.aqiC})</span>
                      <div className="bar-track">
                        <div className="bar-fill bar-aqi" style={{ width: `${Math.min(g.aqiC, 100)}%` }} />
                      </div>
                    </div>
                    <div className="bar-row">
                      <span>Staleness Penalty ({g.ageC})</span>
                      <div className="bar-track">
                        <div className="bar-fill bar-age" style={{ width: `${agePct}%` }} />
                      </div>
                    </div>
                    <div className="bar-row">
                      <span>Distance Penalty ({g.distC})</span>
                      <div className="bar-track">
                        <div className="bar-fill bar-dist" style={{ width: `${distPct}%` }} />
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* Coach brief */}
        <section className="coach">
          <div className="coach-title">🧠 Coach’s Brief</div>
          <p className="coach-text">{brief}</p>
          <ul className="tips">
            {tips.map((t, i) => <li key={i} className="tip">• {t}</li>)}
          </ul>
        </section>

        {/* Scenario switcher */}
        <section className="scenario-panel">
          <div className="section-head">
            <h3>🧪 Demo the Hard Part — Live Sensor Scenarios</h3>
            <span className="hint">Flip conditions, watch confidence flip</span>
          </div>
          <div className="scenario-buttons">
            {scenarioButtons.map(([key, label]) => (
              <button
                key={key}
                className={`scenario-btn ${scenarioKey === key ? 'active' : ''}`}
                onClick={() => setScenarioKey(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <footer className="arch-strip">
          <span>⚡ EventBridge (15m)</span><span>→</span>
          <span>λ Lambda Ingest + Score</span><span>→</span>
          <span>🗄️ DynamoDB Readings</span><span>→</span>
          <span>🚀 AWS Amplify UI</span>
        </footer>
      </div>
    </div>
  )
}