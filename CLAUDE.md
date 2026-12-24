# Regler

- Projektet är en React + TypeScript-app (Vite) som körs som webbläsartillägg på Ny flik.
- `legacy/` är den gamla sidan och finns bara som referens. Ändra aldrig något där.
- Koden ligger i `src/`: komponenter i `src/components/`, hooks i `src/hooks/`, data i `src/data/`, typer i `src/types.ts`.
- Ikoner ligger i `public/logo/` och refereras med relativ sökväg, t.ex. `logo/github.svg`.
- TypeScript strict. Använd aldrig `any`.
- Gör bara den uppgift du blir tillsagd. Ändra bara filerna som uppgiften nämner.
- Ändra aldrig privata filer (`*.private.*`).
- All text som syns på sidan ligger i `src/i18n/locales/sv.json` och `en.json` och hämtas med `t('...')`. Skriv aldrig text direkt i komponenterna, och lägg alltid till nya texter i båda filerna.
