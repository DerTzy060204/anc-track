import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Pencil, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '../../components/ui/card';
import {
  BIRTH_ATTENDANT_OPTIONS,
  DELIVERY_TYPE_OPTIONS,
  PAP_SMEAR_METHOD_OPTIONS,
} from '../../constants';
import { formatShortDate, getFullName } from '../../lib/utils';
import { patientService } from '../../services/api';
import type {
  ContraceptiveMethods,
  OBGyneHistory,
  ObstetricHistoryEntry,
} from '../../types';

const SEXUAL_RISK_BEHAVIORS = [
  { key: 'noCondom', label: 'Sex without condom' },
  { key: 'analSex', label: 'Anal sex' },
  { key: 'multiplePartners', label: 'Multiple sexual partners' },
  { key: 'highRiskPartner', label: 'High-risk sexual partner' },
  {
    key: 'partnerInjectsDrugs',
    label: 'Sex with partner who injects or has injected drugs',
  },
  { key: 'earlyCoitarche', label: 'Early coitarche (before 18 years old)' },
  { key: 'none', label: 'None of the above' },
] as const;

const CONTRACEPTIVE_METHOD_LABELS = [
  { key: 'pills', label: 'Pills' },
  { key: 'implants', label: 'Implants' },
  { key: 'condoms', label: 'Condoms' },
  { key: 'injectables', label: 'Injectables' },
  { key: 'iud', label: 'Intrauterine device / IUD' },
  { key: 'tubalLigation', label: 'Tubal ligation' },
  { key: 'vasectomy', label: 'Vasectomy' },
  { key: 'others', label: 'Others' },
] as const;

function valueOrBlank(value: string | number | undefined | null) {
  return value === undefined || value === null || value === ''
    ? '—'
    : String(value);
}

function dateOrBlank(value: string | undefined) {
  return value ? formatShortDate(value) : '—';
}

function cycleLabel(value: 'lt_21' | '21_35' | 'gt_35') {
  return { lt_21: '<21 days', '21_35': '21–35 days', gt_35: '>35 days' }[value];
}

function mark(value: boolean) {
  return value ? '[x]' : '[ ]';
}

function optionLabel<T extends string>(
  options: ReadonlyArray<{ value: T; label: string }>,
  value: string | undefined,
) {
  return (
    options.find((option) => option.value === value)?.label ||
    valueOrBlank(value)
  );
}

function renderObstetricEntry(entry: ObstetricHistoryEntry, index: number) {
  return (
    <tr key={entry.id}>
      <td>{index + 1}</td>
      <td>{entry.year}</td>
      <td>{entry.placeOfDelivery}</td>
      <td>
        {optionLabel(DELIVERY_TYPE_OPTIONS, entry.typeOfDelivery)}
        {entry.typeOfDeliveryOther ? `: ${entry.typeOfDeliveryOther}` : ''}
      </td>
      <td>
        {optionLabel(BIRTH_ATTENDANT_OPTIONS, entry.birthAttendant)}
        {entry.birthAttendantOther ? `: ${entry.birthAttendantOther}` : ''}
      </td>
      <td>
        {entry.birthWeight !== undefined
          ? `${(entry.birthWeight / 1000).toFixed(2)} kg`
          : '—'}
      </td>
      <td>{valueOrBlank(entry.complicationsDetails)}</td>
    </tr>
  );
}

function contraceptiveMethods(methods: ContraceptiveMethods | undefined) {
  return CONTRACEPTIVE_METHOD_LABELS.map((method) => {
    const selected = methods?.[method.key] ?? false;
    const details =
      method.key === 'others' && selected ? methods?.othersDetails : '';
    return `${mark(selected)} ${method.label}${details ? `: ${details}` : ''}`;
  }).join('\n');
}

export function PatientSectionAPrintPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const patientQuery = useQuery({
    queryKey: ['patient', 'detail', patientId],
    queryFn: async () => {
      if (!patientId) throw new Error('Patient ID is missing.');
      const response = await patientService.getById(patientId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Patient not found.');
      }
      return response.data;
    },
    enabled: !!patientId,
  });

  if (patientQuery.isLoading) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Loading saved Section A history...
      </div>
    );
  }
  if (patientQuery.isError || !patientQuery.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unable to load Section A</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-destructive">
            {patientQuery.error instanceof Error
              ? patientQuery.error.message
              : 'Patient information is unavailable.'}
          </p>
          <Button variant="outline" onClick={() => navigate(-1)}>
            Back
          </Button>
        </CardContent>
      </Card>
    );
  }

  const patient = patientQuery.data;
  const history: OBGyneHistory | undefined = patient.obGyneHistory;
  const preferredMethods =
    history?.contraceptive.noContraceptiveUse &&
    history.contraceptive.wantsToStartAfterBirth
      ? history.contraceptive.preferredMethods
      : undefined;
  const currentMethods = history?.contraceptive.withContraceptiveUse
    ? history.contraceptive.methods
    : undefined;
  const printHeader = (
    <header className="section-a-print-header">
      <div>
        <p>ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
        <h1>SECTION A.</h1>
        <p>To be filled in by any Healthcare Worker on Duty</p>
      </div>
      <p className="section-a-patient-name">
        Patient&apos;s Last, First, Middle Name: {getFullName(patient.info)}
      </p>
    </header>
  );

  return (
    <div className="section-a-print space-y-4">
      <div className="no-print flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to={`/patients/${patient.id}/section-a`}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit Section A
            </Link>
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print Section A
          </Button>
        </div>
      </div>

      <div className="section-a-screen-header no-print">
        <p className="text-sm font-semibold">
          ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)
        </p>
        <h1 className="text-xl font-bold">Section A: OB-Gyne History</h1>
        <p>
          Patient: {getFullName(patient.info)} · {patient.patientNumber}
        </p>
      </div>

      {!history && (
        <div className="no-print rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          No saved Section A history is available yet. Complete and save the
          form before printing.
        </div>
      )}

      {printHeader}

      <div className="overflow-x-auto">
        <table className="section-a-tests-table">
          <tbody>
            <tr>
              <th scope="row">Pregnancy test</th>
              <td>Date: {dateOrBlank(history?.pregnancyTest.date)}</td>
              <td>
                Result:{' '}
                {history?.pregnancyTest.result
                  ? history.pregnancyTest.result.toUpperCase()
                  : '—'}
              </td>
              <th scope="rowgroup" rowSpan={2}>
                Expected Date of Delivery:
                <br />
                G___ P___ (T___ P___ A___ L___)
              </th>
              <td className="section-a-edd-cell" rowSpan={2}>
                {history ? dateOrBlank(history.edd) : '—'}
                {history && (
                  <>
                    <br />G{history.gravida} P{history.para} (T{history.term} P
                    {history.preterm} A{history.abortion} L{history.living})
                  </>
                )}
              </td>
            </tr>
            <tr>
              <th scope="row">Blood typing &amp; RH group</th>
              <td>Date: {dateOrBlank(history?.bloodTyping.date)}</td>
              <td>
                Result:{' '}
                {history?.bloodTyping.result === 'not_known'
                  ? 'Not known'
                  : valueOrBlank(history?.bloodTyping.result)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="section-a-band">OB GYNE HISTORY</div>

      <div className="overflow-x-auto">
        <div className="section-a-history-grid">
          <section className="section-a-panel">
            <h2>Menstrual</h2>
            <dl>
              <dt>Menarche (year or age)</dt>
              <dd>
                {history?.menstrual.menarcheAge
                  ? `Age ${history.menstrual.menarcheAge}`
                  : '—'}
                {history?.menstrual.menarcheYear
                  ? ` / ${history.menstrual.menarcheYear}`
                  : ''}
              </dd>
              <dt>First day of last menstrual period</dt>
              <dd>{dateOrBlank(history?.menstrual.lmp)}</dd>
              <dt>Past menstrual period</dt>
              <dd>{dateOrBlank(history?.menstrual.pastMenstrualPeriod)}</dd>
              <dt>Duration / cycle</dt>
              <dd>
                {history
                  ? `${history.menstrual.duration === 'leq_7' ? '≤7' : '>7'} days / ${cycleLabel(history.menstrual.cycle)}`
                  : '—'}
              </dd>
              <dt>Flow</dt>
              <dd>
                {history?.menstrual.flowPadsPerDay
                  ? `${history.menstrual.flowPadsPerDay} pads/day`
                  : '—'}{' '}
                · Soaking more than usual:{' '}
                {history
                  ? history.menstrual.flowSoakingMoreThanUsual
                    ? 'Yes'
                    : 'No'
                  : '—'}
              </dd>
              <dt>Dysmenorrhea</dt>
              <dd>
                {history
                  ? {
                      none: 'No',
                      mild_moderate: 'Yes, mild to moderate',
                      severe: 'Yes, severe',
                    }[history.menstrual.dysmenorrhea]
                  : '—'}
              </dd>
            </dl>
          </section>

          <section className="section-a-panel">
            <h2>Gynecologic</h2>
            <dl>
              <dt>Last Pap smear</dt>
              <dd>{dateOrBlank(history?.gynecologic.lastPapSmearDate)}</dd>
              <dt>Method used</dt>
              <dd>
                {optionLabel(
                  PAP_SMEAR_METHOD_OPTIONS,
                  history?.gynecologic.papSmearMethod,
                )}
                {history?.gynecologic.papSmearMethodOther
                  ? `: ${history.gynecologic.papSmearMethodOther}`
                  : ''}
              </dd>
              <dt>Findings</dt>
              <dd>
                {history
                  ? history.gynecologic.findings === 'normal'
                    ? 'Normal'
                    : `Abnormal: ${history.gynecologic.findingsDetails || 'not specified'}`
                  : '—'}
              </dd>
              <dt>History of other gynecologic disease</dt>
              <dd>
                {valueOrBlank(history?.gynecologic.otherGynecologicDisease)}
              </dd>
            </dl>
          </section>

          <section className="section-a-panel">
            <h2>Immunization</h2>
            <p className="section-a-panel-note">Date of last vaccination</p>
            <dl>
              <dt>Hep B</dt>
              <dd>{dateOrBlank(history?.immunization.hepB)}</dd>
              <dt>HPV</dt>
              <dd>{dateOrBlank(history?.immunization.hpv)}</dd>
              <dt>COVID-19</dt>
              <dd>{dateOrBlank(history?.immunization.covid19)}</dd>
              <dt>Tetanus toxoid</dt>
              <dd>{dateOrBlank(history?.immunization.tetanusToxoid)}</dd>
              <dt>Inactivated influenza vaccine</dt>
              <dd>{dateOrBlank(history?.immunization.inactivatedInfluenza)}</dd>
              <dt>Others</dt>
              <dd>{dateOrBlank(history?.immunization.others)}</dd>
            </dl>
          </section>

          <section className="section-a-panel section-a-sexual-panel">
            <h2>Sexual</h2>
            <p>
              Age at first sexual contact:{' '}
              {valueOrBlank(history?.sexual.ageAtFirstContact)}
            </p>
            <p className="section-a-panel-note">
              Engaged in any of the following?
            </p>
            <ul>
              {SEXUAL_RISK_BEHAVIORS.map((item) => (
                <li key={item.key}>
                  {mark(history?.sexual.riskBehaviors[item.key] ?? false)}{' '}
                  {item.label}
                </li>
              ))}
            </ul>
            <p className="section-a-panel-note">
              History of any of the following?
            </p>
            <p>
              {history?.sexual.stiHistory === 'sti'
                ? '[x] Sexually transmitted disease'
                : '[ ] Sexually transmitted disease'}
              <br />
              {history?.sexual.stiHistory === 'hiv_aids'
                ? '[x] HIV/AIDS'
                : '[ ] HIV/AIDS'}
              {history?.sexual.stiDetails
                ? ` — ${history.sexual.stiDetails}`
                : ''}
              <br />
              {history?.sexual.stiHistory === 'none'
                ? '[x] None of the above'
                : '[ ] None of the above'}
            </p>
          </section>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="section-a-lower-grid">
          <section className="section-a-obstetric-panel">
            <h2>OBSTETRIC HISTORY</h2>
            <div className="overflow-x-auto">
              <table className="section-a-obstetric-table">
                <thead>
                  <tr>
                    <th scope="col">Gravida</th>
                    <th scope="col">Year</th>
                    <th scope="col">Place of delivery or abortion</th>
                    <th scope="col">Type of delivery</th>
                    <th scope="col">Birth attendant</th>
                    <th scope="col">Birth weight (kg)</th>
                    <th scope="col">Important details / complications</th>
                  </tr>
                </thead>
                <tbody>
                  {history?.obstetric.length ? (
                    history.obstetric.map(renderObstetricEntry)
                  ) : (
                    <tr className="section-a-empty-obstetric-row">
                      <td colSpan={7}>No prior pregnancy entries recorded</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="section-a-contraception-panel">
            <h2>Contraceptive / Family Planning History</h2>
            <p>
              {mark(
                Boolean(
                  history?.contraceptive.noContraceptiveUse &&
                  history?.contraceptive.doesNotWantContraceptive,
                ),
              )}{' '}
              Without contraceptive use before current pregnancy and does not
              want to start after birth
            </p>
            <p>
              {mark(
                Boolean(
                  history?.contraceptive.noContraceptiveUse &&
                  history?.contraceptive.wantsToStartAfterBirth,
                ),
              )}{' '}
              Without contraceptive use before current pregnancy and wants to
              start after birth
            </p>
            <p className="section-a-panel-note">
              Preferred contraceptive method
            </p>
            <pre>{contraceptiveMethods(preferredMethods)}</pre>
            <p>
              {mark(history?.contraceptive.withContraceptiveUse ?? false)} With
              contraceptive use before current pregnancy
            </p>
            <p className="section-a-panel-note">
              Specify current contraceptive
            </p>
            <pre>{contraceptiveMethods(currentMethods)}</pre>
          </section>
        </div>
      </div>

      <footer className="section-a-print-footer">
        <span>
          ◇ These may be symptoms of an underlying medical condition. Consider
          further work-up or referral to a specialist.
        </span>
        <span>
          Refer to ANNEX A for targeted screening based on history, PE, and risk
          factors, in addition to recommended prenatal labs.
        </span>
      </footer>
    </div>
  );
}
