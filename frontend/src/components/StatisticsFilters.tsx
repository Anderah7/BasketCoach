import { t, useLanguage } from '../i18n'
import { useAuth } from '../contexts/AuthContext'
import type { Competition } from '../types/competitions'
import type { MatchOptions } from '../types/matches'
import type { StatisticsFilters as Filters } from '../types/stats'

export function StatisticsFilters({ value, onChange, options, competitions, showTeam = false }: {
  value: Filters; onChange: (filters: Filters) => void; options: MatchOptions; competitions: Competition[]; showTeam?: boolean
}) {
  useLanguage()
  const { user } = useAuth()
  const scoped = Boolean(value.competition || value.season)
  return <div className="statistics-filters">
    {showTeam && <label className="wb-field">{t("Team")}<select value={value.team} onChange={e => onChange({ ...value, team: e.target.value })}><option value="">{t("All teams")}</option>{options.teams.filter(team => user?.role !== 'coach' || team.coach_id === user.id).map(team => <option value={team.id} key={team.id}>{team.name}</option>)}</select></label>}
    <label className="wb-field">{t("Competition")}<select value={value.competition} onChange={e => onChange({ ...value, competition: e.target.value, season: '', type: e.target.value ? 'OFFICIAL' : value.type })}><option value="">{t("All competitions")}</option>{competitions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label className="wb-field">{t("Season")}<select value={value.season} onChange={e => onChange({ ...value, season: e.target.value, type: e.target.value ? 'OFFICIAL' : value.type })}><option value="">{t("All seasons")}</option>{options.seasons.filter(s => !value.competition || String(s.competition_id) === value.competition).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label className="wb-field">{t("Match type")}<select value={value.type} onChange={e => onChange({ ...value, type: e.target.value as Filters['type'] })}><option value="" disabled={scoped}>{t("All match types")}</option><option value="OFFICIAL">{t("Official")}</option><option value="FRIENDLY" disabled={scoped}>{t("Friendly")}</option></select></label>
  </div>
}
