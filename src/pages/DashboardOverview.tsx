// Analyse: Veranstaltungen sind der Hub (Anmeldungen zeigen per applookup darauf), Mitgliedsanfragen sind eine eigenständige Liste.
// Hero: kein dringendes Signal → die Veranstaltungsliste ist die Hauptfläche. Layout: variant="split", StatCardRow,
// Aside = Mitgliedsanfragen (WorkList) + QR-Karte „Mitglied werden“. Mobil: Aside vor der Liste (DashboardGrid-Reihenfolge).
// Widget-Entscheidung: CalendarWidget abgelehnt — die Zeilen brauchen je Veranstaltung Summen und einen QR-Link, das deckt kein Slot ab
// und die Zeit ist hier nur die Sortierung, keine Planungsfläche.
import { useMemo, useState } from 'react';
import { format, parseISO, startOfDay, isValid } from 'date-fns';
import { IconCalendarEvent, IconMapPin, IconQrcode, IconUsers, IconUserPlus, IconPlus, IconMail } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { StatCard, StatCardRow } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { extractRecordId } from '@/services/livingAppsService';
import { useClock, gruss, namen } from '@/lib/polish';
import { countOf, viewHref } from '@/config/plan';
import { tx, appLabel, dateFnsLocale } from '@/i18n';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { veranstaltungen, anmeldungen, mitgliedWerden } = data;
  const crud = useEntityCrud(data);
  const enrichedAnmeldungen = crud.enriched.anmeldungen;
  const clock = useClock();
  const [showPast, setShowPast] = useState(false);

  const today = startOfDay(clock);

  const rows = useMemo(() => {
    const byEvent = new Map<string, { count: number; persons: number; names: string[] }>();
    for (const a of enrichedAnmeldungen) {
      const id = extractRecordId(a.fields.veranstaltung);
      if (!id) continue;
      const e = byEvent.get(id) ?? { count: 0, persons: 0, names: [] };
      e.count += 1;
      e.persons += a.fields.anzahl_personen ?? 0;
      e.names.push([a.fields.vorname, a.fields.nachname].filter(Boolean).join(' '));
      byEvent.set(id, e);
    }
    const list = veranstaltungen.map(v => {
      const d = v.fields.datum ? parseISO(v.fields.datum) : null;
      const date = d && isValid(d) ? d : null;
      const stats = byEvent.get(v.record_id) ?? { count: 0, persons: 0, names: [] };
      return { v, date, upcoming: date ? date >= today : false, ...stats };
    });
    const upcoming = list.filter(r => r.upcoming).sort((a, b) => a.date!.getTime() - b.date!.getTime());
    const past = list.filter(r => !r.upcoming).sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
    return { upcoming, past };
  }, [veranstaltungen, enrichedAnmeldungen, today]);

  const upcomingPersons = rows.upcoming.reduce((s, r) => s + r.persons, 0);
  const upcomingRegs = rows.upcoming.reduce((s, r) => s + r.count, 0);
  const shown = showPast ? [...rows.upcoming, ...rows.past] : rows.upcoming;

  const newestMembers = useMemo(
    () => [...mitgliedWerden].sort((a, b) => (b.createdat ?? '').localeCompare(a.createdat ?? '')),
    [mitgliedWerden],
  );

  const next = rows.upcoming[0];
  const lastMember = newestMembers[0];
  const memberName = (m: typeof mitgliedWerden[number]) => [m.fields.vorname, m.fields.nachname].filter(Boolean).join(' ');

  let context: string;
  if (veranstaltungen.length === 0 && mitgliedWerden.length === 0) {
    context = tx('Lege deine erste Veranstaltung an — dann bekommt sie ihren eigenen Anmelde-QR-Code.');
  } else if (next) {
    const when = next.date ? format(next.date, 'EEEE, d. MMMM', { locale: dateFnsLocale() }) : '';
    context = lastMember
      ? tx`Als Nächstes: ${next.v.fields.titel ?? ''} (${when}) — zuletzt wollte ${memberName(lastMember)} Mitglied werden.`
      : tx`Als Nächstes: ${next.v.fields.titel ?? ''} (${when}) mit ${countOf('anmeldungen', next.count, appLabel('anmeldungen'))}.`;
  } else if (lastMember) {
    context = tx`Keine kommende Veranstaltung — zuletzt wollte ${namen([memberName(lastMember)])} Mitglied werden.`;
  } else {
    context = tx('Keine kommende Veranstaltung geplant.');
  }

  const kpis = (
    <StatCardRow>
      <StatCard
        title={tx('Kommende Veranstaltungen')}
        value={rows.upcoming.length}
        description={showPast ? tx('Vergangene werden mitgezeigt') : tx('Tippen, um auch vergangene zu zeigen')}
        icon={<IconCalendarEvent size={18} className="text-muted-foreground" />}
        onClick={() => setShowPast(p => !p)}
        active={showPast}
      />
      <StatCard
        title={tx('Angemeldete Personen')}
        value={upcomingPersons}
        description={tx`in ${countOf('anmeldungen', upcomingRegs, appLabel('anmeldungen'))} für kommende Termine`}
        icon={<IconUsers size={18} className="text-muted-foreground" />}
        tone={upcomingPersons > 0 ? 'primary' : 'default'}
      />
      <StatCard
        title={tx('Mitgliedsanfragen')}
        value={mitgliedWerden.length}
        description={mitgliedWerden.length > 0 ? tx('Interessierte warten auf dich') : tx('Noch keine Anfrage')}
        icon={<IconUserPlus size={18} className="text-muted-foreground" />}
        tone={mitgliedWerden.length > 0 ? 'success' : 'default'}
      />
    </StatCardRow>
  );

  const eventList = (
    <section className="overflow-hidden rounded-[27px] bg-card p-5 shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {showPast ? tx('Alle Veranstaltungen') : tx('Kommende Veranstaltungen')}
        </h2>
        {crud.veranstaltungen.canWrite && (
          <Button size="sm" onClick={() => crud.veranstaltungen.openCreate({})}>
            <IconPlus size={16} className="shrink-0" />
            <span>{tx('Neue Veranstaltung')}</span>
          </Button>
        )}
      </div>
      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <IconCalendarEvent size={48} className="text-muted-foreground" stroke={1.5} />
          <p className="text-sm text-muted-foreground">{tx('Keine kommende Veranstaltung. Lege eine an, um Anmeldungen zu sammeln.')}</p>
          {crud.veranstaltungen.canWrite && (
            <Button onClick={() => crud.veranstaltungen.openCreate({})}>{tx('Erste Veranstaltung anlegen')}</Button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map(r => (
            <li
              key={r.v.record_id}
              role="button"
              tabIndex={0}
              onClick={() => crud.veranstaltungen.openDetail(r.v)}
              onKeyDown={e => { if (e.key === 'Enter') crud.veranstaltungen.openDetail(r.v); }}
              className={`cursor-pointer overflow-hidden rounded-2xl border p-4 transition-colors hover:bg-muted/50 ${r.upcoming ? '' : 'opacity-70'}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">{r.v.fields.titel}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span>{r.date ? format(r.date, 'EEE, d. MMM yyyy · HH:mm', { locale: dateFnsLocale() }) : '—'}</span>
                    {r.v.fields.ort && (
                      <span className="flex min-w-0 items-center gap-1">
                        <IconMapPin size={14} className="shrink-0" />
                        <span className="truncate">{r.v.fields.ort}</span>
                      </span>
                    )}
                  </p>
                </div>
                <a
                  href={viewHref('qr-veranstaltung', r.v.record_id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={e => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                >
                  <IconQrcode size={16} className="shrink-0" />
                  <span>{tx('QR-Code zeigen')}</span>
                </a>
              </div>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="text-2xl font-bold tabular-nums">{r.persons}</span>
                <span className="text-sm text-muted-foreground">
                  {tx('Personen')} · {countOf('anmeldungen', r.count, appLabel('anmeldungen'))}
                </span>
              </div>
              {r.names.length > 0 ? (
                <p className="mt-1 truncate text-sm text-muted-foreground">{namen(r.names, 4)}</p>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">{tx('Noch keine Anmeldung — zeig den QR-Code.')}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const aside = (
    <>
      <WorkList
        title={tx('Neue Mitgliedsanfragen')}
        icon={<IconUserPlus size={14} />}
        items={newestMembers.map(m => ({
          id: m.record_id,
          title: memberName(m),
          secondLine: (
            <>
              <span className="font-medium text-emerald-600">{m.fields.sportart}</span>
              <span className="text-muted-foreground"> · </span>
              <IconMail size={12} className="mr-0.5 inline text-muted-foreground" />
              <span className="text-muted-foreground">{m.fields.email}</span>
            </>
          ),
        }))}
        onItemClick={id => {
          const m = mitgliedWerden.find(x => x.record_id === id);
          if (m) crud.mitgliedWerden.openDetail(m);
        }}
        empty={{ text: tx('Noch keine Anfrage — zeig den QR-Code am Empfang.') }}
      />
      <section className="overflow-hidden rounded-[27px] bg-card p-5 shadow-lg">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <IconQrcode size={14} />
          {tx('Seite „Mitglied werden“')}
        </h2>
        <p className="mt-3 text-sm text-muted-foreground">{tx('Ein QR-Code für alle — bildschirmfüllend zum Beispiel am Empfang.')}</p>
        <Button asChild className="mt-4 w-full">
          <a href={viewHref('qr-mitglied-werden')} target="_blank" rel="noopener noreferrer">
            <IconQrcode size={16} className="shrink-0" />
            <span>{tx('QR-Code zeigen')}</span>
          </a>
        </Button>
      </section>
    </>
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{gruss(clock)}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{context}</p>
      </header>
      <DashboardGrid variant="split" kpis={kpis} aside={aside} primary={eventList} />
      {crud.surfaces}
    </div>
  );
}
