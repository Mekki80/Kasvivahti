# Kasvivahti 1.3

Asennettava suomenkielinen PWA. Käyttää selaimen paikallista tallennustilaa. Hoitohistoria tallennetaan pilveen vain käyttäjän erikseen ottamalla varmuuskopioinnilla. Ei analytiikkaa. Vie varmuuskopio säännöllisesti. Sovellus toimii ensimmäisen verkkolatauksen jälkeen myös ilman verkkoa, mikäli selaimen välimuisti on käytettävissä.

## GitHub Pages

Lataa tämän hakemiston tiedostot repositorion juureen. Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save. Avaa Pages-asetusten näyttämä URL Androidin Chromessa ja valitse valikosta Asenna sovellus tai Lisää aloitusnäyttöön.

## Muistutukset

Kastelun arvioitu eräpäivä lasketaan viimeisimmästä todellisesta kastelupäivästä. Kalenterivienti on käytettävissä. Automaattiset push-ilmoitukset ovat käytettävissä yhdistetyn Worker-palvelun kautta; koko hoitohistorian pilvisynkronointia ei vielä ole. Tarkista mullan kosteus ennen kastelua.


## Taustailmoitukset

Katso [ilmoituspalvelun käyttöönotto](push-server/README.md). Ominaisuus tarvitsee erikseen julkaistun Worker-palvelun.


## Muu hoito (0.7)

Hoito-välilehti: lannoitus, ruukun ja mullan tarkistus, lehtien puhdistus sekä tuholaistarkistus. Ensimmäinen kirjattu hoito käynnistää muistutuksen; väli ja käytössäolo muokattavissa. Lannoitus oletuksena maalis–syyskuu, mullan tarkistus maalis–toukokuu. Kastelun laskuri pysyy erillään. Hoitomuistutusten päivät ja välit synkronoidaan samaan ilmoituspalveluun. Cloudflare Worker on päivitettävä samaan versioon automaattisista ilmoituksista varten.


## Olosuhteet (0.8)

Valitse suomalainen paikkakunta. Open-Meteo tarjoaa ulkosään, päivän pituuden, auringonpaistetunnit, nousu- ja laskuajat sekä viiden päivän ennusteen. Paikkahaku perustuu GeoNamesiin. Huonelämpö, kosteus, ikkunan suunta ja kasvivalotunnit kirjataan itse ja säilytetään paikallisesti. Näistä muodostetaan neuvoja. Sää ei muuta kastelulaskuria; olemassa oleva ilmoituspalvelu toimii ennallaan. Sääennuste edellyttää verkkoyhteyttä, viimeisin saman päivän ennuste voidaan näyttää välimuistista. Päivän pituus voidaan arvioida myös offline-tilassa.


## Oppiva kasteluarvio (0.9)

Kasvi oppii saman vuodenajan vähintään kolmesta päättyneestä kastelujaksosta, joissa on kirjattu riittävän kuiva multa. Myöhäinen kastelu tai kuiva havainto ei yksin pidennä väliä. Pidentämiseen vaaditaan myöhäinen kostea/märkä havainto. Viimeiset enintään kahdeksan jaksoa kahden vuoden sisältä, mediaani ja perusarvion tasapainotus; vaihteluväli enintään noin −33/+25 %. Oppiminen nollautuu, kun olennaiset kasvupaikka-asetukset tai käsin muokattu kastelupäivä muuttuvat, tai todellinen mullan-/ruukunvaihto kirjataan. Nollaus ja käytöstäpoisto kasvikohtaisesti. Viimeisin todellinen kastelu on edelleen laskennan alku. Raakahistoria jää paikalliseksi, palvelimelle synkronoidaan vain opitut kausikohtaiset välit. Uusi Worker tarvitaan opittujen taustamuistutusten käyttöön.


## Tunnistus (1.0)

Tunnistus-välilehti: kamerakuva tai kuvatiedosto, paikallinen JPEG-muunnos (1280 px pisin sivu), tunnistus Pl@ntNetin kautta, enintään viisi ehdotusta ja siirtyminen kasvikirjastoon. Käyttöönotto: luo maksuton avain https://my.plantnet.org/ ja lisää Cloudflare Workerille Secret `PLANTNET_API_KEY`. Älä julkaise avainta. Worker 1.0 on julkaistava; sama SETUP_KEY suojaa tunnistusreittiä. Kuva lähetetään vain käyttäjän painaessa Tunnista kasvi, eikä Kasvivahti tallenna sitä pysyvästi. Oirekartoitus on paikallinen sääntöpohjainen, ei kuvatunnistukseen perustuva tautidiagnoosi.


## Pilvivarmuuskopio (1.1)

Asetukset → Pilvivarmuuskopio. Sama Worker ja henkilökohtainen avain. Uusin ja edellinen kopio säilytetään palvelimen SQLite Durable Objectissa. Varmuuskopiointi on opt-in, palautus vahvistettava, automaattinen tallennus pysähtyy version ristiriitaan. Uudessa laitteessa anna palvelinyhteys ja palauta uusin ennen automatiikkaa. Pilvikopio ei sisällä palveluavaimia, ilmoitustilausta eikä kuvia. Ei päästä päähän -salausta tai automaattista monen laitteen yhdistämistä. Kokoraja 1,5 MB per pyyntö. Paikallinen JSON-vienti säilyy.


## Puutarha ja parveke (1.2)

Puutarha-välilehdessä 30 alustavaa hyöty- ja koristekasviprofiilia. Valitse ulkoruukku, kasvimaa tai kasvihuone, aktivoi kasvukausi erikseen ja kirjaa kylvö, koulinta, istutus, sadonkorjuu ja talvetus. Kastelun alku pysyy viimeisessä todellisessa kastelussa; kuumuus tai ulkoruukun tuuli lyhentää kosteustarkistusväliä, mutta sade ei pidennä sitä eikä merkitse kastelua. Hallaherkille aktiivisille kasveille näytetään arvioitu hallariski. Säätaustailmoitukset ovat opt-in ja lähettävät valitun kunnan likimääräiset koordinaatit Workerille. Worker hakee Open-Meteon ennusteen muistutusajalla, ei jatkuvaa reaaliaikaista hallavalvontaa. Ilman säätä käytetään perusväliä. Sisäkasvien laskenta ennallaan. Uudet puutarhakentät sisältyvät pilvivarmuuskopioon. Lähteet: Martat (kylvä ja hoida, taimikasvatus), Open-Meteo.


## Etusivu ja käyttöliittymä (1.3)

Etusivu näyttää erääntyneet hoidot ja omien kasvien pikakortit. Navigointi: etusivu, kasvit, kalenteri, tunnistus; muut toiminnot avautuvat lisävalikosta. Kalenteri näyttää seuraavan arvioidun hoitopäivän ja kirjattuja tapahtumia, ei automaattisia toistuvia kastelukäskyjä. Kastelun etenemispalkki kuvaa kulunutta tarkistusväliä eikä mitattua kosteutta. Omat kasvikuvat pienennetään paikallisesti ja tallennetaan erilliseen IndexedDB-tietokantaan; niitä ei lähetetä verkkoon, JSON-tiedostoon tai pilvikopioon. Hoito-, ilmoitus- ja varmuuskopiointipalvelimen koodiin ei muutoksia.


## Kasvivahti 1.4
Vaalea ja tumma kasviaiheinen käyttöliittymä, valittava teema, alavalikko, tervetulonäkymä, kompakti kasvilista, kasvin oma hoitosivu ja haettava hoito-opas. Ei muutoksia Worker-palvelimeen tai tallennusavaimeen.


## Kasvivahti 1.5
Kasvin oma sivu: Hoito, Aikataulu ja Muistiinpanot. Kastelu ja mullan tarkistus näkyvät kaikissa kolmessa näkymässä; aiempi kastelu löytyy Aikataulusta. Kuusi omaperäistä tyyliteltyä SVG-kasvikuvitusta; oma kuva säilyy ensisijaisena. Ei muutoksia laskentaan, tallennukseen tai palvelimeen.


## Kasvivahti 1.6
Koko näytön tervetulonäkymä, joka näkyy kerran päivityksen jälkeen ja avautuu uudelleen ulkoasuasetuksista. Paikallinen vektorikuvitus, koristelehdet, viimeistelty vaalea ja tumma teema sekä vähennettyä liikettä kunnioittavat animaatiot. Ei muutoksia kasvitietoihin, hoitolaskentaan tai Workeriin.
