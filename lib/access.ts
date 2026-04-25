const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const ACCESS_COOKIE_NAME = "svo_access";

type AccessPayload = {
  email: string;
  exp: number;
};

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function getKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function getSecret(): string {
  return process.env.ACCESS_COOKIE_SECRET || process.env.STRIPE_WEBHOOK_SECRET || "local-dev-secret";
}

export async function createAccessCookie(email: string, ttlDays = 30): Promise<string> {
  const payload: AccessPayload = {
    email,
    exp: Math.floor(Date.now() / 1000) + ttlDays * 24 * 60 * 60
  };

  const payloadEncoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getKey(getSecret());
  const signature = await crypto.subtle.sign("HMAC", key, toArrayBuffer(encoder.encode(payloadEncoded)));
  const signatureEncoded = toBase64Url(new Uint8Array(signature));

  return `${payloadEncoded}.${signatureEncoded}`;
}

export async function verifyAccessCookie(token: string | null | undefined): Promise<AccessPayload | null> {
  if (!token) {
    return null;
  }

  const [payloadEncoded, signatureEncoded] = token.split(".");
  if (!payloadEncoded || !signatureEncoded) {
    return null;
  }

  const key = await getKey(getSecret());
  const isValid = await crypto.subtle.verify(
    "HMAC",
    key,
    toArrayBuffer(fromBase64Url(signatureEncoded)),
    toArrayBuffer(encoder.encode(payloadEncoded))
  );

  if (!isValid) {
    return null;
  }

  const payloadJson = decoder.decode(fromBase64Url(payloadEncoded));
  const payload = JSON.parse(payloadJson) as AccessPayload;

  if (!payload.email || !payload.exp) {
    return null;
  }

  if (payload.exp < Math.floor(Date.now() / 1000)) {
    return null;
  }

  return payload;
}
