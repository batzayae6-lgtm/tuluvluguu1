// POST /api/test-push  { endpoint } → тухайн утас руу яг одоо нэг сануулга илгээнэ (турших товч)
import { subsStore, getVapid, sendPush, idOf } from "../lib/push.mjs";

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let body;
  try {
    body = await req.json();
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  if (typeof body?.endpoint !== "string") return new Response("Bad request", { status: 400 });
  const store = subsStore();
  const s = await store.get(idOf(body.endpoint), { type: "json" });
  if (!s) return new Response("Not subscribed", { status: 404 });
  const status = await sendPush(s.endpoint, await getVapid());
  return Response.json({ ok: status >= 200 && status < 300, status });
};

export const config = { path: "/api/test-push" };
