import { useEffect, useMemo, useState } from 'react';
import { PublicShell } from '@/components/PublicShell';
import { Button } from '@/components/ui/button';
import { Bound } from '@/components/blocks/Bound';
import { FieldErrorSummary } from '@/components/blocks/FieldErrorSummary';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { useStepForm, useJourneySubmit } from '@/lib/journey';
import { createPublicPort } from '@/lib/journey/publicPort';
import {
  loadPublicPagesConfig, prepareChallenge,
  type PublicPagesConfig, type PublicPageConfig,
} from '@/lib/publicClient';
import { tx } from '@/i18n';

const SLUG = 'mitglied-werden';

function MemberForm({ cfg, page }: { cfg: PublicPagesConfig; page: PublicPageConfig }) {
  const port = useMemo(() => createPublicPort(cfg, page), [cfg, page]);
  const f = useStepForm('mitglied_werden', {
    fields: ['vorname', 'nachname', 'email', 'sportart'],
    autoComplete: true,
  });
  const submit = useJourneySubmit(
    port,
    [{ key: 'mitglied', entity: 'mitglied_werden', form: f, primary: true }],
    { draftKey: SLUG },
  );

  const warm = () => {
    const ep = page.endpoints?.find(e => e.op === 'create');
    if (ep) prepareChallenge(cfg, page, 'POST', `/apps/${ep.app_id}/records`);
  };

  if (submit.result) {
    return (
      <SuccessStep
        result={submit.result}
        forms={[f]}
        submit={submit}
        title={tx('Danke für dein Interesse!')}
        whatHappensNext={tx('Wir melden uns bald per E-Mail bei dir.')}
        restartLabel={tx('Weitere Person eintragen')}
      />
    );
  }

  return (
    <form
      className="space-y-5"
      onFocus={warm}
      onSubmit={e => {
        e.preventDefault();
        if (f.validate()) void submit.run();
      }}
    >
      <Bound form={f} name="vorname" />
      <Bound form={f} name="nachname" />
      <Bound form={f} name="email" />
      <Bound form={f} name="sportart" />
      <FieldErrorSummary forms={[f]} />
      {submit.error && (
        <p className="text-sm text-destructive" role="alert">
          {tx('Das hat leider nicht geklappt. Bitte versuche es noch einmal.')}
        </p>
      )}
      <Button type="submit" className="w-full min-h-11" disabled={submit.submitting}>
        {tx('Absenden')}
      </Button>
    </form>
  );
}

export default function MitgliedWerden() {
  const [cfg, setCfg] = useState<PublicPagesConfig | null>(null);
  const [page, setPage] = useState<PublicPageConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPublicPagesConfig(SLUG)
      .then(c => {
        setCfg(c);
        setPage(c?.pages[SLUG] ?? null);
      })
      .catch(() => {
        setCfg(null);
        setPage(null);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !cfg || !page) {
    return <PublicShell loading={loading} unavailable={!loading} />;
  }

  return (
    <PublicShell
      title={tx('Mitglied werden')}
      description={tx('Trage dich ein und sag uns, welche Sportart dich interessiert.')}
    >
      <MemberForm cfg={cfg} page={page} />
    </PublicShell>
  );
}
