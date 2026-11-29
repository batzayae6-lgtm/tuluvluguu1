// POST /api/subscribe  { subscription, active, remove }
// Утасны push бүртгэлийг хадгална. active=false бол (хийх ажилгүй үед) сануулга явуулахгүй.
import { subsStore, isPushEndpoint, idOf } from "../lib/push.mjs";

const MAX_SUBS = 20;

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let body;
  try {
    body = await req.json();
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const endpoint = body?.subscription?.endpoint;
  if (!isPushEndpoint(endpoint)) return new Response("Bad subscription", { status: 400 });

  const store = subsStore();
  const id = idOf(endpoint);

  if (body.remove) {
    await store.delete(id);
    return Response.json({ ok: true, removed: true });
  }

  const existing = await store.get(id, { type: "json" });
  if (!existing) {
    const { blobs } = await store.list();
    if (blobs.length >= MAX_SUBS) return new Response("Too many subscriptions", { status: 429 });
  }
  await store.setJSON(id, { endpoint, active: !!body.active, updated: Date.now() });
  return Response.json({ ok: true });
};

export const config = { path: "/api/subscribe" };
