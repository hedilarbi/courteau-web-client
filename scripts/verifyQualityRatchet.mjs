import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const LEGACY_OVERSIZED_CAP = 19;
const PROTECTED_LAYERS = [
  "src/domain",
  "src/application",
  "src/infrastructure",
];

function collectSourceFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(full);
    return /\.(js|jsx)$/.test(entry.name) ? [full] : [];
  });
}

function evaluateFiles() {
  const files = collectSourceFiles(path.join(ROOT, "src"));
  const consoleViolations = [];
  const layerViolations = [];
  let oversizedCount = 0;

  for (const file of files) {
    const rel = path.relative(ROOT, file).replaceAll("\\", "/");
    const lines = fs.readFileSync(file, "utf8").split("\n");
    if (lines.length > 300) {
      oversizedCount += 1;
      if (PROTECTED_LAYERS.some((prefix) => rel.startsWith(prefix))) {
        layerViolations.push(`${rel} exceeds 300 lines (${lines.length})`);
      }
    }
    if (lines.some((line) => /console\.log\(/.test(line))) {
      consoleViolations.push(`${rel} contains console.log`);
    }
  }
  return { consoleViolations, layerViolations, oversizedCount };
}

const { consoleViolations, layerViolations, oversizedCount } = evaluateFiles();
if (
  consoleViolations.length > 0 ||
  layerViolations.length > 0 ||
  oversizedCount > LEGACY_OVERSIZED_CAP
) {
  console.error(
    [
      ...consoleViolations,
      ...layerViolations,
      oversizedCount > LEGACY_OVERSIZED_CAP
        ? `Oversized files grew from ${LEGACY_OVERSIZED_CAP} to ${oversizedCount}`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  process.exit(1);
}

console.log(
  `Quality ratchet passed: 0 console.log, 0 oversized new modules (legacy cap ${oversizedCount}/${LEGACY_OVERSIZED_CAP}).`,
);
