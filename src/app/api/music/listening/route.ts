import { getMusicListening } from "@/server/music-listening";
import { AuthenticationRequiredError, resolveRequestUser } from "@/server/request-user";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    const user = await resolveRequestUser(request);
    return Response.json(await getMusicListening(user.id), {headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    if (error instanceof AuthenticationRequiredError) return Response.json({error:error.message},{status:401});
    console.error("Music listening lookup failed.", error);
    return Response.json({error:"Listening history could not be loaded."},{status:503});
  }
}
