# Personal OS

Dashboard personale: attività, calendario, abitudini, obiettivi, finanze, salute, studio, diario e notizie.

- **Sito:** HTML, CSS e moduli JavaScript senza build, serviti da GitHub Pages.
- **Dati:** Supabase. Un solo account, il proprietario, può leggerli e modificarli. Nel codice non ci sono dati personali; la chiave in `js/config.js` è quella pubblica.
- **Notizie:** funzione `pos-news`, legge i feed RSS delle testate a orari fissi.
- **Google Calendar:** funzione `pos-calendar`, legge il link iCal segreto salvato nel secret `GCAL_ICS_URL`.
- **Ripetizioni:** pagina pubblica in `prenota/`, funzione `rip-prenota` (secret `SMTP_USER` e `SMTP_PASS`, password per le app di Gmail; `CAL_URL`, script `supabase/google-calendar.gs` che mette le lezioni nel calendario), tabelle nello schema `rip`. Prove in `tests/ripetizioni/`.

In locale (`python3 -m http.server`) i dati restano nel browser. Con `?cloud` nell'indirizzo si usa Supabase.
