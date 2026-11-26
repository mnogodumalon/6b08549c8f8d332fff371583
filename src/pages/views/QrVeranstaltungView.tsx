/**
 * src/pages/views/QrVeranstaltungView.tsx — the view „QR-Code Veranstaltung“ the plan orders (dashboard.views).
 *
 * ROUTE   #/ansicht/qr-veranstaltung — generated in App.tsx, OUTSIDE the dashboard chrome
 *         (no header, drawer or assistant: a beamer / kiosk / print surface). Never wire a route for it yourself.
 * LIVE    static — loads once.
 * READS   veranstaltungen (titel, datum, ort) * RECORD  this view shows ONE record: it is opened as `#/ansicht/qr-veranstaltung?record=<id>` (links: `viewHref('qr-veranstaltung', id)` from
 *         '@/config/plan') and reads that id. Without `?record=` it says so („Bitte über die Übersicht öffnen“) —
 *         never `records[0]` of a list, never the first active one app-wide (EF-30: another event's QR).
 * ERRORS  a read that fails sets `error` (`unauthorized` when nobody is signed in: ask to sign in, never „connection lost“);
 *         a write the view makes by itself (autosave) shows „Nicht gespeichert — erneut versuchen“ on an error, never „Speichert …“ for good (the rows stay the last good state). With no rows AND an
 *         error the view says so on screen (keep the `data-live-error` block) — never the empty state.
 * JOIN    a QR or link to a public page is a BOUND component from '@/components/widgets/JoinQr' — pick the page, pass nothing else:
 *           <VeranstaltungAnmeldenQr recordId={<id of the veranstaltungen record>} />   → „veranstaltung-anmelden“ (Gäste öffnen den Link oder QR-Code einer Veranstaltung, sehen Titel, Datum und Ort dieser einen Veranstaltung und melden sich ohne Anmeldung mit Vorname, Nachna)
 *           <MitgliedWerdenQr />   → „mitglied-werden“ (Eine allgemeine Seite für alle: Interessierte tragen ohne Anmeldung Vorname, Nachname, E-Mail-Adresse und gewünschte Sportart ein.)
 *         Never PublicPageQr / usePublicPageLink by hand for these pages, never a record's link field, and
 *         never shown only when such a field is filled: the record existing is enough (EF-15).
 * PURPOSE Den QR-Code der Anmeldeseite einer Veranstaltung bildschirmfüllend zeigen, damit Gäste ihn scannen
 *
 * CONTRACT — what the overview (or a flow) and this view agree on. The overview
 * agent reads the same sentences; build EXACTLY this, never negotiate:
 *   - Zeigt genau die Veranstaltung, deren QR-Code die Übersicht per Klick in einem eigenen Tab geöffnet hat, und nur deren QR-Code.
 *   - Der QR-Code füllt den Bildschirm, darüber stehen Titel, Datum und Ort der Veranstaltung.
 *   - Ist keine Veranstaltung gewählt oder gefunden, steht der Hinweis „Veranstaltung wählen“.
 *
 * This file is a PLACEHOLDER (KLAR_VIEW_PLACEHOLDER): replace its body with the real
 * view and drop that token. Rules: reads through useLiveRecords / useLiveRecord
 * (silent, stale on error, pauses hidden) — no own setInterval; `tx()` for every
 * visible string; big type, high contrast — this is read from across a room.
 */
import { format, parseISO, isValid } from 'date-fns';
import { useLiveRecords } from '@/hooks/useLiveRecords';
import { tx, dateFnsLocale } from '@/i18n';
import { PublicPageQr } from '@/components/widgets/PublicPageQr';

export default function QrVeranstaltungView() {
  const pinned = (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record') ?? '').replace(/["\\]/g, '');
  const veranstaltungen = useLiveRecords('veranstaltungen', { intervalMs: 0 });
  const rec = pinned ? veranstaltungen.records.find(r => r.record_id === pinned) : undefined;
  const d = rec?.fields.datum ? parseISO(rec.fields.datum) : null;
  const big = { fontSize: 'clamp(1.5rem, 2.8vh, 3rem)' };
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background p-10 text-center text-foreground">
      {rec ? (
        <>
          <h1 className="font-semibold" style={{ fontSize: 'clamp(2rem, 5vh, 5rem)' }}>{rec.fields.titel}</h1>
          <p className="text-muted-foreground" style={big}>
            {d && isValid(d) ? format(d, 'EEEE, d. MMMM yyyy · HH:mm', { locale: dateFnsLocale() }) : ''}
            {rec.fields.ort ? ` · ${rec.fields.ort}` : ''}
          </p>
          <PublicPageQr entity="veranstaltungen" recordId={rec.record_id} page="veranstaltung-anmelden" size="60vh" linkClassName="text-muted-foreground" />
        </>
      ) : (
        <p data-view-no-record style={big}>{tx('Veranstaltung wählen')}</p>
      )}
      {veranstaltungen.error && veranstaltungen.records.length === 0 && (
        <p role="alert" data-live-error className="text-destructive" style={big}>
          {veranstaltungen.unauthorized ? tx('Bitte melde dich an, um diese Ansicht zu sehen.') : tx('Die Daten konnten nicht geladen werden.')}
        </p>
      )}
    </main>
  );
}
