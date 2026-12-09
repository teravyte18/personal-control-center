"use client";
import { useEffect, useState } from "react";
import { type MusicListening, type ListeningTrack, REDISCOVER_DAYS_AWAY, REDISCOVER_MINIMUM_PLAYS } from "@/domain/music-listening";
import { MusicRandomSong } from "@/components/music-random-song";
function Songs({tracks,rediscover=false}:{tracks:ListeningTrack[];rediscover?:boolean}) {
  return <ul>{tracks.map(track=><li key={track.trackId} className="pcc-listening-song"><a target="_blank" rel="noopener noreferrer" href={`https://open.spotify.com/track/${encodeURIComponent(track.trackId)}`}><span className="pcc-record-title">{track.name}</span><span className="pcc-record-meta">{track.artist}</span></a><span className="pcc-record-meta">{rediscover ? `Last heard ${new Date(track.lastHeardAt).toLocaleDateString(undefined,{month:"short",year:"numeric"})}` : `${track.plays} plays`}</span></li>)}</ul>;
}
export function MusicListeningPanel() {
  const [data,setData] = useState<MusicListening|null>(null);
  const [error,setError] = useState("");
  const [attempt,setAttempt] = useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    void fetch("/api/music/listening",{cache:"no-store",signal:controller.signal}).then(async response=>{
      const value=await response.json();
      if(!response.ok)throw Error(value.error||"Listening history could not be loaded.");
      setData(value);setError("");
    }).catch(reason=>{if(!controller.signal.aborted)setError(reason instanceof Error?reason.message:"Listening history could not be loaded.");});
    return ()=>controller.abort();
  },[attempt]);
  if(error)return <div className="pcc-panel mt-6"><p role="status">{error}</p><button className="pcc-control mt-3" onClick={()=>{setError("");setAttempt(value=>value+1);}}>Try again</button></div>;
  if(!data)return <p className="pcc-record-meta mt-6" role="status">Loading listening history…</p>;
  return <div className="pcc-listening mt-6">
    <section><h3 className="pcc-section-title">Listening lately</h3><p className="pcc-record-meta mt-1">Your most played songs in the last 30 days.</p><div className="pcc-panel mt-4">{data.lately.length ? <Songs tracks={data.lately} /> : <p className="pcc-record-meta">No recent listens recorded. Your older history is still in History.</p>}</div></section>
    <section><h3 className="pcc-section-title">Rediscover</h3><p className="pcc-record-meta mt-1">Familiar songs you haven’t heard in a while.</p><div className="pcc-panel mt-4">{data.rediscover.length ? <Songs tracks={data.rediscover} rediscover /> : <p className="pcc-record-meta">No forgotten favourites yet. This uses {REDISCOVER_MINIMUM_PLAYS} recorded listens and at least {REDISCOVER_DAYS_AWAY} days away.</p>}</div><p className="pcc-record-meta mt-3">Based on recorded history; missing listens can affect these picks.</p><details className="mt-5"><summary className="pcc-control">Surprise me from the archive</summary><MusicRandomSong /></details></section>
  </div>;
}
