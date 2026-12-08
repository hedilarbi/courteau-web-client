# ADR 0001: Sécurité session HttpOnly, gardes de routes et cliquet qualité (web-client)

## Status
Accepted

## Context
`courteau-web-client` est l'application vitrine et de commande en ligne Next.js 15 (`src/`). L'audit Phase 3 a identifié :
- un cookie de session `"token"` posé via Server Action sans `httpOnly`, `sameSite` ni `secure`,
- une absence de garde serveur sur `/profil/*` et `/completer-profil`,
- un Route Handler `/app` (`src/app/(site)/app/route.js`) exportant `default async function` au lieu d'un export nommé `GET`,
- `/api/users/desabonnement` sans validation Zod `.strict()` ni rate-limiting,
- une dépendance serveur inutilisée (`stripe`), une configuration en double (`next.config.mjs`), et 20+ écrans legacy > 300 lignes.

## Decision
1. **Conserver JavaScript en Phase 3A avec typage strict progressif (`// @ts-check` + `tsc -p jsconfig.json --noEmit`)** sur `src/domain/`, `src/application/`, `src/infrastructure/` et les points d'entrée durcis (`actions.js`, `middleware.js`, `app/route.js`, `api/users/desabonnement/route.js`).
2. **Cookies de session `HttpOnly`**: `create(data)` dans `src/app/actions.js` valide la chaîne token via `sessionTokenSchema` (Zod) et configure `{ httpOnly: true, sameSite: "lax", secure: NODE_ENV === "production", path: "/", maxAge: 30 jours }`. `getToken()` reste exécuté côté serveur, préservant le contrat avec `UserContext.js` et `OtpContent.test.js`.
3. **Garde Edge dans `src/middleware.js`**: `/profil`, `/profil/*` et `/completer-profil` exigent un token présent, non expiré et dont `alg !== "none"` (vérification pure `inspectSessionToken`), redirigeant vers `/connexion` avec suppression du cookie expiré. `/supprimer-compte` reste explicitement public conformément aux exigences Apple App Store / Google Play.
4. **Suppression de `stripe` et `next.config.mjs`**, ajout des en-têtes HTTP de sécurité (`geolocation=(self)` pour la livraison client) et maintien d'un **cliquet qualité (`verifyQualityRatchet.mjs`)** imposant 0 nouveau fichier > 300 lignes avant décomposition des écrans legacy en Phase 3B.

## Consequences
- Les routes authentifiées client et la route `/api/users/desabonnement` résistent aux attaques XSS (cookie non lisible en JS), CSRF (`SameSite=Lax`), mass-assignment (`.strict()`), et abus automatisés (`429`).
- Les 55 tests unitaires existants restent compatibles sans régression.

## Alternatives considered
- Migrer immédiatement tout `courteau-web-client` vers TypeScript strict + découper les 20 écrans legacy en même temps (rejeté pour éviter les régressions massives hors périmètre Phase 3A).

