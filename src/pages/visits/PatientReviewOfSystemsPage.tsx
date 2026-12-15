import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { ANC_VISIT_CONFIG } from '../../constants';
import { formatShortDate, getFullName } from '../../lib/utils';
import { patientService, visitService } from '../../services/api';
import type { ANCVisit, ReviewOfSystems, VisitNumber } from '../../types';

const VISIT_NUMBERS: VisitNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];
type SymptomKey = keyof Omit<ReviewOfSystems, 'others'>;
type SymptomGroup = {
  label: string;
  items: Array<{ key: SymptomKey; label: string }>;
};

const FIRST_PAGE_GROUPS: SymptomGroup[] = [
  {
    label: 'General',
    items: [
      { key: 'chillsNightSweats', label: 'Chills / night sweats' },
      { key: 'lymphNodes', label: 'Lymph nodes' },
      { key: 'polydipsia', label: 'Polydipsia (extreme thirst)' },
      { key: 'polyphagia', label: 'Polyphagia (extreme hunger / desire to eat)' },
      { key: 'polyuria', label: 'Polyuria (urinates large volume)' },
      { key: 'unintentionalWeightLoss', label: 'Unintentional weight loss' },
      { key: 'rashes', label: 'Rashes' },
    ],
  },
  {
    label: 'HEENT',
    items: [
      { key: 'eyeDischargePain', label: 'Eye discharge / pain' },
      { key: 'visionProblems', label: 'Vision problems' },
      { key: 'hearingProblems', label: 'Hearing problems' },
      { key: 'dryMouth', label: 'Dry mouth' },
      { key: 'toothPain', label: 'Tooth pain' },
      { key: 'neckMass', label: 'Neck mass' },
    ],
  },
  {
    label: 'Breast',
    items: [
      { key: 'breastMassLump', label: 'Mass / lump' },
      { key: 'breastChanges', label: 'Breast changes' },
      { key: 'breastDischarge', label: 'Discharge' },
    ],
  },
  {
    label: 'Cardiorespiratory',
    items: [
      { key: 'cough', label: 'Cough' },
      { key: 'wheezing', label: 'Wheezing' },
    ],
  },
];

const SECOND_PAGE_GROUPS: SymptomGroup[] = [
  {
    label: 'Gastrointestinal',
    items: [
      { key: 'abdominalMass', label: 'Abdominal mass' },
      { key: 'constipation', label: 'Constipation' },
      { key: 'diarrhea', label: 'Diarrhea' },
      { key: 'vomiting', label: 'Vomiting' },
    ],
  },
  {
    label: 'Genitourinary',
    items: [
      { key: 'urinaryIncontinence', label: 'Urinary incontinence' },
      { key: 'urinaryStones', label: 'Urinary stones' },
    ],
  },
  {
    label: 'Neurologic / Psychiatric',
    items: [
      { key: 'excessiveFearsGuiltSadnessAnger', label: 'Excessive fears, guilt, sadness, anger' },
      { key: 'extremeMoodChanges', label: 'Extreme mood changes' },
      { key: 'hallucinations', label: 'Hallucinations' },
      { key: 'sleepDifficulties', label: 'Sleep difficulties' },
      { key: 'suicidalThoughts', label: 'Suicidal thoughts' },
    ],
  },
  {
    label: 'Hematologic',
    items: [
      { key: 'bleeding', label: 'Bleeding (e.g. gums, bloody stool)' },
      { key: 'easyBruisability', label: 'Easy bruisability' },
    ],
  },
  {
    label: 'Musculoskeletal',
    items: [{ key: 'jointPainStiffness', label: 'Joint pain / stiffness' }],
  },
];

export function PatientReviewOfSystemsPage() {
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
    return <div className="p-6 text-sm text-muted-foreground">Loading Review of Systems...</div>;
  }
  if (patientQuery.isError || visitsQuery.isError || !patientQuery.data || !visitsQuery.data) {
    const error = patientQuery.error || visitsQuery.error;
    return (
      <Card>
        <CardHeader><CardTitle>Unable to load Review of Systems</CardTitle></CardHeader>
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
  const aogRows = (visit: ANCVisit | undefined) => ({
    consult: visit ? formatShortDate(visit.dateOfConsult) : '',
    lmp: visit ? `${visit.aogByLmp} weeks` : '',
    utz: visit?.aogByUtz !== undefined ? `${visit.aogByUtz} weeks` : '',
  });
  const printHeader = (title: string) => (
    <header className="review-of-systems-print-header">
      <p>ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
      <h1>{title}</h1>
      <p>
        Use as a guide for symptoms not listed under OB Warning Signs. Symptoms present may need further investigation;
        refer to Annex A for targeted screening options.
      </p>
      <p>
        Patient&apos;s Last, First, Middle Name: {getFullName(patient.info)} · {patient.patientNumber}
      </p>
    </header>
  );
  const renderAogRows = () => (
    <>
      <tr className="review-of-systems-highlight-row">
        <th scope="row">Recommended AOG</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{ANC_VISIT_CONFIG.targets[number].aogLabel}</td>)}
      </tr>
      <tr>
        <th scope="row">Date of consult</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{aogRows(visitByNumber(number)).consult}</td>)}
      </tr>
      <tr>
        <th scope="row">AOG (weeks) at consult<br />by LMP</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{aogRows(visitByNumber(number)).lmp}</td>)}
      </tr>
      <tr>
        <th scope="row">AOG (weeks) at consult<br />by UTZ</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{aogRows(visitByNumber(number)).utz}</td>)}
      </tr>
    </>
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
              <Link className="no-print review-of-systems-visit-link" to={`/patients/${patient.id}/visits/${visit.id}`}>
                Open visit
              </Link>
            )}
          </th>
        );
      })}
    </tr>
  );
  const renderGroups = (groups: SymptomGroup[]) => groups.map((group) => (
    <tbody key={group.label}>
      <tr className="review-of-systems-group-heading">
        <th scope="col" colSpan={9}>{group.label}</th>
      </tr>
      {group.items.map((item) => (
        <tr key={item.key}>
          <th scope="row">{item.label}</th>
          {VISIT_NUMBERS.map((number) => {
            const symptoms = visitByNumber(number)?.reviewOfSystems;
            const present = symptoms?.[item.key] === true;
            return (
              <td className={present ? 'review-of-systems-present' : ''} key={number} aria-label={present ? `${item.label} present` : undefined}>
                {present ? '✓' : ''}
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  ));
  const renderTable = (groups: SymptomGroup[], includeOthers = false) => (
    <div className="overflow-x-auto">
      <table className="review-of-systems-table">
        <thead>{renderVisitHeaders()}</thead>
        <tbody>{renderAogRows()}</tbody>
        {renderGroups(groups)}
        {includeOthers && (
          <tbody>
            <tr className="review-of-systems-group-heading">
              <th scope="col" colSpan={9}>Others</th>
            </tr>
            <tr>
              <th scope="row">Other symptoms</th>
              {VISIT_NUMBERS.map((number) => (
                <td className="review-of-systems-other-cell" key={number}>
                  {visitByNumber(number)?.reviewOfSystems?.others || ''}
                </td>
              ))}
            </tr>
          </tbody>
        )}
      </table>
    </div>
  );

  return (
    <div className="review-of-systems-print space-y-5">
      <div className="no-print flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" />
          Print Review of Systems
        </Button>
      </div>

      <header className="review-of-systems-screen-header no-print">
        <p className="text-sm font-semibold">ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
        <h1 className="text-xl font-bold">Section B.4: Review of Systems</h1>
        <p>Use as a guide for symptoms not listed under OB Warning Signs; symptoms present may need further investigation.</p>
        <p>Patient: {getFullName(patient.info)} · {patient.patientNumber}</p>
      </header>

      <section aria-labelledby="ros-first-page-title">
        {printHeader('REVIEW OF SYSTEMS')}
        <h2 id="ros-first-page-title" className="review-of-systems-screen-title">
          Symptoms checked below are present
        </h2>
        {renderTable(FIRST_PAGE_GROUPS)}
      </section>

      <section className="review-of-systems-page-break" aria-labelledby="ros-second-page-title">
        {printHeader('REVIEW OF SYSTEMS (CONTINUED)')}
        <h2 id="ros-second-page-title" className="review-of-systems-screen-title">
          Symptoms checked below are present
        </h2>
        {renderTable(SECOND_PAGE_GROUPS, true)}
      </section>
    </div>
  );
}
