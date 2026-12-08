export function pccAiEnabled(env: NodeJS.ProcessEnv = process.env) {
  return env.PCC_AI_ENABLED === "1";
}

export function aiPausedResponse() {
  return Response.json({ error: "PCC AI is paused." }, {
    status: 503,
    headers: { "Cache-Control": "private, no-store" },
  });
}
