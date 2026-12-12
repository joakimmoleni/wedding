# moleni.se

Bröllopssidan från tackkorten finns på [moleni.se](https://moleni.se/). Startsidan använder det valda mosaikurvalet från prototypen den 29 november 2026. Den tidigare inbjudan finns på `/inbjudan/` med stängd OSA. Gästerna kan skicka upp till tio filer åt gången utan inloggning via `/skicka/`. Originalen hamnar i en privat Drive-mapp på ett separat konto. Det tidigare Google-formuläret finns kvar som reserv för exempelvis större filmer. Det kräver inloggning och använder formulärägarens ursprungliga Drive. Ingen av vägarna publicerar något automatiskt.

## Privat mottagning

`receiver/` är källkod för en separat, versionslåst Apps Script-webbapp. Pages bygger bara de uttryckligen listade webbplatsfilerna. Vid ändring av mottagaren, granska koden och uppdatera Google-versionen separat. Webbappen körs som ägaren med Drive v3 och enbart `drive.file`. Den publika adressen i `skicka/send.js` ger möjlighet att lämna filer. Inga funktioner för listning, läsning eller borttagning exponeras.

Sätt `MODE` till `closed` i skriptegenskaperna för att stänga mottagningen direkt. Använd `test` för den låsta testbilden och `open` för gäster. Rör inte `INBOX`, `BOUND`, `LEDGER` eller kvittona vid uppdateringar. Dessa privata värden binder mottagaren till appens egen mapp, dess förälder, ägaren och en läsare samt håller reda på gränser och fil-id. Flytt eller ändrad delning kan stoppa mottagningen. Kontrollera mapp och fil med ägaråtkomst före öppning. Lägg aldrig privata identifierare i källkoden.

Tak per fil är 20 MiB. Högst 45 nya reservationer per tiominutersperiod och totalt 1 200 filer eller 8 GB. Minst 2 GB ska finnas kvar på kontot efter en skrivning. Även avbrutna reservationer kan förbruka utrymme i räknaren. Samma omförsök på sidan återanvänder ett id, medan ett nytt filval skapar nya id:n. Formatkontroll är inget virusskydd. Behandla inskickade filer som okända och granska före eventuell publicering.

## Utveckla från en ny miljö

Klona `joakimmoleni/wedding` och läs `AGENTS.md`. Kör `python3 build.py` i repots rot. Bygget hämtar [releasen med de godkända webbilderna](https://github.com/joakimmoleni/wedding/releases/tag/webbilder-2026-12-01), kontrollerar SHA-256 och kontrollerar att bildpaketet matchar `photos.js`. Kör `python3 -m http.server 3000 --directory _site` och öppna förhandsvisningen via miljöns webbport. Använd `python3 build.py sökväg/till/bildpaket.zip` om det versionsbundna paketet redan är hämtat. En vanlig ändring av sidan kräver ingen Drive-inloggning eller privat nyckel.

`photos.js` styr urvalet, ordningen, bildtexterna och beskärningen. Releasen innehåller de 49 publiceringsgodkända visningskopiorna. Råfiler och gästernas uppladdningar har sina egna skyddade källor. Vid godkänt bildbyte, skapa en ny release med enbart visningskopior och uppdatera manifest, releaseadress och SHA-256 tillsammans. Redigera eller ersätt inte bilagan i en release som en publicerad revision fortfarande använder.

## Publicera

Öppna en pull request mot `master`. Kontrollen i GitHub Actions bygger sidan utan att driftsätta ändringen. Granska startsidan vid mobil- och datorbredd, båda länkarna till `/skicka/`, reservlänken och `/inbjudan/` med stängd OSA. Efter godkänd merge bygger och publicerar GitHub Pages från `master` med [Pages-arbetsflödet](.github/workflows/pages.yml). Kontrollera körningen för exakt revision och öppna `https://moleni.se/`, `https://moleni.se/skicka/` och `https://moleni.se/inbjudan/` efteråt. Vid ändring av uppladdningen, skicka en syntetisk fil och verifiera mottagningen i Google Drive med befintlig ägaråtkomst.
