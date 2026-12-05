# ✈️ Fernweh – Familien-Reiseplaner

Reisen pro Jahr planen, Angebote vergleichen, kalkulieren (Erwachsene/Kinder, pro Nacht/Tag) und dem Jahresbudget gegenüberstellen.
Läuft als installierbare Web-App (PWA) auf iPhone, iPad und Computer – gehostet über **GitHub Pages**,
synchronisiert über ein **privates GitHub-Gist**. Kein Netlify, Vercel oder anderer Dienst.

## Veröffentlichen (einmalig)
1. Repository auf GitHub anlegen (z. B. `fernweh`) und diesen Ordner pushen.
2. Repo → **Settings → Pages** → Source: *Deploy from a branch*, Branch `main`, Ordner `/ (root)` → Save.
3. Nach ~1 Minute ist die App unter `https://<benutzername>.github.io/fernweh/` erreichbar.

## Sync zwischen Geräten
1. https://github.com/settings/tokens/new?scopes=gist → Token (classic) nur mit Recht **gist** erstellen.
2. In der App: *Familie & Sync* → Token einfügen → *Verbinden*. Die App legt ein privates Gist an.
3. Andere Geräte: QR-Code scannen oder Verbindungs-Link öffnen (enthält den Token – nur an eigene Geräte geben).

## Auf den Homescreen
- **iPhone/iPad (Safari):** Teilen-Symbol → „Zum Home-Bildschirm“.
- **Android (Chrome):** Menü → „App installieren“.

Die Reisedaten liegen **nicht** im (öffentlichen) Repository, sondern nur im privaten Gist und lokal auf den Geräten.
