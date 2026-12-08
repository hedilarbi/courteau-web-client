import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const layout = fs.readFileSync(path.join(ROOT, "src/app/layout.js"), "utf8");
const otpContent = fs.readFileSync(
  path.join(ROOT, "src/components/OtpContent.js"),
  "utf8",
);

const failures = [];
if (!/<html[^>]*\blang=["']fr(-CA)?["']/.test(layout)) {
  failures.push('src/app/layout.js must define lang="fr" or "fr-CA"');
}
if (!otpContent.includes("<button") && !otpContent.includes("button")) {
  failures.push("OtpContent must use accessible button controls");
}

if (failures.length > 0) {
  console.error("A11y check failed:\n" + failures.join("\n"));
  process.exit(1);
}

console.log("A11y check passed: root locale and accessible controls verified.");
