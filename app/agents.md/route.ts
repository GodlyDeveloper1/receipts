import { agentsMd } from "@/lib/agentdoc";
export function GET(req: Request) {
  return new Response(agentsMd(new URL(req.url).origin), { headers: { "content-type": "text/markdown; charset=utf-8" } });
}
