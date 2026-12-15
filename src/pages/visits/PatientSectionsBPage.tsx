import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { BMI_CATEGORIES, ANC_VISIT_CONFIG } from '../../constants';
import { formatShortDate, getFullName } from '../../lib/utils';
import { patientService, visitService } from '../../services/api';
import type { ANCVisit, OBWarningSigns, VisitNumber } from '../../types';

const VISIT_NUMBERS: VisitNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];
type WarningKey = keyof Omit<OBWarningSigns, 'anyPresent'>;

const FIRST_WARNING_SIGNS: Array<{ key: WarningKey; label: string }> = [
  { key: 'poorFetalMovement', label: 'Poor / decreased fetal movement' },
  { key: 'convulsionSeizure', label: 'Convulsion / seizure' },
  { key: 'lossOfConsciousness', label: 'Loss of consciousness' },
  { key: 'persistentHeadache', label: 'Persistent headache' },
  { key: 'blurredVision', label: 'Blurred vision' },
  { key: 'fastDifficultBreathing', label: 'Fast / difficult breathing' },
  { key: 'shortnessOfBreathChestPain', label: 'Shortness of breath / chest pain / palpitations' },
  { key: 'abdominalPain', label: 'Abdominal pain' },
];

const CONTINUED_WARNING_SIGNS: Array<{ key: WarningKey; label: string }> = [
  { key: 'contractions', label: 'Contractions' },
  { key: 'leakingBagOfWater', label: 'Leaking bag of water / premature rupture of membranes' },
  { key: 'painfulUrination', label: 'Painful urination' },
  { key: 'vaginalBleedingSpotting', label: 'Vaginal bleeding or spotting' },
  { key: 'passageOfClots', label: 'Passage of clots / meaty material' },
  { key: 'foulSmellingDischarge', label: 'Foul-smelling vaginal discharge' },
  { key: 'calfPainRednessSwelling', label: 'Calf pain, redness, or swelling' },
  { key: 'fever', label: 'Fever' },
];

function formatNumber(value: number | undefined) {
  return value === undefined ? '' : Number(value.toFixed(1)).toString();
}

function visitAog(visit: ANCVisit | undefined) {
  return {
    consult: visit ? formatShortDate(visit.dateOfConsult) : '',
    lmp: visit ? `${formatNumber(visit.aogByLmp)} weeks` : '',
    utz: visit?.aogByUtz !== undefined ? `${formatNumber(visit.aogByUtz)} weeks` : '',
  };
}

function normalGainSummary() {
  return (['underweight', 'normal', 'overweight', 'obese'] as const)
    .map((category) => {
      const { label, gainMin, gainMax } = BMI_CATEGORIES[category];
      return `${label}: ${gainMin}–${gainMax} kg`;
    })
    .join(' · ');
}

export function PatientSectionsBPage() {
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
  const visitsQuery = useQuery({
    queryKey: ['patient', 'visits', patientId],
    queryFn: async () => {
      if (!patientId) throw new Error('Patient ID is missing.');
      const response = await visitService.getAll({ patientId });
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Unable to load ANC visits.');
      }
      return response.data;
    },
    enabled: !!patientId,
  });

  if (patientQuery.isLoading || visitsQuery.isLoading) {
    return <div className="p-6 text-sm text-muted-foreground">Loading Sections B.1–B.3...</div>;
  }
  if (patientQuery.isError || visitsQuery.isError || !patientQuery.data || !visitsQuery.data) {
    const error = patientQuery.error || visitsQuery.error;
    return (
      <Card>
        <CardHeader><CardTitle>Unable to load Sections B.1–B.3</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : 'Patient or ANC visit information is unavailable.'}
          </p>
          <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>
        </CardContent>
      </Card>
    );
  }

  const patient = patientQuery.data;
  const visits = visitsQuery.data;
  const visitByNumber = (visitNumber: VisitNumber) => visits.find((visit) => visit.visitNumber === visitNumber);
  const printHeader = (title: string) => (
    <header className="section-b-print-header">
      <p>ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
      <h1>{title}</h1>
      <p>To be filled in by any Healthcare Worker on Duty during every antenatal care check-up</p>
      <p>Patient&apos;s Last, First, Middle Name: {getFullName(patient.info)} · {patient.patientNumber}</p>
    </header>
  );
  const renderVisitHeaders = () => (
    <tr>
      <th scope="col">ANC visit no.</th>
      {VISIT_NUMBERS.map((number) => {
        const visit = visitByNumber(number);
        return (
          <th scope="col" key={number}>
            <div>{number}</div>
            {visit && (
              <Link className="no-print section-b-visit-link" to={`/patients/${patient.id}/visits/${visit.id}`}>
                Open visit
              </Link>
            )}
          </th>
        );
      })}
    </tr>
  );
  const renderAogRows = () => (
    <>
      <tr className="section-b-highlight-row">
        <th scope="row">Recommended AOG</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{ANC_VISIT_CONFIG.targets[number].aogLabel}</td>)}
      </tr>
      <tr>
        <th scope="row">Date of consult</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{visitAog(visitByNumber(number)).consult}</td>)}
      </tr>
      <tr>
        <th scope="row">AOG (in weeks)<br />at time of consult</th>
        {VISIT_NUMBERS.map((number) => {
          const aog = visitAog(visitByNumber(number));
          return (
            <td className="whitespace-pre-wrap" key={number}>
              {aog.lmp ? `${aog.lmp} by LMP` : '_____ by LMP'}
              {'\n'}
              {aog.utz ? `${aog.utz} by UTZ` : '_____ by UTZ'}
            </td>
          );
        })}
      </tr>
    </>
  );
  const renderTable = (children: ReactNode, tableClass = '') => (
    <div className="overflow-x-auto">
      <table className={`section-b-table ${tableClass}`}>
        <thead>{renderVisitHeaders()}</thead>
        <tbody>{renderAogRows()}</tbody>
        {children}
      </table>
    </div>
  );
  const renderWarningRows = (items: Array<{ key: WarningKey; label: string }>) => (
    <tbody>
      {items.map((item) => (
        <tr className="section-b-warning-row" key={item.key}>
          <th scope="row">{item.label}</th>
          {VISIT_NUMBERS.map((number) => {
            const signs = visitByNumber(number)?.obWarningSigns;
            const present = signs?.[item.key];
            return (
              <td className={present ? 'section-b-warning-present' : ''} key={number}>
                {signs ? (present ? '✓' : '×') : ''}
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  );
  const sectionTitle = (title: string) => (
    <h2 className="section-b-screen-title">{title}</h2>
  );

  return (
    <div className="section-b-print space-y-5">
      <div className="no-print flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" />
          Print Sections B.1–B.3
        </Button>
      </div>

      <header className="section-b-screen-header no-print">
        <p className="text-sm font-semibold">ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
        <h1 className="text-xl font-bold">Sections B.1–B.3: General Survey, Anthropometrics, and OB Warning Signs</h1>
        <p>Patient: {getFullName(patient.info)} · {patient.patientNumber}</p>
      </header>

      <section aria-label="Section B.1 General Survey and Vital Signs">
        {printHeader('SECTION B.1. GENERAL SURVEY AND WARNING SIGNS')}
        {sectionTitle('General Survey and Vital Signs')}
        {renderTable(
          <>
            <tbody>
              <tr className="section-b-group-heading">
                <th scope="col" colSpan={9}>GENERAL SURVEY AND WARNING SIGNS</th>
              </tr>
              <tr>
                <th scope="row">General Survey</th>
                {VISIT_NUMBERS.map((number) => {
                  const survey = visitByNumber(number)?.generalSurvey;
                  return (
                    <td className="section-b-survey-cell" key={number}>
                      {survey && [
                        `[${survey.conscious ? 'x' : ' '}] Conscious`,
                        `[${survey.coherent ? 'x' : ' '}] Coherent`,
                        `[${survey.notInCardiorespiratoryDistress ? 'x' : ' '}] Not in cardiorespiratory distress`,
                        `[${survey.others ? 'x' : ' '}] Others${survey.others ? `: ${survey.others}` : ''}`,
                      ].join('\n')}
                    </td>
                  );
                })}
              </tr>
            </tbody>
            {([
              {
                label: <>BP<br /><span className="section-b-normal">Normal: SBP 90 to &lt;120 mmHg<br />DBP 60 to &lt;80 mmHg</span></>,
                render: (visit: ANCVisit | undefined) => visit?.vitalSigns
                  ? `${visit.vitalSigns.bpSystolic}/${visit.vitalSigns.bpDiastolic} mmHg`
                  : '',
              },
              {
                label: <>Heart Rate<br /><span className="section-b-normal">Normal: 60–100 beats per minute</span></>,
                render: (visit: ANCVisit | undefined) => visit?.vitalSigns
                  ? `${visit.vitalSigns.heartRate} bpm`
                  : '',
              },
              {
                label: <>Respiratory Rate<br /><span className="section-b-normal">Normal: 12–20 breaths per minute</span></>,
                render: (visit: ANCVisit | undefined) => visit?.vitalSigns
                  ? `${visit.vitalSigns.respiratoryRate} breaths/min`
                  : '',
              },
              {
                label: <>Temperature (°C)<br /><span className="section-b-normal">Method: axillary, tympanic, or infrared</span></>,
                render: (visit: ANCVisit | undefined) => visit?.vitalSigns
                  ? `${formatNumber(visit.vitalSigns.temperature)}°C (${visit.vitalSigns.temperatureMethod})`
                  : '',
              },
              {
                label: <>Oxygen Saturation<br /><span className="section-b-normal">Normal: 95–99% at room air</span></>,
                render: (visit: ANCVisit | undefined) => visit?.vitalSigns
                  ? `${visit.vitalSigns.oxygenSaturation}% (${visit.vitalSigns.oxygenRoomAir ? 'room air' : 'supplemental O₂'})`
                  : '',
              },
            ]).map((row, index) => (
              <tbody key={index}>
                <tr className="section-b-writing-row">
                  <th scope="row">{row.label}</th>
                  {VISIT_NUMBERS.map((number) => <td key={number}>{row.render(visitByNumber(number))}</td>)}
                </tr>
              </tbody>
            ))}
          </>,
        )}
      </section>

      <section className="section-b-page-break" aria-label="Section B.2 Anthropometrics and OB Warning Signs">
        {printHeader('SECTION B.2. ANTHROPOMETRICS / SECTION B.3. OB WARNING SIGNS')}
        {sectionTitle('Anthropometrics and OB Warning Signs')}
        <p className="section-b-gain-note">
          Recommended total gestational weight gain (kg): {normalGainSummary()}
        </p>
        {renderTable(
          <>
            <tbody>
              <tr className="section-b-group-heading">
                <th scope="col" colSpan={9}>ANTHROPOMETRICS</th>
              </tr>
              {([
                { label: 'Height (cm)', value: (visit: ANCVisit | undefined) => visit?.anthropometrics?.height, unit: 'cm' },
                { label: 'Pre-pregnancy weight (kg)', value: (visit: ANCVisit | undefined) => visit?.anthropometrics?.prePregnancyWeight, unit: 'kg' },
                { label: 'Current weight (kg)', value: (visit: ANCVisit | undefined) => visit?.anthropometrics?.currentWeight, unit: 'kg' },
                { label: 'Pre-pregnancy BMI (kg/m²)', value: (visit: ANCVisit | undefined) => visit?.anthropometrics?.prePregnancyBmi, unit: 'kg/m²' },
                { label: 'Current BMI (kg/m²)', value: (visit: ANCVisit | undefined) => visit?.anthropometrics?.currentBmi, unit: 'kg/m²' },
              ]).map((row) => (
                <tr className="section-b-writing-row" key={row.label}>
                  <th scope="row">{row.label}</th>
                  {VISIT_NUMBERS.map((number) => {
                    const value = row.value(visitByNumber(number));
                    return <td key={number}>{value !== undefined ? `${formatNumber(value)} ${row.unit}` : ''}</td>;
                  })}
                </tr>
              ))}
              <tr className="section-b-writing-row section-b-weight-gain-row">
                <th scope="row">Gestational weight gain<br />(current weight − pre-pregnancy weight)</th>
                {VISIT_NUMBERS.map((number) => {
                  const anthropometrics = visitByNumber(number)?.anthropometrics;
                  return (
                    <td className="whitespace-pre-wrap" key={number}>
                      {anthropometrics && `${formatNumber(anthropometrics.gestationalWeightGain)} kg\n${anthropometrics.bmiCategory}: ${anthropometrics.recommendedGainMin}–${anthropometrics.recommendedGainMax} kg total`}
                    </td>
                  );
                })}
              </tr>
            </tbody>
            <tbody>
              <tr className="section-b-group-heading">
                <th scope="col" colSpan={9}>
                  OB WARNING SIGNS <span>· Place ✓ if present, × if not present. If present, manage and consider referral.</span>
                </th>
              </tr>
            </tbody>
            {renderWarningRows(FIRST_WARNING_SIGNS)}
          </>,
          'section-b-anthropometric-table',
        )}
      </section>

      <section className="section-b-page-break" aria-label="Section B.3 OB Warning Signs continued">
        {printHeader('SECTION B.3. OB WARNING SIGNS (CONTINUED)')}
        {sectionTitle('OB Warning Signs (continued)')}
        {renderTable(renderWarningRows(CONTINUED_WARNING_SIGNS), 'section-b-warning-continuation-table')}
      </section>
    </div>
  );
}
