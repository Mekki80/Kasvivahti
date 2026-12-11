# Kasvivahti 0.7

Asennettava suomenkielinen PWA. Käyttää selaimen paikallista tallennustilaa. Ei palvelimelle tallennettavaa hoitohistoriaa, analytiikkaa tai tunnuksia. Vie varmuuskopio säännöllisesti. Sovellus toimii ensimmäisen verkkolatauksen jälkeen myös ilman verkkoa, mikäli selaimen välimuisti on käytettävissä.

## GitHub Pages

Lataa tämän hakemiston tiedostot repositorion juureen. Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save. Avaa Pages-asetusten näyttämä URL Androidin Chromessa ja valitse valikosta Asenna sovellus tai Lisää aloitusnäyttöön.

## Muistutukset

Kastelun arvioitu eräpäivä lasketaan viimeisimmästä todellisesta kastelupäivästä. Kalenterivienti on käytettävissä. Automaattisia push-ilmoituksia tai pilvisynkronointia ei vielä ole. Tarkista mullan kosteus ennen kastelua.


## Taustailmoitukset

Katso [ilmoituspalvelun käyttöönotto](push-server/README.md). Ominaisuus tarvitsee erikseen julkaistun Worker-palvelun.


## Muu hoito (0.7)

Hoito-välilehti: lannoitus, ruukun ja mullan tarkistus, lehtien puhdistus sekä tuholaistarkistus. Ensimmäinen kirjattu hoito käynnistää muistutuksen; väli ja käytössäolo muokattavissa. Lannoitus oletuksena maalis–syyskuu, mullan tarkistus maalis–toukokuu. Kastelun laskuri pysyy erillään. Hoitomuistutusten päivät ja välit synkronoidaan samaan ilmoituspalveluun. Cloudflare Worker on päivitettävä samaan versioon automaattisista ilmoituksista varten.
