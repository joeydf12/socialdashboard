# Onderzoek: het dashboard goed werkend krijgen

23 december 2026. De webpagina's zijn gelezen via zoekresultaten (samenvattingen en fragmenten), niet volledig geopend. Alleen de broncode op GitHub is zelf bekeken. Waar bronnen elkaar tegenspreken staat dat erbij.

## Wat er mis was

1. `post_impressions_unique` is door Meta uitgefaseerd; `plays` is volgens derden ook verdwenen [1, 2, 5, 6, 7]. De opvolgers zijn `post_total_media_view_unique` en `views`.
2. Eén ongeldige metric laat het hele verzoek mislukken, dus ook de geldige cijfers ontbraken [6, 8].
3. Graph API v21, die de app gebruikte, stopt op 21 januari 2027 [3, 4].
4. De dagelijkse meting is één keer gelukt, op 18 augustus 2026. De oorzaak is van buitenaf niet te zien: een verlopen token of een ontbrekende `CRON_SECRET` ligt voor de hand.
5. Next.js bewaarde antwoorden van Supabase in een cache, waardoor nieuwe metingen niet zichtbaar werden (zelf vastgesteld in een test).
6. Heatmap, maandvergelijking, uitslagen en bereik van nieuw publiek waren verzonnen testdata.

## Keuzes

- **Token:** een token van een systeemgebruiker, of een paginatoken op basis van een langlopend gebruikerstoken, heeft geen verloopdatum [9, 10, 11]. Hij kan wel ongeldig worden, bijvoorbeeld bij gewijzigde rechten.
- **App Review:** voor eigen accounts lijkt Standard Access genoeg [12, 13], maar de pagina over systeemgebruikers noemt wel een review [14]. Dit blijkt pas bij het aanmaken.
- **Vertraging:** Instagram-cijfers kunnen tot 48 uur achterlopen [15]. Daarom geen oordeel over posts jonger dan 2 dagen.
- **Oude posts:** posts van vóór de omzetting naar een zakelijk account hebben geen statistieken [16, 17].
- **Score:** vergelijken met de eigen mediaan, niet het gemiddelde, want één uitschieter trekt dat scheef [18, 19]. Landelijke of profcijfers zeggen weinig over een amateurclub.
- **Delen:** `wa.me/?text=` opent WhatsApp met tekst zonder nummer [20]. Op iPhone gaan tekst en afbeelding samen vaak mis [21, 22], dus dat zijn aparte knoppen. Bestanden delen mag alleen direct na een tik [23, 24].
- **Export als reserve:** Business Suite levert een CSV met één regel per post [25, 26, 27]. De tijdzone daarin is nergens beschreven, dus die posts tellen niet mee bij dag en tijdstip.
- **Dagelijkse meting:** op het gratis Vercel-abonnement mag een cron één keer per dag draaien, ergens binnen het ingestelde uur [28].

## Wat meestal werkt (toets dit aan jullie eigen cijfers)

- Reels bereiken eerder nieuwe mensen, fotoseries geven meer interactie [29]. Bij sportclubs wereldwijd hadden fotoseries de meeste interacties op Instagram [30].
- Doorsturen telt zwaar mee voor bereik buiten de eigen volgers [31, 32].
- Bij een amateur-rugbyclub reageerden jongeren op beeld en beweging en ouderen op informatie [33].
- Over het beste tijdstip spreken grote onderzoeken elkaar tegen: doordeweeks overdag [34, 35] of juist weekendavonden [36]. NOC*NSF noemde in 2021 19:00 uur voor Instagram [37].
- Over amateurvoetbal zelf zijn geen goede cijfers gevonden.

Let op bij jeugdfoto's: vraag ouders per kanaal toestemming [38, 39]; een bord bij de ingang is niet genoeg [40].

## Bronnen

1. [Meta: uitgefaseerde Page-metrics](https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics)
2. [Meta: Page/Post Insights](https://developers.facebook.com/docs/graph-api/reference/insights/)
3. [Meta: Graph API changelog](https://developers.facebook.com/docs/graph-api/changelog)
4. [Conferbot: versiekalender](https://www.conferbot.com/blog/graph-api-version-calendar)
5. [Meta: Instagram Media Insights](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights)
6. [TryPost pull request 320](https://github.com/trypostit/trypost/pull/320)
7. [Instagram Insights API, Adeli](https://www.tryadeli.com/blog/instagram-insights-api)
8. [TryPost broncode](https://github.com/trypostit/trypost)
9. [Meta: langlopende tokens](https://developers.facebook.com/documentation/facebook-login/guides/access-tokens/get-long-lived)
10. [Meta: access tokens](https://developers.facebook.com/docs/facebook-login/guides/access-tokens)
11. [Meta: tokens voor systeemgebruikers](https://developers.facebook.com/docs/business-management-apis/system-users/install-apps-and-generate-tokens)
12. [Meta: Instagram Platform overzicht](https://developers.facebook.com/documentation/instagram-platform/overview.md)
13. [Meta: permissies](https://developers.facebook.com/docs/permissions)
14. [Meta: systeemgebruikers](https://developers.facebook.com/docs/business-management-apis/system-users/overview)
15. [Meta: Instagram insights](https://developers.facebook.com/docs/instagram-platform/insights/)
16. [Supermetrics: afwijkingen Instagram](https://docs.supermetrics.com/docs/about-discrepancies-in-instagram-insights-data)
17. [Funnel: Instagram koppelen](https://help.funnel.io/articles/2958026-how-to-connect-instagram)
18. [SociaVault: outlier finder](https://sociavault.com/skills/outlier-finder)
19. [Virlo: outlier-score](https://virlo.ai/learning/social-data-apis/how-outlier-scoring-works-in-a-social-data-api)
20. [WhatsApp: click to chat](https://faq.whatsapp.com/5913398998672934)
21. [WebKit bug 251500](https://onbugs.webkit.org/show_bug.cgi?id=251500)
22. [WebKit bug 244408](https://auto-bugs.webkit.org/show_bug.cgi?id=244408)
23. [web.dev: Web Share](https://web.dev/articles/web-share)
24. [W3C: Web Share API](https://www.w3.org/TR/web-share/)
25. [Poststeady: Business Suite exporteren](https://www.poststeady.com/resources/export-meta-business-suite-analytics)
26. [Poststeady: Instagram naar CSV](https://www.poststeady.com/resources/export-instagram-insights-to-csv)
27. [Freemap: kolommen van een echte export](https://github.com/FreemapSlovakia/freemap-v3-react)
28. [Vercel: limieten voor cron](https://vercel.com/docs/cron-jobs/usage-and-pricing)
29. [Buffer: meer volgers op Instagram](https://buffer.com/nl/resources/meer-volgers-op-instagram)
30. [Emplifi: sportclubs Q3 2026](https://emplifi.io/resources/q3-2026-sport-club-worldwide-benchmarks/)
31. [Buffer: Instagram-algoritme](https://buffer.com/resources//instagram-algorithms/)
32. [Search Engine Journal: sends](https://www.searchenginejournal.com/instagram-algorithm-shift-why-sends-matter-more-than-ever/521389/)
33. [Journal: amateur-rugbyclub Petersfield](https://openjournals.ljmu.ac.uk/PJMR/article/view/2753)
34. [Sprout Social: beste tijden](https://sproutsocial.com/insights/best-times-to-post-on-social-media/)
35. [Buffer: beste tijd op Instagram](https://buffer.com/resources/when-is-the-best-time-to-post-on-instagram)
36. [Iconosquare: beste tijden](https://www.iconosquare.com/blog/best-time-to-post-on-social-media)
37. [NOC*NSF: toolkit](https://cdn.nocnsf.nl/media/5118/001_hm_noc-nsf_handleiding_toolkit_a4_v2.pdf)
38. [KNVB: beeldmateriaal en privacy](https://www.knvb.nl/node/72179)
39. [Legiscope: AVG voor verenigingen](https://www.legiscope.com/blog/avg-verenigingen-stichtingen.html)
40. [Radar: foto's van kinderen](https://radar.avrotros.nl/artikel/fragment-de-gevolgen-van-het-delen-van-fotos-met-kinderen-op-social-media-61535)
