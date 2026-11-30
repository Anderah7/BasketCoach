import { useState } from 'react'
import { t, useLanguage } from '../i18n'
import { positionLabel } from '../services/format'
import { availabilityLabels, choosePlayer, courtPositionNames, courtPositions, selectionWarnings } from '../services/lineups'
import type { AvailabilityPlayer, AvailabilityStatus, CourtPlayer, CourtPosition } from '../types/lineups'
import { DetailModal } from './DetailModal'
import { Avatar } from './ProtectedMedia'
import './lineups.css'

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  useLanguage()
  return <span className={`availability-badge availability-${status.toLowerCase()}`}><span className="availability-dot" />{t(availabilityLabels[status])}</span>
}

export function LineupCourt({ players, roster = [], onChange, readOnly = false }: {
  players: CourtPlayer[]; roster?: AvailabilityPlayer[]; onChange?: (players: CourtPlayer[]) => void; readOnly?: boolean
}) {
  useLanguage()
  const [slot, setSlot] = useState<CourtPosition | null>(null)
  const [search, setSearch] = useState('')
  const byId = new Map(roster.map(player => [player.player_id, player]))
  const { unavailable, doubtful } = selectionWarnings(players, roster)
  return <div className="court-workspace">
    <div className="court-caption"><span>{t("Starting five")}</span><span>{players.length}/5 · {t("Basket at the bottom")}</span></div>
    <div className="lineup-court" role="group" aria-label={t("Basketball court: five tactical positions")}>
      <svg className="court-markings" viewBox="0 0 600 640" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="white" strokeWidth="3.5">
        <rect x="13" y="13" width="574" height="614" />
        <path d="M60 627V330a240 240 0 0 1 480 0v297M220 627V412h160v215M220 412a80 80 0 0 1 160 0" />
        <path d="M220 412a80 80 0 0 0 160 0" strokeDasharray="10 9" />
        <path d="M260 582h80M275 565a25 25 0 0 1 50 0" /><circle cx="300" cy="558" r="14" />
      </svg>
      {courtPositions.map(position => {
        const player = players.find(p => p.court_position === position)
        const status = player ? byId.get(player.player_id)?.status : undefined
        return <button key={position} type="button" className={`court-slot court-slot-${position}`} disabled={readOnly}
          aria-label={readOnly ? player?.name ?? t(courtPositionNames[position]) : t("Choose player for {0}", { '0': t(courtPositionNames[position]) })}
          onClick={() => { setSlot(position); setSearch('') }}>
          {player ? <><Avatar id={player.avatar_media_id} name={player.name} className="court-avatar" /><strong>{player.name}</strong><span>{positionLabel(player.position)}</span>
            {status && <span className={`court-availability availability-${status.toLowerCase()}`} title={t(availabilityLabels[status])} aria-label={t(availabilityLabels[status])}><span className="availability-dot" /></span>}</>
            : <><span className="court-placeholder" aria-hidden="true">+</span><strong>{position}</strong><span>{t(courtPositionNames[position])}</span></>}
        </button>
      })}
    </div>
    <p className="wb-muted court-help">{readOnly ? t("Saved selection. Player names and positions reflect the selection at the time.") : t("Tap a position to choose a player. Tactical slots do not restrict natural positions.")}</p>
    {!readOnly && unavailable.length > 0 && <div className="wb-notice court-attendance-warning" role="status">{t("Selected players marked unavailable: {0}. You can still save this selection.", { '0': unavailable.map(p => p.name).join(', ') })}</div>}
    {!readOnly && doubtful.length > 0 && <p className="court-attendance-doubt" role="status">{t("Check attendance with these doubtful players: {0}.", { '0': doubtful.map(p => p.name).join(', ') })}</p>}
    {slot && !readOnly && <DetailModal title={t("Choose player for {0}", { '0': t(courtPositionNames[slot]) })} onClose={() => setSlot(null)}>
      <div className="wb-stack"><label className="wb-field">{t("Search players")}<input autoFocus value={search} onChange={event => setSearch(event.target.value)} /></label>
        <div className="court-player-picker">{roster.filter(p => p.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())).map(player => {
          const occupied = players.find(p => p.player_id === player.player_id && p.court_position !== slot)
          const selected = players.some(p => p.player_id === player.player_id && p.court_position === slot)
          return <button key={player.player_id} type="button" className={`court-player-option${selected ? ' selected' : ''}`} disabled={Boolean(occupied)} onClick={() => {
            onChange?.(choosePlayer(players, slot, { ...player, court_position: slot })); setSlot(null)
          }}><Avatar id={player.avatar_media_id} name={player.name} className="court-picker-avatar" /><span className="court-player-name"><strong>{player.name}</strong><small>{positionLabel(player.position)}</small>{occupied && <small>{t("Already selected: {0}", { '0': occupied.court_position ?? '' })}</small>}</span><AvailabilityBadge status={player.status} /></button>
        })}</div>
        {!roster.length && <p className="wb-muted">{t("There are no players on this team yet.")}</p>}
        {players.some(p => p.court_position === slot) && <button type="button" className="wb-button wb-button-danger" onClick={() => { onChange?.(players.filter(p => p.court_position !== slot)); setSlot(null) }}>{t("Clear position")}</button>}
      </div>
    </DetailModal>}
  </div>
}
