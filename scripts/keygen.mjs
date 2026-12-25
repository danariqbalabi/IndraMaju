// Buat pasangan kunci Ed25519 untuk checkpoint log audit.
// Kunci privat → env ED25519_PRIVATE_KEY (Vercel, jangan di-commit). Kunci publik → README dan /pubkey.
import * as ed from "@noble/ed25519";

const priv = ed.utils.randomSecretKey();
const pub = await ed.getPublicKeyAsync(priv);
console.log(`ED25519_PRIVATE_KEY=${ed.etc.bytesToHex(priv)}`);
console.log(`kunci publik: ${ed.etc.bytesToHex(pub)}`);
