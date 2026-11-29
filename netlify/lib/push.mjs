// Web Push туслах: VAPID түлхүүр (Netlify Blobs-д автоматаар үүсгэж хадгална),
// payload-гүй push илгээх. Мэдэгдлийн текстийг утсан дээрх service worker өөрөө бүтээнэ.
import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";

export const subsStore = () => getStore({ name: "push-subs", consistency: "strong" });
const keyStore = () => getStore({ name: "push-keys", consistency: "strong" });

const b64u = (buf) => Buffer.from(buf).toString("base64url");

// Зөвхөн жинхэнэ push үйлчилгээ рүү илгээхийг зөвшөөрнө
const PUSH_HOSTS = [
  /(^|\.)fcm\.googleapis\.com$/,
  /(^|\.)push\.apple\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/,
];
export function isPushEndpoint(endpoint) {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

export const idOf = (endpoint) => crypto.createHash("sha256").update(endpoint).digest("hex");

export function newVapid() {
  const { privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = privateKey.export({ format: "jwk" });
  const raw = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]);
  return { jwk, publicKey: b64u(raw) };
}

export async function getVapid() {
  const store = keyStore();
  let k = await store.get("vapid", { type: "json" });
  if (!k) {
    k = newVapid();
    await store.setJSON("vapid", k);
  }
  return k;
}

export function vapidJwt(endpoint, vapid, subject) {
  const aud = new URL(endpoint).origin;
  const header = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const claims = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject }));
  const key = crypto.createPrivateKey({ key: vapid.jwk, format: "jwk" });
  const sig = crypto.sign("sha256", Buffer.from(header + "." + claims), { key, dsaEncoding: "ieee-p1363" });
  return header + "." + claims + "." + b64u(sig);
}

// Хоосон push илгээх. Хариуд HTTP status буцаана (201 = амжилттай, 404/410 = бүртгэл хүчингүй)
export async function sendPush(endpoint, vapid) {
  const subject = process.env.VAPID_SUBJECT || process.env.URL || "mailto:tolovlogoo@example.com";
  const jwt = vapidJwt(endpoint, vapid, subject);
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      TTL: "3600",
      Urgency: "normal",
      Authorization: `vapid t=${jwt}, k=${vapid.publicKey}`,
    },
    body: new Uint8Array(0),
  });
  return res.status;
}
