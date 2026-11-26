import { useEffect, useMemo, useState } from 'react';
import { PublicShell } from '@/components/PublicShell';
import { Button } from '@/components/ui/button';
import { Bound } from '@/components/blocks/Bound';
import { FieldErrorSummary } from '@/components/blocks/FieldErrorSummary';
import { LoadProblem } from '@/components/blocks/LoadProblem';
import {
  loadPublicPagesConfig, prepareChallenge, PageUnavailableError,
  type PublicPagesConfig, type PublicPageConfig,
} from '@/lib/publicClient';
import { createPublicPort } from '@/lib/journey/publicPort';
import {
  useStepForm, useJourneySubmit, fieldText,
  type JourneyRecord,
} from '@/lib/journey';
import { tx } from '@/i18n';

const SLUG = 'veranstaltung-anmelden';

function readParam(): string | null {
  const q = window.location.hash.split('?')[1] ?? '';
  return new URLSearchParams(q).get('veranstaltung');
}

export default function VeranstaltungAnmelden() {
  const [cfg, setCfg] = useState<PublicPagesConfig | null>(null);
  const [page, setPage] = useState<PublicPageConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState<JourneyRecord | null>(null);
  const [eventState, setEventState] = useState<'loading' | 'ok' | 'dead' | 'problem'>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const eventId = readParam();

  useEffect(() => {
    loadPublicPagesConfig(SLUG).then(c => {
      setCfg(c);
      setPage(c?.pages[SLUG] ?? null);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const port = useMemo(() => (cfg && page ? createPublicPort(cfg, page) : null), [cfg, page]);

  useEffect(() => {
    if (!port || !eventId) return;
    let alive = true;
    setEventState('loading');
    port.get('veranstaltungen', eventId).then(r => {
      if (!alive) return;
      if (r) { setEvent(r); setEventState('ok'); } else setEventState('dead');
    }).catch(e => {
      if (!alive) return;
      setEventState(e instanceof PageUnavailableError ? 'dead' : 'problem');
    });
    return () => { alive = false; };
  }, [port, eventId, reloadKey]);

  const f = useStepForm('anmeldungen', {
    fields: ['vorname', 'nachname', 'anzahl_personen'],
    autoComplete: true,
  });
  const submit = useJourneySubmit(
    // the port is only used once the page is loaded; a placeholder never runs
    port as NonNullable<typeof port>,
    [{ key: 'anmeldung', entity: 'anmeldungen', form: f, primary: true }],
    { draftKey: `anmeldung-${eventId ?? 'none'}` },
  );

  if (loading || !cfg || !page) {
    return <PublicShell loading={loading} unavailable={!loading} />;
  }

  const dead = (
    <PublicShell title={tx('Zur Veranstaltung anmelden')}>
      <p className="text-center text-muted-foreground" data-public-dead="">
        {tx('Dieser Link ist nicht mehr gültig. Bitte den aktuellen Link oder QR-Code verwenden.')}
      </p>
    </PublicShell>
  );

  if (!eventId) {
    return (
      <PublicShell title={tx('Zur Veranstaltung anmelden')}>
        <p className="text-center text-muted-foreground">
          {tx('Bitte öffne den Link oder scanne den QR-Code deiner Veranstaltung, um dich anzumelden.')}
        </p>
      </PublicShell>
    );
  }
  if (eventState === 'dead') return dead;
  if (eventState === 'problem') {
    return (
      <PublicShell title={tx('Zur Veranstaltung anmelden')}>
        <LoadProblem onRetry={() => setReloadKey(k => k + 1)} />
      </PublicShell>
    );
  }
  if (eventState === 'loading' || !event) return <PublicShell loading />;

  const titel = fieldText(event, 'titel');
  const closed = submit.error instanceof PageUnavailableError || submit.error?.name === 'PageUnavailableError';

  const head = (
    <div className="mb-5 rounded-xl border bg-muted/40 p-4 space-y-1" data-event-head="">
      <p className="text-lg font-semibold break-words">{titel}</p>
      <p className="text-sm text-muted-foreground">{fieldText(event, 'datum')}</p>
      <p className="text-sm text-muted-foreground break-words">{fieldText(event, 'ort')}</p>
    </div>
  );

  if (submit.result) {
    const name = `${String(f.get('vorname') ?? '')} ${String(f.get('nachname') ?? '')}`.trim();
    return (
      <PublicShell title={tx('Zur Veranstaltung anmelden')}>
        {head}
        <div className="space-y-4 text-center" data-journey-success="">
          <p className="text-lg font-semibold">{tx('Danke, du bist angemeldet!')}</p>
          <p className="text-muted-foreground">
            {tx`${name} — ${String(f.get('anzahl_personen') ?? '')} Person(en) für ${titel}`}
          </p>
          <Button
            variant="outline"
            className="min-h-11"
            data-journey-again=""
            onClick={() => { submit.reset(); f.reset(); }}
          >
            {tx('Weitere Person anmelden')}
          </Button>
        </div>
      </PublicShell>
    );
  }

  if (closed) {
    return (
      <PublicShell title={tx('Zur Veranstaltung anmelden')}>
        {head}
        <p className="text-center text-muted-foreground">{tx('Die Anmeldung für diese Veranstaltung ist geschlossen.')}</p>
      </PublicShell>
    );
  }

  const onSend = async () => {
    if (!f.validate()) return;
    await submit.run();
  };

  return (
    <PublicShell title={tx('Zur Veranstaltung anmelden')} description={tx('Melde dich mit deinem Namen und der Anzahl der Personen an.')}>
      {head}
      <form
        className="space-y-5"
        onSubmit={e => { e.preventDefault(); void onSend(); }}
        onFocus={() => prepareChallenge(cfg, page, 'POST', `/apps/${page.endpoints?.find(ep => ep.op === 'create')?.app_id ?? ''}/records`)}
      >
        <Bound form={f} name="vorname" />
        <Bound form={f} name="nachname" />
        <Bound form={f} name="anzahl_personen" />
        <FieldErrorSummary forms={[f]} />
        {submit.offline && (
          <p className="text-sm text-muted-foreground">{tx('Keine Verbindung — deine Eingaben sind gesichert.')}</p>
        )}
        {submit.error && !submit.offline && (
          <p className="text-sm text-destructive" role="alert">{tx('Das hat nicht geklappt. Bitte versuche es noch einmal.')}</p>
        )}
        <Button type="submit" className="w-full min-h-11" disabled={submit.submitting}>
          {tx('Anmelden')}
        </Button>
      </form>
    </PublicShell>
  );
}
