import "server-only";
import { getDatabase } from "@/server/database";
import { LISTENING_RECENT_DAYS, REDISCOVER_DAYS_AWAY, REDISCOVER_MINIMUM_PLAYS, type ListeningTrack, type MusicListening } from "@/domain/music-listening";
type Row = { track_id: string; name: string; artist: string; plays: string; last_heard: Date | string };
const map = (row: Row): ListeningTrack => ({trackId:row.track_id,name:row.name,artist:row.artist,plays:Number(row.plays),lastHeardAt:new Date(row.last_heard).toISOString()});

/** Read-only derivations. Every event and metadata join is scoped to the session user. */
export async function getMusicListening(userId: string): Promise<MusicListening> {
  const sql = getDatabase();
  const [recent, forgotten] = await Promise.all([
    sql<Row[]>`
      select p.track_id, t.name, t.artist, count(*)::text as plays, max(p.played_at) as last_heard
      from spotify_play_events p
      join spotify_tracks t on t.user_id = p.user_id and t.track_id = p.track_id
      where p.user_id = ${userId} and p.played_at >= now() - ${LISTENING_RECENT_DAYS} * interval '1 day'
        and p.played_at <= now() and (p.ms_played >= 30000 or p.ms_played is null)
      group by p.track_id, t.name, t.artist
      order by count(*) desc, max(p.played_at) desc, p.track_id limit 8
    `,
    sql<Row[]>`
      with familiar as (
        select track_id, count(*) filter (where ms_played >= 30000 or ms_played is null)::text as plays,
          max(played_at) as last_heard
        from spotify_play_events where user_id = ${userId}
        group by track_id
        having count(*) filter (where ms_played >= 30000 or ms_played is null) >= ${REDISCOVER_MINIMUM_PLAYS}
          and max(played_at) < now() - ${REDISCOVER_DAYS_AWAY} * interval '1 day'
      )
      select f.track_id, t.name, t.artist, f.plays, f.last_heard
      from familiar f join spotify_tracks t on t.user_id = ${userId} and t.track_id = f.track_id
      order by f.last_heard asc, f.plays::bigint desc, f.track_id limit 8
    `,
  ]);
  return {lately:recent.map(map),rediscover:forgotten.map(map)};
}
