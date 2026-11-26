/**
 * src/pages/views/QrMitgliedWerdenView.tsx — the view „QR-Code Mitglied werden“ the plan orders (dashboard.views).
 *
 * ROUTE   #/ansicht/qr-mitglied-werden — generated in App.tsx, OUTSIDE the dashboard chrome
 *         (no header, drawer or assistant: a beamer / kiosk / print surface). Never wire a route for it yourself.
 * LIVE    static — loads once.
 * READS    * ERRORS  a read that fails sets `error` (`unauthorized` when nobody is signed in: ask to sign in, never „connection lost“);
 *         a write the view makes by itself (autosave) shows „Nicht gespeichert — erneut versuchen“ on an error, never „Speichert …“ for good (the rows stay the last good state). With no rows AND an
 *         error the view says so on screen (keep the `data-live-error` block) — never the empty state.
 * JOIN    this view's QR / link is BOUND to the public page „mitglied-werden“ by the plan:
 *         <PublicPageQr entity="" recordId={null} page="mitglied-werden" size="34vh" /> (or useMitgliedWerdenLink()) from
 *         '@/components/widgets/JoinQr' — place it, it takes no record. Never PublicPageQr / usePublicPageLink /
 *         <QrCode value=…> by hand here, never a record's link field, and
 *         never shown only when such a field is filled (EF-15); the page is one link for everybody — no entity, no record id.
 * PURPOSE Den QR-Code der allgemeinen Seite „Mitglied werden“ bildschirmfüllend zeigen, zum Beispiel am Empfang
 *
 * CONTRACT — what the overview (or a flow) and this view agree on. The overview
 * agent reads the same sentences; build EXACTLY this, never negotiate:
 *   - Zeigt den QR-Code der öffentlichen Seite „Mitglied werden“, den die Übersicht per Klick in einem eigenen Tab öffnet.
 *   - Der QR-Code füllt den Bildschirm, darüber steht die Überschrift „Mitglied werden“.
 *
 * This file is a PLACEHOLDER (KLAR_VIEW_PLACEHOLDER): replace its body with the real
 * view and drop that token. Rules: reads through useLiveRecords / useLiveRecord
 * (silent, stale on error, pauses hidden) — no own setInterval; `tx()` for every
 * visible string; big type, high contrast — this is read from across a room.
 */
import { tx } from '@/i18n';
import { PublicPageQr } from '@/components/widgets/PublicPageQr';

export default function QrMitgliedWerdenView() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background p-10 text-center text-foreground">
      <h1 className="font-semibold" style={{ fontSize: 'clamp(2rem, 5vh, 5rem)' }}>{tx('Mitglied werden')}</h1>
      <PublicPageQr entity="" recordId={null} page="mitglied-werden" size="60vh" linkClassName="text-muted-foreground" />
    </main>
  );
}
