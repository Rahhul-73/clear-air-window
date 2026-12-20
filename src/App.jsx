import { useState, useMemo } from 'react'
import './App.css'

const TIME_SLOTS = [
  { id: 'dawn', label: 'Early Dawn', time: '6:00 AM – 8:00 AM', smogFactor: 0.85, tag: 'Best visibility' },
  { id: 'morning', label: 'Late Morning', time: '8:00 AM – 10:00 AM', smogFactor: 1.05, tag: 'Smog rising' },
  { id: 'evening', label: 'Evening Nets', time: '4:00 PM – 6:00 PM', smogFactor: 1.25, tag: 'Peak inversion' },
]

const SCENARIOS = {
  default: {
    name: 'Live Campus Feed',
    desc: 'Ground A has a nearby fresh station; Ground B is far & stale.',
    grounds: [
      {
        id: 'ground-a',
        name: 'Main Campus Nets',
        short: 'Ground A',
        baseAqi: 118,
        ageHours: 0.2,
        distanceKm: 0.4,
        stationName: 'Campus Gate Sensor',
        status: 'fresh',
      },
      {
        id: 'ground-b',
        name: 'North Sports Complex',
        short: 'Ground B',
        baseAqi: 95,
        ageHours: 4.5,
        distanceKm: 6.2,
        stationName: 'City Ring Road Station',
        status: 'stale',
      },
    ],
  },
  offline: {
    name: 'Ground A Sensor Offline',
    desc: 'Nearby sensor dropped out — Ground B becomes fallback with low confidence.',
    grounds: [
      {
        id: 'ground-a',
        name: 'Main Campus Nets',
        short: 'Ground A',
        baseAqi: 118,
        ageHours: 6.2,
        distanceKm: 0.4,
        stationName: 'Campus Gate Sensor',
        status: 'offline',
      },
      {
        id: 'ground-b',
        name: 'North Sports Complex',
        short: 'Ground B',
        baseAqi: 95,
        ageHours: 4.5,
        distanceKm: 6.2,
        stationName: 'City Ring Road Station',
        status: 'stale',
      },
    ],
  },
  upgradedB: {
    name: 'Ground B Gets New Sensor',
    desc: 'Ground B now has a fresh local reading — it wins despite far city station.',
    grounds: [
      {
        id: 'ground-a',
        name: 'Main Campus Nets',
        short: 'Ground A',
        baseAqi: 124,
        ageHours: 0.4,
        distanceKm: 0.4,
        stationName: 'Campus Gate Sensor',
        status: 'fresh',
      },
      {
        id: 'ground-b',
        name: 'North Sports Complex',
        short: 'Ground B',
        baseAqi: 88,
        ageHours: 0.1,
        distanceKm: 0.6,
        stationName: 'North Complex Rooftop',
        status: 'fresh',
      },
    ],
  },
}

function aqiMeta(aqi) {
  if (aqi <= 50) return { label: 'Good', color: '#34d399', ring: '#10b981' }
  if (aqi <= 100) return { label: 'Moderate', color: '#fbbf24', ring: '#f59e0b' }
  if (aqi <= 150) return { label: 'Poor / Smoggy', color: '#fb7185', ring: '#f43f5e' }
  return { label: 'Hazardous', color: '#c084fc', ring: '#a855f7' }
}

function formatAge(hours) {
  const mins = Math.round(hours * 60)
  if (mins < 60) return `${mins} min ago`
  return `${hours.toFixed(1)} hrs ago`
}

function GaugeRing({ aqi, ringColor }) {
  const max = 300
  const pct = Math.min(aqi / max, 1)
  const radius = 46
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - pct)

  return (
    <div className="gauge-wrap">
      <svg width="116" height="116" viewBox="0 0 116 116" className="gauge-svg">
        <circle cx="58" cy="58" r={radius} className="gauge-track" strokeWidth="9" fill="none" />
        <circle
          cx="58"
          cy="58"
          r={radius}
          stroke={ringColor}
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="gauge-progress"
        />
      </svg>
      <div className="gauge-center">
        <span className="gauge-number">{aqi}</span>
        <span className="gauge-sub">AQI</span>
      </div>
    </div>
  )
}

export default function App() {
  const [slotId, setSlotId] = useState('dawn')
  const [scenarioKey, setScenarioKey] = useState('default')

  const activeSlot = TIME_SLOTS.find((s) => s.id === slotId)
  const scenario = SCENARIOS[scenarioKey]

  const evaluated = useMemo(() => {
    return scenario.grounds
      .map((g) => {
        const effectiveAqi = Math.round(g.baseAqi * activeSlot.smogFactor)
        const offlinePenalty = g.status === 'offline' ? 90 : 0
        const aqiComponent = +(effectiveAqi * 0.5).toFixed(1)
        const ageComponent = +(g.ageHours * 10 + offlinePenalty).toFixed(1)
        const distComponent = +(g.distanceKm * 5).toFixed(1)
        const total = +(aqiComponent + ageComponent + distComponent).toFixed(1)

        return {
          ...g,
          effectiveAqi,
          aqiComponent,
          ageComponent,
          distComponent,
          total,
          recommended: false,
        }
      })
      .sort((a, b) => a.total - b.total)
  }, [scenario, activeSlot])

  evaluated[0].recommended = true
  const winner = evaluated[0]
  const winnerMeta = aqiMeta(winner.effectiveAqi)

  return (
    <div className="page">
      <div className="ambient-glow glow-1" />
      <div className="ambient-glow glow-2" />

      <div className="shell">
        {/* Top Nav */}
        <header className="topbar">
          <div className="brand">
            <div className="brand-icon">🏏</div>
            <div>
              <h1>Clear Air Window</h1>
              <p>Winter Smog Practice Intelligence</p>
            </div>
          </div>
          <div className="status-pill">
            <span className="pulse-dot" />
            Live Telemetry • us-east-1
          </div>
        </header>

        {/* Hero Verdict */}
        <section className="hero-card">
          <div className="hero-left">
            <span className="eyebrow">✅ RECOMMENDED PRACTICE WINDOW</span>
            <h2>
              {winner.name} <span className="hero-time">@ {activeSlot.time}</span>
            </h2>
            <p className="hero-why">
              {scenario.desc} <br />
              <strong>Confidence Score {winner.total}</strong> beats{' '}
              {evaluated[1].name} ({evaluated[1].total}) because freshness & proximity outweigh raw AQI.
            </p>
          </div>

          <div className="hero-stats">
            <div className="stat-box">
              <span className="stat-label">Effective AQI</span>
              <span className="stat-val" style={{ color: winnerMeta.color }}>
                {winner.effectiveAqi} <small>{winnerMeta.label}</small>
              </span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Confidence</span>
              <span className="stat-val">{winner.total}</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Smog Index</span>
              <span className="stat-val">{activeSlot.smogFactor}×</span>
            </div>
          </div>
        </section>

        {/* Interactive Time Slot Bar */}
        <section className="timeline-section">
          <div className="section-head">
            <h3>Practice Time Slot</h3>
            <span className="hint">Click to adjust winter inversion multiplier</span>
          </div>
          <div className="slot-grid">
            {TIME_SLOTS.map((slot) => (
              <button
                key={slot.id}
                className={`slot-card ${slot.id === slotId ? 'active' : ''}`}
                onClick={() => setSlotId(slot.id)}
              >
                <div className="slot-top">
                  <strong>{slot.label}</strong>
                  <span className="slot-mult">×{slot.smogFactor}</span>
                </div>
                <div className="slot-time">{slot.time}</div>
                <div className="slot-tag">{slot.tag}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Ground Comparison */}
        <section className="comparison-section">
          <div className="section-head">
            <h3>Ground Telemetry Comparison</h3>
            <span className="hint">Formula: 0.5×AQI + 10×AgeHrs + 5×DistanceKm</span>
          </div>

          <div className="ground-grid">
            {evaluated.map((g) => {
              const meta = aqiMeta(g.effectiveAqi)
              const isWinner = g.recommended
              const agePct = Math.min((g.ageHours / 6) * 100, 100)
              const distPct = Math.min((g.distanceKm / 8) * 100, 100)

              return (
                <article
                  key={g.id}
                  className={`ground-card ${isWinner ? 'winner' : ''}`}
                >
                  <div className="card-head">
                    <div>
                      <span className="ground-tag">{g.short}</span>
                      <h4>{g.name}</h4>
                      <p className="station-name">📡 {g.stationName}</p>
                    </div>
                    {isWinner ? (
                      <span className="winner-badge">BEST CHOICE</span>
                    ) : (
                      <span className="runner-badge">RUNNER-UP</span>
                    )}
                  </div>

                  <div className="card-mid">
                    <GaugeRing aqi={g.effectiveAqi} ringColor={meta.ring} />
                    <div className="mid-info">
                      <span className="aqi-pill" style={{ color: meta.color }}>
                        ● {meta.label}
                      </span>
                      <div className="meta-row">
                        <span>⏱ Last reported</span>
                        <strong>
                          {formatAge(g.ageHours)}{' '}
                          {g.status === 'offline' && (
                            <em className="danger">OFFLINE</em>
                          )}
                          {g.status === 'stale' && (
                            <em className="warn">STALE</em>
                          )}
                        </strong>
                      </div>
                      <div className="meta-row">
                        <span>📍 Station distance</span>
                        <strong>{g.distanceKm} km</strong>
                      </div>
                      <div className="meta-row">
                        <span>🧮 Confidence score</span>
                        <strong className="score-strong">{g.total}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Breakdown bars */}
                  <div className="breakdown">
                    <div className="bar-row">
                      <span>AQI Impact ({g.aqiComponent})</span>
                      <div className="bar-track">
                        <div
                          className="bar-fill bar-aqi"
                          style={{ width: `${Math.min(g.aqiComponent, 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="bar-row">
                      <span>Staleness Penalty ({g.ageComponent})</span>
                      <div className="bar-track">
                        <div
                          className="bar-fill bar-age"
                          style={{ width: `${agePct}%` }}
                        />
                      </div>
                    </div>
                    <div className="bar-row">
                      <span>Distance Penalty ({g.distComponent})</span>
                      <div className="bar-track">
                        <div
                          className="bar-fill bar-dist"
                          style={{ width: `${distPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* Hard-Part Live Demo Switcher */}
        <section className="scenario-section">
          <div className="section-head">
            <h3>🧪 Demo the “Hard Part” (Live Sensor Scenario)</h3>
            <span className="hint">Flip conditions to watch confidence flip</span>
          </div>
          <div className="scenario-buttons">
            {Object.entries(SCENARIOS).map(([key, item]) => (
              <button
                key={key}
                className={`scenario-btn ${scenarioKey === key ? 'active' : ''}`}
                onClick={() => setScenarioKey(key)}
              >
                {item.name}
              </button>
            ))}
          </div>
        </section>

        {/* AWS Architecture Strip */}
        <footer className="arch-strip">
          <span>⚡ EventBridge (15m schedule)</span>
          <span>→</span>
          <span>λ Lambda (Ingest + Score)</span>
          <span>→</span>
          <span>🗄️ DynamoDB (Readings)</span>
          <span>→</span>
          <span>🚀 AWS Amplify (UI)</span>
        </footer>
      </div>
    </div>
  )
}