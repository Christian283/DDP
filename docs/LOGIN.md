# Login einfacher machen – Anleitung

Die App kann jetzt drei Arten von Login:

1. **Benutzername + Passwort** (Standard, ganz ohne Mail) – braucht **Teil 0** (1 Minute).
2. **Code per Mail** (für alle, die kein Passwort wollen) – braucht **Teil A** (2 Minuten).
3. **Mit Google anmelden** – braucht **Teil B** (ca. 10 Minuten), optional.

## Teil 0: Benutzername + Passwort freischalten (1 Minute, wichtig)

1. [supabase.com/dashboard](https://supabase.com/dashboard) → Projekt öffnen.
2. Links **Authentication** → **Sign In / Providers** → Abschnitt **Email**.
3. **Confirm email** ausschalten → **Save**.
   (Benutzernamen sind intern Schein-Adressen wie `anna@ddp-jade.vercel.app`. Damit Supabase dorthin
   keine Bestätigungsmail schicken will, muss das aus sein. „Allow new users to sign up“ muss an bleiben.)

### Leute hinzufügen

- **Am einfachsten:** In der App **Rudel → Jemanden einladen**, Link schicken. Die Person öffnet ihn,
  tippt **Konto anlegen**, wählt Benutzername + Passwort – fertig und gleich im Rudel.
- **Komplett manuell (du legst Benutzername + Passwort fest):** Supabase → **Authentication → Users →
  Add user → Create new user**. E-Mail: `benutzername@ddp-jade.vercel.app` (Benutzername klein, z. B.
  `oma@ddp-jade.vercel.app`), Passwort eintragen, **Auto Confirm User** anhaken. Der Person dann
  Benutzername (`oma`) + Passwort geben. Ins Rudel kommt sie danach über deinen Einladungslink.

### Du selbst (bisher mit Mail angemeldet)

Am Handy in der App: **Rudel → Einstellungen → 🔑 Passwort festlegen**. Danach meldest du dich am Desktop
mit deiner **E-Mail-Adresse + diesem Passwort** an – keine Mail nötig.

## Teil A: Code in die Login-Mail (2 Minuten, wichtig)

Die App fragt jetzt nach dem **Code aus der Mail**. Den tippst du dort ein, wo du dich anmelden willst
(Handy-App, Desktop, iPhone) – so landet der Login genau in der App und bleibt dort gespeichert.
Damit die Mail einen Code enthält:

1. [supabase.com/dashboard](https://supabase.com/dashboard) → Projekt öffnen.
2. Links **Authentication** → **Emails** (bzw. **Email Templates**).
3. Vorlage **Magic Link** öffnen und im Text z. B. diese Zeile ergänzen:
   ```html
   <p>Dein Code für DDP: <strong>{{ .Token }}</strong></p>
   ```
   **Speichern**.
4. Dasselbe in der Vorlage **Confirm signup** (die bekommen Leute, die sich zum allerersten Mal anmelden).

Optional: Betreff ändern, z. B. `Dein DDP-Code`.

## Teil B: „Mit Google anmelden“ (ca. 10 Minuten)

Ein Klick, keine Mail, kein Mail-Limit. Geht auch auf dem iPhone, wenn man ein Google-Konto hat.
Dein bisheriges Konto bleibt erhalten, wenn das Google-Konto dieselbe E-Mail-Adresse hat.

### B1. Google Cloud Console

1. [console.cloud.google.com](https://console.cloud.google.com) öffnen, mit deinem Google-Konto anmelden.
2. Oben auf die Projektauswahl → **Neues Projekt** → Name `DDP` → **Erstellen**, danach das Projekt auswählen.
3. Im Suchfeld oben **Google Auth Platform** suchen und öffnen → **Jetzt starten / Get started**.
   - App-Name: `DDP`, Support-E-Mail: deine Adresse
   - Zielgruppe (Audience): **Extern**
   - Kontakt-E-Mail: deine Adresse → zustimmen → **Erstellen**
4. Links **Zielgruppe (Audience)** → **App veröffentlichen** (Publish app) → bestätigen.
   Sonst können sich nur eingetragene Test-Nutzer anmelden. Für E-Mail und Name braucht Google keine Prüfung.
5. Links **Clients** → **Client erstellen**:
   - Anwendungstyp: **Webanwendung**, Name: `DDP Web`
   - **Autorisierte JavaScript-Quellen**: `https://ddp-jade.vercel.app`
   - **Autorisierte Weiterleitungs-URIs**: `https://maiipmglvyvizmbejxes.supabase.co/auth/v1/callback`
   - **Erstellen**
6. Es erscheinen **Client-ID** und **Clientschlüssel (Client Secret)**. Beide kopieren
   (das Secret nur in Supabase einfügen, nirgendwo sonst teilen).

### B2. Supabase

1. Supabase-Dashboard → **Authentication** → **Sign In / Providers** (bzw. **Providers**) → **Google**.
2. **Enable Sign in with Google** einschalten.
3. **Client IDs**: die Client-ID einfügen. **Client Secret**: den Clientschlüssel einfügen.
4. **Save**.
5. Kurz prüfen unter **Authentication → URL Configuration**: Site URL ist `https://ddp-jade.vercel.app`.

### B3. Button einschalten

Sag Claude Bescheid, dann wird der Button „Mit Google anmelden“ eingeschaltet
(in `src/api.ts` `GOOGLE_LOGIN_DEFAULT = true`). Alternativ in Vercel unter
**Settings → Environment Variables** `VITE_ENABLE_GOOGLE` = `true` setzen und neu deployen.

## Warum hat das Handy den Login nicht behalten?

Der Link in der Mail öffnet sich im Browser (bzw. in der Mail-App), nicht in der installierten App.
Der Login landet dann dort und die App selbst bleibt abgemeldet – auf dem iPhone sogar immer, weil
Home-Bildschirm-Apps dort einen eigenen Speicher haben. Mit Code oder Google passiert das nicht mehr.
Einmal angemeldet bleibt man angemeldet, bis man sich unter **Rudel** abmeldet.
