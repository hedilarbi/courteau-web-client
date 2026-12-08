const isMobile = process.argv.includes("--mobile");
const message = isMobile
  ? "test:e2e:mobile -> Non applicable : application Web Next.js sans cible React Native.\n"
  : "test:e2e:web -> Exécuté via Playwright.\n";
process.stdout.write(message);
