import { t, useLanguage } from '../i18n'
import { FriendsProvider, useFriends } from '../contexts/FriendsContext'
import { FriendshipControls } from './FriendshipControls'
import { Notice } from './WorkspaceUI'

function PlayerConnection({ userId }: { userId: number }) {
  useLanguage()
  const { data, loading, error, feedback, busy, refresh } = useFriends()
  return <section className="wb-modal-section">
    <h3>{t("Friendship")}</h3>
    {feedback && <Notice kind={feedback.kind}>{t(feedback.message)}</Notice>}
    {error && <Notice kind="error">{t("Could not check your friendship: ")}{t(error)} <button className="wb-button wb-button-link" type="button" disabled={loading || busy !== null} onClick={() => void refresh()}>{t("Try again")}</button></Notice>}
    {!data && loading && <Notice>{t("Checking your friendship...")}</Notice>}
    {data && <FriendshipControls person={{ id: userId, username: null }} />}
  </section>
}

export function PlayerFriendshipSection({ userId }: { userId: number }) {
  return <FriendsProvider key={userId}><PlayerConnection userId={userId} /></FriendsProvider>
}
