export const LISTENING_RECENT_DAYS = 30;
export const REDISCOVER_MINIMUM_PLAYS = 5;
export const REDISCOVER_DAYS_AWAY = 180;
export type ListeningTrack = { trackId: string; name: string; artist: string; plays: number; lastHeardAt: string };
export type MusicListening = { lately: ListeningTrack[]; rediscover: ListeningTrack[] };
