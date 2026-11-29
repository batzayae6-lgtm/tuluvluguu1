// GET /api/vapid → апп push-д бүртгүүлэхэд хэрэгтэй нийтийн түлхүүр
import { getVapid } from "../lib/push.mjs";

export default async () => {
  const { publicKey } = await getVapid();
  return Response.json({ publicKey }, { headers: { "Cache-Control": "no-store" } });
};

export const config = { path: "/api/vapid" };
