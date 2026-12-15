import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { ANC_VISIT_CONFIG } from '../../constants';
import { formatShortDate, getFullName } from '../../lib/utils';
import { patientService, visitService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import type { ANCVisit, VisitNumber } from '../../types';

const VISIT_NUMBERS: VisitNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];

function plansSummary(visit: ANCVisit | undefined) {
  const plans = visit?.plansReferrals;
  if (!plans) return '';
  return [
    ...(plans.labsNeeded || []).map((item) => `Lab: ${item}`),
    ...(plans.medications || []).map((item) => `Medication: ${item}`),
    ...(plans.referrals || []).map((item) => `Referral: ${item}`),
    plans.specialInstructions,
    plans.followUpSchedule ? `Follow-up: ${plans.followUpSchedule}` : '',
  ].filter(Boolean).join('\n');
}

function signatureText(visit: ANCVisit | undefined, role: 'seenByHcw' | 'endorsedByDoctor') {
  const signature = visit?.[role];
  if (!signature) return '';
  return [signature.name, formatShortDate(signature.timestamp), signature.signature ? 'Electronically signed' : ''].filter(Boolean).join('\n');
}

export function PatientSectionsDEPage() {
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
    return <div className="p-6 text-sm text-muted-foreground">Loading Sections D and E...</div>;
  }

  if (patientQuery.isError || visitsQuery.isError || !patientQuery.data || !visitsQuery.data) {
    const error = patientQuery.error || visitsQuery.error;
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unable to load Sections D and E</CardTitle>
        </CardHeader>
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

  return (
    <div className="section-de-print space-y-5">
      <div className="no-print flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" />
          Print Sections D &amp; E
        </Button>
      </div>

      <header className="section-de-header no-print">
        <p className="text-sm font-semibold">ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
        <h1 className="text-xl font-bold">Sections D &amp; E: Diagnosis, Plans and/or Referrals</h1>
        <p>To be completed by the doctor on duty during every antenatal care check-up</p>
        <p className="mt-2 font-semibold">Patient: {getFullName(patient.info)} · {patient.patientNumber}</p>
      </header>

      <section aria-labelledby="section-d-title">
        <header className="section-de-print-header">
          <p>ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
          <h1>SECTION D. DIAGNOSIS</h1>
          <p>To be filled in by Doctor on Duty during every antenatal care check-up</p>
          <p>Patient&apos;s Last, First, Middle Name: {getFullName(patient.info)} · {patient.patientNumber}</p>
        </header>
        <h2 id="section-d-title" className="section-de-title">Section D. Diagnosis</h2>
        <div className="overflow-x-auto">
          <table className="section-de-table">
            <thead>
              <tr>
                <th scope="col">ANC visit no.</th>
                {VISIT_NUMBERS.map((number) => {
                  const visit = visitByNumber(number);
                  return (
                    <th scope="col" key={number}>
                      <div>Visit {number}</div>
                      {visit && (
                        <Link className="no-print section-de-visit-link" to={`/patients/${patient.id}/visits/${visit.id}`}>
                          {isDoctor ? 'Edit D/E' : 'Open visit'}
                        </Link>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Recommended AOG</th>
                {VISIT_NUMBERS.map((number) => (
                  <td key={number}>{ANC_VISIT_CONFIG.targets[number].aogLabel}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">Date of consult</th>
                {VISIT_NUMBERS.map((number) => {
                  const visit = visitByNumber(number);
                  return <td key={number}>{visit ? formatShortDate(visit.dateOfConsult) : ''}</td>;
                })}
              </tr>
              <tr>
                <th scope="row">AOG at consult · by LMP</th>
                {VISIT_NUMBERS.map((number) => {
                  const visit = visitByNumber(number);
                  return <td key={number}>{visit ? `${visit.aogByLmp} weeks` : ''}</td>;
                })}
              </tr>
              <tr>
                <th scope="row">AOG at consult · by UTZ</th>
                {VISIT_NUMBERS.map((number) => {
                  const visit = visitByNumber(number);
                  return <td key={number}>{visit?.aogByUtz !== undefined ? `${visit.aogByUtz} weeks` : ''}</td>;
                })}
              </tr>
              <tr>
                <th scope="row">Risk classification</th>
                {VISIT_NUMBERS.map((number) => {
                  const risk = visitByNumber(number)?.diagnosis?.riskClassification;
                  return (
                    <td key={number}>
                      {risk === 'low_risk' ? '[x] Low Risk   [ ] High Risk' : risk === 'high_risk' ? '[ ] Low Risk   [x] High Risk' : ''}
                    </td>
                  );
                })}
              </tr>
              <tr className="section-de-writing-row">
                <th scope="row">Diagnosis and high-risk factors</th>
                {VISIT_NUMBERS.map((number) => {
                  const diagnosis = visitByNumber(number)?.diagnosis;
                  return (
                    <td key={number}>
                      <div className="whitespace-pre-wrap">{diagnosis?.diagnosisText || ''}</div>
                      {diagnosis?.highRiskFactors?.length ? (
                        <div className="mt-2 text-xs">
                          <strong>High-risk factors:</strong> {diagnosis.highRiskFactors.join(', ')}
                        </div>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          <strong>High-risk pregnancies may include:</strong> teenage pregnancy; maternal age 35 or older; pre-eclampsia or eclampsia; gestational diabetes; multiple gestation; maternal or fetal anomalies; previous preterm birth; multiple miscarriages; placenta previa; and other provider-assessed medical conditions.
        </p>
      </section>

      <section className="section-de-page-break" aria-labelledby="section-e-title">
        <header className="section-de-print-header">
          <p>ANTENATAL HEALTH EXAMINATION FORM (v.1.2024)</p>
          <h1>SECTION E. PLANS AND/OR REFERRALS</h1>
          <p>To be filled in by Doctor on Duty during every antenatal care check-up</p>
          <p>Patient&apos;s Last, First, Middle Name: {getFullName(patient.info)} · {patient.patientNumber}</p>
        </header>
        <h2 id="section-e-title" className="section-de-title">Section E. Plans and/or Referrals</h2>
        <div className="overflow-x-auto">
          <table className="section-de-table">
            <thead>
              <tr>
                <th scope="col">ANC visit no.</th>
                {VISIT_NUMBERS.map((number) => (
                  <th scope="col" key={number}>Visit {number}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Recommended AOG</th>
                {VISIT_NUMBERS.map((number) => (
                  <td key={number}>{ANC_VISIT_CONFIG.targets[number].aogLabel}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">Date of consult</th>
                {VISIT_NUMBERS.map((number) => {
                  const visit = visitByNumber(number);
                  return <td key={number}>{visit ? formatShortDate(visit.dateOfConsult) : ''}</td>;
                })}
              </tr>
              <tr>
                <th scope="row">AOG at consult · by LMP</th>
                {VISIT_NUMBERS.map((number) => {
                  const visit = visitByNumber(number);
                  return <td key={number}>{visit ? `${visit.aogByLmp} weeks` : ''}</td>;
                })}
              </tr>
              <tr>
                <th scope="row">AOG at consult · by UTZ</th>
                {VISIT_NUMBERS.map((number) => {
                  const visit = visitByNumber(number);
                  return <td key={number}>{visit?.aogByUtz !== undefined ? `${visit.aogByUtz} weeks` : ''}</td>;
                })}
              </tr>
              <tr className="section-de-writing-row">
                <th scope="row">Plans and/or referrals<br /><span className="font-normal">Labs, medications, instructions, referrals and follow-up</span></th>
                {VISIT_NUMBERS.map((number) => (
                  <td key={number} className="whitespace-pre-wrap">{plansSummary(visitByNumber(number))}</td>
                ))}
              </tr>
              <tr className="section-de-signature-row">
                <th scope="row">Seen by<br /><span className="font-normal">Healthcare worker name &amp; signature</span></th>
                {VISIT_NUMBERS.map((number) => (
                  <td key={number} className="whitespace-pre-wrap">{signatureText(visitByNumber(number), 'seenByHcw')}</td>
                ))}
              </tr>
              <tr className="section-de-signature-row">
                <th scope="row">Duly endorsed by<br /><span className="font-normal">Physician name, signature, License/PTR</span></th>
                {VISIT_NUMBERS.map((number) => {
                  const visit = visitByNumber(number);
                  const stamp = visit?.endorsedByDoctor;
                  return (
                    <td key={number} className="whitespace-pre-wrap">
                      {stamp ? [stamp.name, stamp.licensePtrNumber, formatShortDate(stamp.timestamp), stamp.signature ? 'Electronically signed' : ''].filter(Boolean).join('\n') : ''}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
