import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { ANC_VISIT_CONFIG } from '../../constants';
import { formatShortDate, getFullName } from '../../lib/utils';
import { patientService, visitService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import type { AbdominalExam, ANCVisit, OtherPhysicalExam, VisitNumber } from '../../types';

const VISIT_NUMBERS: VisitNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];
const PE_AREAS: Array<{
  key: keyof Pick<OtherPhysicalExam, 'skinAndNails' | 'heent' | 'cardiovascular' | 'chestAndLungs' | 'pelvic' | 'extremities'>;
  details: keyof OtherPhysicalExam;
  label: string;
}> = [
  { key: 'skinAndNails', details: 'skinAndNailsDetails', label: 'Skin and nails' },
  { key: 'heent', details: 'heentDetails', label: 'HEENT' },
  { key: 'cardiovascular', details: 'cardiovascularDetails', label: 'Cardiovascular' },
  { key: 'chestAndLungs', details: 'chestAndLungsDetails', label: 'Chest and lungs' },
  { key: 'pelvic', details: 'pelvicDetails', label: 'Pelvic' },
  { key: 'extremities', details: 'extremitiesDetails', label: 'Extremities' },
];

function visitAogRows(visit: ANCVisit | undefined) {
  return {
    consult: visit ? formatShortDate(visit.dateOfConsult) : '',
    lmp: visit ? `${visit.aogByLmp} weeks` : '',
    utz: visit?.aogByUtz !== undefined ? `${visit.aogByUtz} weeks` : '',
  };
}

function checkedOptions<T extends string>(
  value: T | undefined,
  options: Array<{ value: T; label: string }>
) {
  if (!value) return options.map((option) => `[ ] ${option.label}`).join('\n');
  return options.map((option) => `[${value === option.value ? 'x' : ' '}] ${option.label}`).join('\n');
}

function findCell(
  visit: ANCVisit | undefined,
  render: (exam: AbdominalExam) => string
) {
  return visit?.abdominalExam ? render(visit.abdominalExam) : '';
}

export function PatientSectionsCPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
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
    return <div className="p-6 text-sm text-muted-foreground">Loading Section C examination findings...</div>;
  }
  if (patientQuery.isError || visitsQuery.isError || !patientQuery.data || !visitsQuery.data) {
    const error = patientQuery.error || visitsQuery.error;
    return (
      <Card>
        <CardHeader><CardTitle>Unable to load Section C</CardTitle></CardHeader>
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
  const isDoctor = user?.role === 'doctor';
  const printHeader = (title: string) => (
    <header className="section-c-print-header">
      <p>ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
      <h1>{title}</h1>
      <p>To be filled in by Doctor on Duty during every antenatal care check-up</p>
      <p>Patient&apos;s Last, First, Middle Name: {getFullName(patient.info)} · {patient.patientNumber}</p>
    </header>
  );
  const renderAogRows = () => (
    <>
      <tr>
        <th scope="row" colSpan={2}>Recommended AOG</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{ANC_VISIT_CONFIG.targets[number].aogLabel}</td>)}
      </tr>
      <tr>
        <th scope="row" colSpan={2}>Date of consult</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{visitAogRows(visitByNumber(number)).consult}</td>)}
      </tr>
      <tr>
        <th scope="row" colSpan={2}>AOG at consult · by LMP</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{visitAogRows(visitByNumber(number)).lmp}</td>)}
      </tr>
      <tr>
        <th scope="row" colSpan={2}>AOG at consult · by UTZ</th>
        {VISIT_NUMBERS.map((number) => <td key={number}>{visitAogRows(visitByNumber(number)).utz}</td>)}
      </tr>
    </>
  );

  return (
    <div className="section-c-print space-y-5">
      <div className="no-print flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" />
          Print Section C
        </Button>
      </div>

      <header className="section-c-screen-header no-print">
        <p className="text-sm font-semibold">ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
        <h1 className="text-xl font-bold">Section C: Abdominal and Other Physical Exam Findings</h1>
        <p>Patient: {getFullName(patient.info)} · {patient.patientNumber}</p>
      </header>

      <section aria-labelledby="abdominal-findings-title">
        {printHeader('SECTION C. ABDOMINAL EXAM')}
        <h2 id="abdominal-findings-title" className="section-c-screen-title">Abdominal Exam Findings</h2>
        <div className="overflow-x-auto">
          <table className="section-c-table">
            <thead>
              <tr>
                <th scope="col" colSpan={2}>ANC visit no.</th>
                {VISIT_NUMBERS.map((number) => {
                  const visit = visitByNumber(number);
                  return (
                    <th scope="col" key={number}>
                      <div>{number}</div>
                      {visit && (
                        <Link className="no-print section-de-visit-link" to={`/patients/${patient.id}/visits/${visit.id}`}>
                          {isDoctor ? 'Edit exam' : 'Open visit'}
                        </Link>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {renderAogRows()}
              <tr className="section-c-group-heading">
                <th scope="col" colSpan={10}>ABDOMINAL EXAM FINDINGS</th>
              </tr>
              <tr>
                <th scope="row" colSpan={2}>Fundic height (cm)</th>
                {VISIT_NUMBERS.map((number) => <td key={number}>{findCell(visitByNumber(number), (exam) => `${exam.fundicHeight}`)}</td>)}
              </tr>
              <tr>
                <th scope="row" colSpan={2}>Fetal heart tones (110–160 bpm)</th>
                {VISIT_NUMBERS.map((number) => <td key={number}>{findCell(visitByNumber(number), (exam) => `${exam.fetalHeartTones}`)}</td>)}
              </tr>
              <tr>
                <th scope="rowgroup" rowSpan={4}>Leopold&apos;s maneuvers</th>
                <th scope="row">L1</th>
                {VISIT_NUMBERS.map((number) => {
                  const exam = visitByNumber(number)?.abdominalExam;
                  return (
                  <td key={number}>{checkedOptions(exam?.leopoldsManeuvers.l1, [
                    { value: 'cephalic', label: 'Cephalic' },
                    { value: 'breech', label: 'Breech' },
                    { value: 'transverse', label: 'Transverse' },
                  ])}</td>
                );})}
              </tr>
              <tr>
                <th scope="row">L2</th>
                {VISIT_NUMBERS.map((number) => {
                  const exam = visitByNumber(number)?.abdominalExam;
                  return (
                  <td className="whitespace-pre-wrap" key={number}>
                    Fetal back on maternal
                    {`\n${checkedOptions(exam?.leopoldsManeuvers.l2, [
                      { value: 'right', label: 'Right' },
                      { value: 'left', label: 'Left' },
                    ])}`}
                  </td>
                );})}
              </tr>
              <tr>
                <th scope="row">L3</th>
                {VISIT_NUMBERS.map((number) => {
                  const exam = visitByNumber(number)?.abdominalExam;
                  return (
                  <td key={number} className="whitespace-pre-wrap">
                    {[
                      checkedOptions(exam?.leopoldsManeuvers.l3Presentation, [
                        { value: 'cephalic', label: 'Cephalic' },
                        { value: 'breech', label: 'Breech' },
                        { value: 'transverse', label: 'Transverse' },
                      ]),
                      checkedOptions(exam?.leopoldsManeuvers.l3Ballotable, [
                        { value: 'ballotable', label: 'Ballotable' },
                        { value: 'non_ballotable', label: 'Non-ballotable' },
                      ]),
                    ].join('\n')}
                  </td>
                );})}
              </tr>
              <tr>
                <th scope="row">L4</th>
                {VISIT_NUMBERS.map((number) => {
                  const exam = visitByNumber(number)?.abdominalExam;
                  return (
                  <td className="whitespace-pre-wrap" key={number}>
                    Cephalic prominence on same side as
                    {`\n${checkedOptions(exam?.leopoldsManeuvers.l4, [
                      { value: 'same_side', label: 'Fetal small parts' },
                      { value: 'fetal_back', label: 'Fetal back' },
                    ])}`}
                  </td>
                );})}
              </tr>
              <tr>
                <th scope="row" colSpan={2}>Uterine activity<br /><span className="font-normal">Braxton-Hicks, inc/dec fetal movement</span></th>
                {VISIT_NUMBERS.map((number) => <td key={number}>{visitByNumber(number)?.abdominalExam?.uterineActivity || ''}</td>)}
              </tr>
              <tr>
                <th scope="row" colSpan={2}>Cervical dilation / effacement<br /><span className="font-normal">(if applicable)</span></th>
                {VISIT_NUMBERS.map((number) => {
                  const exam = visitByNumber(number)?.abdominalExam;
                  return (
                    <td key={number}>
                      {exam?.cervicalDilation !== undefined ? `${exam.cervicalDilation} cm` : ''}
                      {exam?.cervicalEffacement !== undefined ? `\n${exam.cervicalEffacement}% effaced` : ''}
                    </td>
                  );
                })}
              </tr>
              <tr className="section-c-writing-row">
                <th scope="row" colSpan={2}>Other exam findings</th>
                {VISIT_NUMBERS.map((number) => <td key={number}>{visitByNumber(number)?.abdominalExam?.otherFindings || ''}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section-c-page-break" aria-labelledby="other-pe-title">
        {printHeader('OTHER PHYSICAL EXAM FINDINGS')}
        <h2 id="other-pe-title" className="section-c-screen-title">Other Physical Exam Findings</h2>
        <div className="overflow-x-auto">
          <table className="section-c-table">
            <thead>
              <tr>
                <th scope="col" colSpan={2}>ANC visit no.</th>
                {VISIT_NUMBERS.map((number) => <th scope="col" key={number}>{number}</th>)}
              </tr>
            </thead>
            <tbody>
              {renderAogRows()}
              <tr className="section-c-group-heading">
                <th scope="col" colSpan={10}>OTHER PHYSICAL EXAM FINDINGS</th>
              </tr>
              {PE_AREAS.map((area) => (
                <tr className="section-c-writing-row" key={area.key}>
                  <th scope="row" colSpan={2}>{area.label}</th>
                  {VISIT_NUMBERS.map((number) => {
                    const exam = visitByNumber(number)?.otherPhysicalExam;
                    const status = exam?.[area.key];
                    const details = exam?.[area.details];
                    return (
                      <td className="whitespace-pre-wrap" key={number}>
                        {status ? `[${status === 'unremarkable' ? 'x' : ' '}] Unremarkable\n` : '[ ] Unremarkable\n'}
                        {status ? `[${status === 'with_findings' ? 'x' : ' '}] W/ findings, specify:` : '[ ] W/ findings, specify:'}
                        {status === 'with_findings' && details ? `\n${details}` : ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
