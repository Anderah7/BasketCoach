import { useParams, useSearchParams } from 'react-router'
import { t, useLanguage } from '../i18n'
import { PageHeading } from '../components/WorkspaceUI'
import { PlayerStatsPanel } from '../components/PlayerStatsPanel'

export function PlayerStatisticsPage() {
  useLanguage()
  const { playerId } = useParams()
  const [params] = useSearchParams()
  return <main className="wb-page"><PageHeading kicker={t("PLAYER PERFORMANCE")} title={t("Sporting statistics")} description={t("Explore recorded games, totals and trends. Only authorized sporting records are shown.")} /><PlayerStatsPanel key={`${playerId ?? 'me'}-${params.get('team_id') ?? ''}`} playerId={playerId ? Number(playerId) : undefined} teamId={params.get('team_id') ?? undefined} /></main>
}
