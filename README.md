# Social dashboard vv Grensland

Laat zien welke Instagram- en Facebook-posts scoren, welke niet, en deelt dat als tekst of afbeelding in WhatsApp.

## Instellen (Vercel → Settings → Environment Variables)

| Naam | Waarde |
| --- | --- |
| `FB_PAGE_ID` | Id van de Facebook-pagina |
| `FB_ACCESS_TOKEN` | Token die niet verloopt, zie het tabblad Koppeling |
| `IG_BUSINESS_ID` | Optioneel: wordt anders via de Facebook-pagina gevonden |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Uit Supabase |
| `CRON_SECRET` | Zelfbedachte lange tekst, nodig voor de dagelijkse meting |
| `META_GRAPH_VERSION` | Optioneel, standaard `v25.0` |

Voer `supabase/schema.sql` uit in Supabase. Opnieuw uitvoeren kan geen kwaad.

## Werking

- Elke ochtend, en bij openen als de cijfers ouder zijn dan 3 uur, haalt de app per kanaal de laatste 50 posts op en bewaart ze.
- **Score** = gemiddelde van bereik en interacties, elk gedeeld door de mediaan van datzelfde kanaal over 180 dagen. Vanaf 1,5× is het een topper, tot 0,67× bleef de post achter. Posts jonger dan 2 dagen krijgen geen oordeel en er zijn minstens 5 posts per kanaal nodig.
- Het onderwerp wordt herkend aan woorden in de tekst (`THEMES` in `lib/analyse.js`).

`npm run dev` start de app, `npm test` draait de tests. Achtergrond en bronnen: [docs/onderzoek.md](docs/onderzoek.md).
