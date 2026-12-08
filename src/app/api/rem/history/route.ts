import { aiPausedResponse, pccAiEnabled } from "@/server/ai-features";
import { remRoute } from '@/server/rem-chat';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  if (!pccAiEnabled()) return aiPausedResponse();
  return remRoute(request, 'history');
}
