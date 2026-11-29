// 2 цаг тутмын сануулга (scheduled function).
// Cron нь UTC цагаар: 0,2,...,14 UTC = Улаанбаатарын 08:00, 10:00, ..., 22:00.
// Шөнө сэрээхгүйн тулд 22:00-08:00 хооронд явуулахгүй.
// Өөрчлөх бол: "0 */2 * * *" = өдөр шөнөгүй 2 цаг тутам, "0 0-14 * * *" = 1 цаг тутам гэх мэт.
import { subsStore, getVapid, sendPush } from "../lib/push.mjs";

export default async () => {
  const store = subsStore();
  const vapid = await getVapid();
  const { blobs } = await store.list();
  let sent = 0;
  for (const { key } of blobs) {
    const s = await store.get(key, { type: "json" });
    if (!s || !s.active) continue;
    try {
      const status = await sendPush(s.endpoint, vapid);
      if (status === 404 || status === 410) await store.delete(key);
      else if (status >= 200 && status < 300) sent++;
      else console.warn("push status", status);
    } catch (e) {
      console.error("push failed", e);
    }
  }
  console.log(`remind: ${sent} мэдэгдэл илгээв`);
};

export const config = { schedule: "0 0-14/2 * * *" };
