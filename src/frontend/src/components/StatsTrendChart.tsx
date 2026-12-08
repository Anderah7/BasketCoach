import { useId, useState } from 'react'
import { getLocale, t, useLanguage } from '../i18n'
import { formatDate } from '../services/format'
import { statLabels, trendPoints } from '../services/stats'
import type { StatMetric, StatsHistoryItem } from '../types/stats'

export function StatsTrendChart({ history }: { history: StatsHistoryItem[] }) {
  useLanguage()
  const [metric, setMetric] = useState<StatMetric>('points')
  const id = useId()
  const items = trendPoints(history, metric)
  const max = Math.max(1, ...items.map(p => p.value))
  const x = (i: number) => items.length === 1 ? 300 : 45 + i * 520 / (items.length - 1)
  const y = (value: number) => 170 - value / max * 135
  const path = items.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ')
  return <section className="wb-card stats-trend"><div className="wb-card-heading"><div><h2>{t("Recorded match trends")}</h2><p>{t("This page's recorded games, in chronological order.")}</p></div><label className="wb-field">{t("Statistic")}<select value={metric} onChange={e => setMetric(e.target.value as StatMetric)}>{(['points', 'assists', 'rebounds'] as const).map(m => <option key={m} value={m}>{t(statLabels[m])}</option>)}</select></label></div>
    <svg viewBox="0 0 600 215" className="stats-trend-svg" role="img" aria-labelledby={id}>
      <title id={id}>{t("{0} per recorded match", { '0': t(statLabels[metric]) })}</title>
      {[0, .5, 1].map(fraction => <g key={fraction}><line x1="45" x2="565" y1={y(max * fraction)} y2={y(max * fraction)} stroke="#e2e9ee" /><text x="35" y={y(max * fraction) + 4} textAnchor="end">{new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1 }).format(max * fraction)}</text></g>)}
      <path d={path} fill="none" stroke="#df8147" strokeWidth="3" strokeLinejoin="round" />
      {items.map((item, i) => <circle key={item.match_id} cx={x(i)} cy={y(item.value)} r="5" fill="#fff" stroke="#df8147" strokeWidth="2"><title>{formatDate(item.date)} · {item.value}</title></circle>)}
      {items.length > 0 && <><text x="45" y="200">{formatDate(items[0].date)}</text>{items.length > 1 && <text x="565" y="200" textAnchor="end">{formatDate(items[items.length - 1].date)}</text>}</>}
    </svg>
  </section>
}
