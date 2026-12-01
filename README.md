# moleni.se

Bröllopssidan från tackkorten finns på [moleni.se](https://moleni.se/). Startsidan använder det valda mosaikurvalet från prototypen den 29 november 2026. Den tidigare inbjudan finns på `/inbjudan/` med stängd OSA. Gästerna lämnar bilder och filmer i det Google-formulär som startsidan länkar till. Google-inloggning behövs och svaren går till formulärägarens skyddade Google Drive.

## Utveckla från en ny miljö

Klona `joakimmoleni/wedding` och läs `AGENTS.md`. Kör `python3 build.py` i repots rot. Bygget hämtar [releasen med de godkända webbilderna](https://github.com/joakimmoleni/wedding/releases/tag/webbilder-2026-12-01), kontrollerar SHA-256 och kontrollerar att bildpaketet matchar `photos.js`. Kör `python3 -m http.server 3000 --directory _site` och öppna förhandsvisningen via miljöns webbport. Använd `python3 build.py sökväg/till/bildpaket.zip` om det versionsbundna paketet redan är hämtat. En vanlig ändring av sidan kräver ingen Drive-inloggning eller privat nyckel.

`photos.js` styr urvalet, ordningen, bildtexterna och beskärningen. Releasen innehåller de 49 publiceringsgodkända visningskopiorna. Råfiler och gästernas uppladdningar har sina egna skyddade källor. Vid godkänt bildbyte, skapa en ny release med enbart visningskopior och uppdatera manifest, releaseadress och SHA-256 tillsammans. Redigera eller ersätt inte bilagan i en release som en publicerad revision fortfarande använder.

## Publicera

Öppna en pull request mot `master`. Kontrollen i GitHub Actions bygger sidan utan att driftsätta ändringen. Granska startsidan vid mobil- och datorbredd, båda länkarna till formuläret och `/inbjudan/` med stängd OSA. Efter godkänd merge bygger och publicerar GitHub Pages från `master` med [Pages-arbetsflödet](.github/workflows/pages.yml). Kontrollera körningen för exakt revision och öppna både `https://moleni.se/` och `https://moleni.se/inbjudan/` efteråt. Vid ändring av uppladdningen, skicka en syntetisk fil och verifiera mottagningen i Google Drive med befintlig ägaråtkomst.
