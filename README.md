# 💩 DDP – Daily Dog Poop

Kleine, verspielte Web-App (PWA): Hat der Hund heute schon? Ein großer Häufchen-Button,
optional die Konsistenz auf einer sehr wissenschaftlichen Skala (🧱 Ziegelstein bis 🌊 Schokobrunnen),
wer wann eingetragen hat, Streak und Verlauf. Mehrere Leute pro Haushalt („Rudel“), mehrere Hunde,
Einladung per Link. Jedes Rudel sieht nur seine eigenen Daten.

**Technik:** Vite + React + TypeScript, Supabase (Login per Magic Link, Postgres mit Row Level Security, Realtime).

## Ausprobieren ohne Setup (Demo-Modus)

Ohne Supabase-Zugangsdaten läuft die App im Demo-Modus: alles wird nur im Browser gespeichert.

```bash
npm install
npm run dev
```

Dann http://localhost:5173 öffnen.

## Einrichten (ca. 15 Minuten)

### 1. Supabase (Datenbank + Login, kostenlos)

1. Auf [supabase.com](https://supabase.com) anmelden → **New project** (Region z. B. Frankfurt, Passwort egal, wird nicht gebraucht).
2. Links **SQL Editor** → **New query** → den kompletten Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen → **Run**.
3. **Project Settings → API**: die **Project URL** und den **anon / publishable key** kopieren.

### 2. Hosting auf Vercel (kostenlos)

1. Auf [vercel.com](https://vercel.com) mit GitHub anmelden → **Add New → Project** → dieses Repo importieren.
2. Unter **Environment Variables** eintragen:
   - `VITE_SUPABASE_URL` = Project URL aus Schritt 1.3
   - `VITE_SUPABASE_ANON_KEY` = anon key aus Schritt 1.3
3. **Deploy**. Du bekommst eine Adresse wie `https://ddp-xyz.vercel.app`.

### 3. Login-Links auf deine Adresse zeigen lassen

In Supabase: **Authentication → URL Configuration**
- **Site URL**: deine Vercel-Adresse, z. B. `https://ddp-xyz.vercel.app`
- **Redirect URLs**: dieselbe Adresse plus `http://localhost:5173` (für lokale Entwicklung)

Fertig. Öffnen, E-Mail eingeben, Link in der Mail antippen, Rudel + Hund anlegen.

### 4. Aufs Handy holen

- **Android (Pixel):** Seite in Chrome öffnen → Menü ⋮ → **App installieren**.
- **iPhone:** Seite in **Safari** öffnen → Teilen-Symbol → **Zum Home-Bildschirm**.

> Tipp iPhone: Am besten erst im Safari anmelden und dann zum Home-Bildschirm hinzufügen. Falls die
> installierte App wieder nach Login fragt, einfach dort nochmal den Link anfordern.

### 5. Leute einladen

Tab **Rudel → Jemanden einladen**. Der Link ist 14 Tage gültig. Wer ihn öffnet und sich anmeldet,
ist im Rudel. Freunde mit eigenem Hund legen einfach ihr eigenes Rudel an.

## Bedienung

- **Antippen** des großen Häufchens: Eintrag. Danach Konsistenz wählen, überspringen oder „Ups, aus Versehen“ (macht es rückgängig).
- **Gedrückt halten**: letzten Eintrag von heute bearbeiten.
- **Eintrag antippen** (Heute oder Verlauf): Konsistenz, Uhrzeit, Notiz ändern oder löschen (mit „Wiederherstellen“).
- **Verlauf → Nachtragen**: vergessene Häufchen mit Uhrzeit nachtragen.

## Turm

Alle Häufchen eines Hundes übereinander, 5 cm pro Eintrag (`CM_PER_POOP` in `src/tower.ts`). Die Karte auf „Heute“ öffnet
den Größenvergleich vom Gartenzwerg bis zum Eiffelturm. Jede Höhe ist auch ein Erfolg (`turm-…`). Kein Datenbank-Update nötig.

## Standort (optional)

Unter **Rudel → Einstellungen** kann jede Person für ihr Gerät „📍 Standort beim Eintragen speichern“ einschalten
(der Browser fragt einmal um Erlaubnis). Der Eintrag zeigt dann eine kleine Karte. Dafür einmalig
[`supabase/migrations/002_standort_unbekannt.sql`](supabase/migrations/002_standort_unbekannt.sql) im Supabase SQL Editor ausführen.

## Push-Benachrichtigungen (optional)

Wenn jemand einträgt, bekommen die anderen im Rudel „💩 Ivy hat gerade geliefert!“. Einmalige Einrichtung in Supabase:
siehe [docs/PUSH.md](docs/PUSH.md). Danach schaltet jede Person sie unter **Rudel → Einstellungen** ein
(iPhone: nur in der zum Home-Bildschirm hinzugefügten App, ab iOS 16.4).

## Login per Code (empfohlen fürs iPhone)

Installierte Web-Apps auf dem iPhone öffnen den Mail-Link oft im Safari statt in der App. Deshalb kann man
auch den Code aus der Mail eingeben. Dafür in Supabase unter **Authentication → Emails → Magic Link** im
Text der Mail zusätzlich `{{ .Token }}` einfügen, z. B. `Oder gib diesen Code in der App ein: {{ .Token }}`.

## Login mit E-Mail + Zugangscode

Standard-Login ohne Mail: Unter **Rudel → Zugangscode für Freunde** einen Code erzeugen und weitergeben. Wer ihn mit
seiner E-Mail eingibt, bekommt ein Konto und legt sein eigenes Rudel an. Dafür einmalig
[`supabase/migrations/006_zugangscodes.sql`](supabase/migrations/006_zugangscodes.sql) ausführen und in Supabase
**Authentication → Sign In / Providers → Email → Confirm email** ausschalten. Details: [docs/LOGIN.md](docs/LOGIN.md).

## Sicherheit

[`supabase/migrations/009_sicherheit.sql`](supabase/migrations/009_sicherheit.sql) einmalig ausführen: benutzte Zugangscodes
werden unkenntlich, Einladungslinks lassen sich zurückziehen, der Chef kann Mitglieder entfernen, und über die API sind nur
noch die Felder änderbar, die die App braucht. Neue Spalten brauchen deshalb ein eigenes `grant update (spalte)`.
Die Schutzregeln für den Browser (CSP usw.) stehen in `vercel.json`. Neue externe Dienste dort eintragen.

## Optional

- **Google-Login:** Schritt für Schritt in [docs/LOGIN.md](docs/LOGIN.md). Danach in `src/api.ts`
  `GOOGLE_LOGIN_DEFAULT = true` setzen (oder in Vercel `VITE_ENABLE_GOOGLE=true`) und neu deployen.
- **Mehr Login-Mails:** Supabase verschickt mit dem eingebauten Mailer nur wenige Mails pro Stunde. Für Familie
  und Freunde reicht das; sonst unter Authentication → Emails → SMTP einen eigenen Mailversand eintragen.

## XP, Goldköttel und Skins

Jeder Haufen bringt XP (fürs Level) und genauso viele Goldköttel (für Skins am Kiosk). Beides gehört dem Rudel und wird in
`src/xp.ts` aus den Einträgen und Erfolgen berechnet. Gespeichert werden nur die Käufe und der getragene Skin, dafür einmalig
[`supabase/migrations/010_skins.sql`](supabase/migrations/010_skins.sql) ausführen. Preise stehen dort und in `src/xp.ts`.

## Später geplant

- Android-Homescreen-Widget mit denselben Daten

## Struktur

```
supabase/schema.sql   Tabellen, Rechte (RLS), Funktionen für Rudel anlegen / Einladung annehmen
src/api.ts            Datenzugriff (Supabase oder Demo-Modus)
src/App.tsx           Alle Screens: Login, Einladung, Onboarding, Heute, Verlauf, Rudel
src/Poop.tsx          Das Häufchen als SVG
src/Skin.tsx          Die Skins fürs Häufchen
public/               Manifest, Icons, Service Worker
```
