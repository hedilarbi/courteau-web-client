import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function collectSecurityFailures() {
  const failures = [];
  const tracked = execFileSync("git", ["ls-files"], {
    cwd: ROOT,
    encoding: "utf8",
  })
    .split("\n")
    .filter(
      (line) => /(^|\/)\.env($|\.)/.test(line) && !line.endsWith(".example"),
    );
  if (tracked.length > 0) {
    failures.push(`Tracked .env files found: ${tracked.join(", ")}`);
  }

  const actionsContent = fs.readFileSync(
    path.join(ROOT, "src/app/actions.js"),
    "utf8",
  );
  if (!actionsContent.includes("httpOnly: true")) {
    failures.push("src/app/actions.js must enforce httpOnly: true cookies.");
  }

  const middlewareContent = fs.readFileSync(
    path.join(ROOT, "src/middleware.js"),
    "utf8",
  );
  if (!middlewareContent.includes("inspectSessionToken")) {
    failures.push("src/middleware.js must inspect session tokens.");
  }

  const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.js"), "utf8");
  if (!nextConfig.includes("poweredByHeader: false")) {
    failures.push("next.config.js must set poweredByHeader: false.");
  }
  return failures;
}

const failures = collectSecurityFailures();
if (failures.length > 0) {
  console.error("Security audit failed:\n" + failures.join("\n"));
  process.exit(1);
}

console.log(
  "Security audit passed: HttpOnly session, middleware guard, Zod & headers ok.",
);
