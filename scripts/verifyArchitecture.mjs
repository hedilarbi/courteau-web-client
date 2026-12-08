import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FORBIDDEN_DOMAIN = [
  /from\s+["']next\//,
  /from\s+["']react/,
  /from\s+["']axios/,
  /@\/infrastructure\//,
  /@\/services\//,
  /@\/app\//,
];
const FORBIDDEN_APPLICATION = [
  /from\s+["']next\//,
  /from\s+["']react/,
  /from\s+["']axios/,
  /@\/infrastructure\//,
  /@\/services\//,
];

function collectFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return entry.name === "__tests__" ? [] : collectFiles(full);
    }
    return entry.name.endsWith(".js") ? [full] : [];
  });
}

function checkLayer(dirName, patterns) {
  const failures = [];
  for (const file of collectFiles(path.join(ROOT, dirName))) {
    const content = fs.readFileSync(file, "utf8");
    for (const pattern of patterns) {
      if (pattern.test(content)) {
        failures.push(
          `${path.relative(ROOT, file)} matches forbidden import ${pattern}`,
        );
      }
    }
  }
  return failures;
}

const failures = [
  ...checkLayer("src/domain", FORBIDDEN_DOMAIN),
  ...checkLayer("src/application", FORBIDDEN_APPLICATION),
];

if (failures.length > 0) {
  console.error("Architecture violations:\n" + failures.join("\n"));
  process.exit(1);
}

console.log("Architecture check passed: domain/application boundaries ok.");
