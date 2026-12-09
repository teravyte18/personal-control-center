import assert from "node:assert/strict";
import test from "node:test";

const base = process.env.PCC_TEST_BASE_URL ?? "http://127.0.0.1:3000";

async function request(path, account, init = {}) {
  const headers = new Headers(init.headers);
  if (account) headers.set("x-pcc-user-email", account);
  const response = await fetch(base + path, { ...init, headers });
  const body = await response.json().catch(() => ({}));
  return { response, body };
}
const owner = "owner@example.test";
const member = "second-user@example.test";

test("Music insights protect identities and summarize real database events", async () => {
  const path = "/api/music/insights?mode=month&period=2026-01&tz=UTC";
  const unauthenticated = await request(path);
  assert.equal(unauthenticated.response.status, 401);
  const own = await request(path, owner);
  assert.equal(own.response.status, 200, JSON.stringify(own.body));
  assert.equal(own.body.plays, 3);
  assert.equal(own.body.uniqueTracks, 2);
  assert.equal(own.body.newTracks, 1);
  assert.equal(own.body.knownDurationMs, 70000);
  assert.equal(own.body.unknownDurationPlays, 1);
  assert.equal(own.body.topTracks[0].name, "Example A");
  assert.equal(own.body.rediscoveries.length, 1);
  assert.equal(own.body.rediscoveries[0].name, "Example A");
  assert.equal(own.body.topGenres[0].name, "Rock");
  assert.equal(own.body.taggedPlays, 1);

  const other = await request(path, member);
  assert.equal(other.response.status, 200, JSON.stringify(other.body));
  assert.equal(other.body.plays, 1);
  assert.equal(other.body.topTracks[0].name, "Other Account Track");
  assert.equal(other.body.topGenres.length, 0);
  assert.ok(!JSON.stringify(other.body).includes("Example A"));
});

test("music period values are validated and archive preferences are isolated", async () => {
  const invalid = await request("/api/music/insights?mode=month&period=2026-13&tz=UTC", owner);
  assert.equal(invalid.response.status, 400);
  const before = await request("/api/music/archive", owner);
  assert.equal(before.response.status, 200, JSON.stringify(before.body));
  assert.equal(before.body.enabled, false);
  const noAuth = await request("/api/music/archive");
  assert.equal(noAuth.response.status, 401);
  const malformed = await request("/api/music/archive", owner, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "configure", playlist: "https://example.com/playlist/invalid", threshold: 5, enabled: true }),
  });
  assert.equal(malformed.response.status, 400);
  const settings = await request("/api/music/archive", owner, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "configure", playlist: "https://open.spotify.com/playlist/1234567890123456789012", threshold: 5, enabled: false }),
  });
  assert.equal(settings.response.status, 200, JSON.stringify(settings.body));
  assert.equal(settings.body.playlistId, "1234567890123456789012");
  const other = await request("/api/music/archive", member);
  assert.equal(other.response.status, 200);
  assert.equal(other.body.playlistId, null);
});

test("Surprise me picks only qualified songs and does not leak between accounts", async () => {
  const unauthenticated = await request("/api/music/random");
  assert.equal(unauthenticated.response.status, 401);
  for (const [account, expected] of [
    [owner, "Random Archive Example"],
    [member, "Other Archive Example"],
  ]) {
    const first = await request("/api/music/random", account);
    assert.equal(first.response.status, 200, JSON.stringify(first.body));
    assert.equal(first.body.minimumPlays, 5);
    assert.equal(first.body.song.title, expected);
    assert.equal(first.body.song.qualifiedPlays, 5);
    assert.equal(first.body.song.spotifyUrl, `https://open.spotify.com/track/${first.body.song.trackId}`);
    const repeated = await request(`/api/music/random?exclude=${first.body.song.trackId}`, account);
    assert.equal(repeated.response.status, 200, JSON.stringify(repeated.body));
    assert.equal(repeated.body.song.title, expected, "Single eligible song must still be returned.");
  }
});

test("artist ranking sorts integer counts, not their text representations", async () => {
  const own = await request("/api/music/insights?mode=month&period=2026-02&tz=UTC", owner);
  assert.equal(own.response.status, 200, JSON.stringify(own.body));
  assert.equal(own.body.plays, 21);
  assert.deepEqual(own.body.topArtists.slice(0, 2).map((a) => [a.name, a.plays]), [
    ["Twelve Play Artist", 12],
    ["Nine Play Artist", 9],
  ]);
  assert.equal(own.body.taggedPlays, 0);
  assert.deepEqual(own.body.topGenres, []);
});

test("all-time insights include every recorded year, respect account isolation, and show annual trends", async () => {
  const path = "/api/music/insights?mode=all&period=all&tz=Europe/Lisbon";
  const unauthenticated = await request(path);
  assert.equal(unauthenticated.response.status, 401);
  const ownerResult = await request(path, owner);
  assert.equal(ownerResult.response.status, 200, JSON.stringify(ownerResult.body));
  assert.equal(ownerResult.body.period.mode, "all");
  assert.equal(ownerResult.body.plays, 35);
  assert.equal(ownerResult.body.uniqueTracks, 6);
  assert.equal(ownerResult.body.knownDurationPlays, 34);
  assert.equal(ownerResult.body.unknownDurationPlays, 1);
  assert.equal(ownerResult.body.knownDurationMs, 717000);
  assert.equal(ownerResult.body.taggedPlays, 1);
  assert.deepEqual(ownerResult.body.trend, [
    { period: "2024", plays: 10 },
    { period: "2025", plays: 1 },
    { period: "2026", plays: 24 },
  ]);
  assert.equal(ownerResult.body.topArtists[0].name, "Example Artist");
  assert.equal(ownerResult.body.topArtists[0].plays, 14);
  assert.ok(ownerResult.body.rediscoveries.some((entry) => entry.name === "Example A"));

  const memberResult = await request(path, member);
  assert.equal(memberResult.response.status, 200, JSON.stringify(memberResult.body));
  assert.equal(memberResult.body.plays, 6);
  assert.equal(memberResult.body.uniqueTracks, 2);
  assert.ok(!JSON.stringify(memberResult.body).includes("Example A"));
  const invalid = await request("/api/music/insights?mode=all&period=2026&tz=UTC", owner);
  assert.equal(invalid.response.status, 400);
});


test("listening and rediscovery remain read-only, scoped, and based on familiar older tracks", async () => {
  assert.equal((await request("/api/music/listening")).response.status,401);
  for(const [account,expected,other] of [[owner,"Random Archive Example","Other Archive Example"],[member,"Other Archive Example","Random Archive Example"]]) {
    const result=await request("/api/music/listening",account);
    assert.equal(result.response.status,200,JSON.stringify(result.body));
    assert.ok(Array.isArray(result.body.lately));
    assert.ok(result.body.rediscover.some(track=>track.name===expected));
    assert.ok(!JSON.stringify(result.body).includes(other));
    assert.ok(!JSON.stringify(result.body.rediscover).includes("Skipped Example"));
    for(const track of result.body.rediscover){assert.ok(track.plays>=5);assert.ok(Date.parse(track.lastHeardAt)<Date.now()-180*86400000);}
  }
});
