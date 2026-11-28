# DDP: Push-Benachrichtigungen einrichten (einmalig, ca. 10 Minuten)

Alles passiert im Supabase-Dashboard deines Projekts. Du brauchst kein Terminal.

## Schritt 1: SQL ausführen

1. Links **SQL Editor** öffnen und auf **New query** klicken.
2. Den kompletten Inhalt von [`supabase/migrations/003_push.sql`](../supabase/migrations/003_push.sql) und danach [`004_push_fix.sql`](../supabase/migrations/004_push_fix.sql) einfügen und **Run** drücken.
3. Hast du **update-2.sql** (Standort und Geist) noch nicht ausgeführt? Dann mach das gleich mit.

## Schritt 2: Schlüssel als Secrets eintragen

1. Links **Edge Functions** öffnen, dann **Secrets** (manchmal unter „Manage secrets“).
2. Zwei Secrets anlegen:

| Name | Wert |
|---|---|
| `VAPID_PUBLIC_KEY` | `BC8vNmbQRE7B61vhDFCuNkLwQcHaIqL1quJUkaWCdtMDxU-kc6ZHgfinIgl6Ql8gci8r1ju_j9vmBYfhSg8YBPE` |
| `VAPID_PRIVATE_KEY` | (steht in der privaten Anleitung im Projektordner, nicht im Repo) |

3. Speichern.

> Der private Schlüssel ist geheim. Er gehört nur hierher und nicht ins GitHub-Repo.

## Schritt 3: Funktion „notify“ anlegen

1. **Edge Functions**, dann **Deploy a new function** und **Via Editor** wählen.
2. Als Name genau **notify** eintragen.
3. Den Beispielcode komplett löschen und den Inhalt von [`supabase/functions/notify/index.ts`](../supabase/functions/notify/index.ts) einfügen.
4. **Deploy** klicken.
5. Danach in den Einstellungen der Funktion **„Verify JWT“ / „Enforce JWT verification“ ausschalten** und speichern. Die Funktion prüft den Login selbst, so gibt es keine Probleme mit den neuen Supabase-Schlüsseln.

## Schritt 4: In der App einschalten (jeder auf seinem Handy)

- **Android (Pixel):** App öffnen, **Rudel → Einstellungen → 🔔 Benachrichtigen, wenn andere eintragen** einschalten und **Erlauben** tippen.
- **iPhone (ab iOS 16.4):** Die App muss vom Home-Bildschirm aus geöffnet werden. Also in Safari auf Teilen tippen, dann **„Zum Home-Bildschirm“**, die App von dort öffnen und dann den Schalter wie oben einschalten.

## Testen

Deine Frau schaltet die Benachrichtigungen ein, du trägst etwas ein. Bei ihr erscheint dann „💩 Ivy hat gerade geliefert! · eingetragen von Christian“. Du selbst bekommst keine Benachrichtigung für deine eigenen Einträge, und nachgetragene Häufchen lösen auch keine aus.

**Klappt's nicht?** In Supabase unter **Edge Functions → notify → Logs** nachsehen und mir die Fehlermeldung schicken.
