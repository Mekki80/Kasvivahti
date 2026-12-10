# Kasvivahti 0.5 – ilmoituspalvelu

GitHub Pages pysyy käyttöliittymänä. Tämä erillinen Cloudflare Worker lähettää Web Push -ilmoitukset myös, kun sovellus on kiinni. SQLite Durable Object säilyttää yhden puhelimen tilauksen ja kasteluarvion tarvitsemat tiedot, ei hoitopäiväkirjaa.

1. Cloudflare Dashboard > Workers & Pages > Create application > Import a repository, valitse Mekki80/Kasvivahti. Valitse **push-server** juurihakemistoksi, main-haara ja komento **npx wrangler deploy**. Käytä Free-pakettia.
2. Kun Worker on julkaistu, Settings > Variables and Secrets > Add > Secret, nimi **SETUP_KEY**, arvo itse luotu satunnainen vähintään 24 merkin salasana (mieluiten 32+). Älä tallenna avainta GitHubiin. Deploy.
3. Kopioi Workerin oma https://...workers.dev-osoite. Kasvivahti > Asetukset > Puhelimen taustailmoitukset: osoite, sama avain, muistutustunti ja Yhdistä. Salli ilmoitukset, paina Testi-ilmoitus.
4. Muutokset synkronoituvat verkkoyhteydellä; offline-tilassa seuraavan avauksen tai verkkoyhteyden yhteydessä. Ilmoitukset tulevat korkeintaan kerran päivässä valitusta tunnista alkaen. Poista käytöstä sovelluksesta ennen osoitteen tai avaimen vaihtoa. Jos vaihdat puhelinta, viimeisin synkronoitu tilaus korvaa edellisen.

Testit: cd push-server && npm install && npm test. VAPID-avaimet luodaan palvelussa eikä niitä julkaista. Worker ei hyväksy yhteyksiä ilman SETUP_KEY-avainta. Ilmoituspalvelu on yhden käyttäjän / puhelimen käyttöön.
