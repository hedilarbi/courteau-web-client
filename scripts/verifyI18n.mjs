import { listMessageKeys, translate } from "../src/domain/i18n/messages.js";

const keys = listMessageKeys();
if (keys.length === 0) {
  console.error("i18n check failed: empty dictionary.");
  process.exit(1);
}

for (const key of keys) {
  const value = translate(key, "fr", { retryAfterSeconds: 30 });
  if (!value || value.trim().length === 0) {
    console.error(`i18n check failed: empty translation for ${key}`);
    process.exit(1);
  }
}

console.log(`i18n check passed (${keys.length} fr keys verified).`);
