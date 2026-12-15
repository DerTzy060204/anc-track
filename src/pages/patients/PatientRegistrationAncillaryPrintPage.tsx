import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { patientService } from '../../services/api';
import { formatAddress, getFullName } from '../../lib/utils';
import type { Patient, PersonInfo, SpousePartnerInfo, PastMedicalCondition } from '../../types';

const enumLabels: Record<string, string> = {
  roman_catholic: 'Roman Catholic',
  islam: 'Islam',
  iglesia_ni_cristo: 'Iglesia ni Cristo',
  seventh_day_adventist: 'Seventh-day Adventist',
  aglipay: 'Aglipay',
  jehovahs_witness: "Jehovah's Witness",
  others: 'Others',
  single: 'Single',
  married: 'Married',
  living_together: 'Living together',
  widowed: 'Widowed',
  separated: 'Separated',
  employed: 'Employed',
  unemployed: 'Unemployed',
  self_employed: 'Self-employed',
  no_formal: 'No formal education',
  elementary: 'Elementary',
  high_school: 'High school',
  vocational: 'Vocational',
  college: 'College',
  post_graduate: 'Post-graduate',
  currently_enrolled: 'Currently enrolled',
  graduated: 'Graduated',
  stopped: 'Stopped',
  never_attended: 'Never attended',
  member: 'Member',
  dependent: 'Dependent',
  none: 'None',
  spouse: 'Spouse',
  partner: 'Partner',
  parent: 'Parent',
  guardian: 'Guardian',
  legal_representative: 'Legal representative',
};

const pastMedicalConditions = [
  { key: 'allergies', label: 'Allergies' },
  { key: 'anemia', label: 'Anemia' },
  { key: 'asthma', label: 'Asthma' },
  { key: 'autoimmune', label: 'Autoimmune disease' },
  { key: 'hepatitisB', label: 'Hepatitis B' },
  { key: 'bleedingDisorders', label: 'Bleeding disorders' },
  { key: 'bloodTransfusion', label: 'Blood transfusion' },
  { key: 'cancer', label: 'Cancer' },
  { key: 'copd', label: 'COPD' },
  { key: 'diabetes', label: 'Diabetes' },
  { key: 'gallbladderStones', label: 'Gallbladder stones' },
  { key: 'abdominalSurgery', label: 'Abdominal surgery' },
  { key: 'heartDisease', label: 'Heart disease' },
  { key: 'hypertension', label: 'Hypertension' },
  { key: 'kidneyUti', label: 'Kidney / UTI' },
  { key: 'malaria', label: 'Malaria' },
  { key: 'mentalNeurological', label: 'Mental / neurological / substance use' },
  { key: 'thyroid', label: 'Thyroid disorder' },
  { key: 'tuberculosis', label: 'Tuberculosis' },
  { key: 'others', label: 'Others' },
];

function display(value: string | number | undefined | null): string {
  if (value === undefined || value === null || value === '') return '—';
  return String(value);
}

function enumDisplay(value: string | undefined): string {
  if (!value) return '—';
  return enumLabels[value] || value.replaceAll('_', ' ');
}

function formatDate(value: string | undefined): string {
  if (!value) return '—';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function Check({ checked }: { checked?: boolean }) {
  return <span className={`registration-check${checked ? ' is-checked' : ''}`} aria-label={checked ? 'Yes' : 'No'} />;
}

function PersonTable({ title, person, spouse = false }: { title: string; person?: PersonInfo | SpousePartnerInfo; spouse?: boolean }) {
  const name = person ? getFullName(person) : '';
  const relationship = person && 'relationshipToPatient' in person
    ? person.relationshipToPatient
    : undefined;

  return (
    <section className="registration-print-section">
      <h2>{title}</h2>
      <table className="registration-print-table">
        <tbody>
          <tr>
            <th>Name</th>
            <td colSpan={3}>{display(name)}</td>
            <th>Age</th>
            <td>{display(person?.age)}</td>
            <th>Birth date</th>
            <td>{formatDate(person?.birthday)}</td>
          </tr>
          <tr>
            <th>{spouse ? 'Relationship' : 'Civil status'}</th>
            <td colSpan={2}>{enumDisplay(spouse ? relationship : person?.civilStatus)}</td>
            <th>Sex</th>
            <td>{enumDisplay(person?.sexAtBirth)}</td>
            <th>Contact no.</th>
            <td colSpan={2}>{display(person?.contactNumber)}</td>
          </tr>
          <tr>
            <th>Current address</th>
            <td colSpan={3}>{person ? formatAddress(person.currentAddress) : '—'}</td>
            <th>Permanent address</th>
            <td colSpan={3}>{person ? formatAddress(person.permanentAddress) : '—'}</td>
          </tr>
          <tr>
            <th>Employment</th>
            <td>{enumDisplay(person?.employmentStatus)}</td>
            <th>Occupation</th>
            <td colSpan={2}>{display(person?.occupation)}</td>
            <th>Religion</th>
            <td colSpan={2}>
              {person?.religion === 'others' && person.religionOther
                ? person.religionOther
                : enumDisplay(person?.religion)}
            </td>
          </tr>
          <tr>
            <th>School status</th>
            <td colSpan={2}>{enumDisplay(person?.schoolStatus)}</td>
            <th>Education</th>
            <td colSpan={2}>{enumDisplay(person?.educationLevel)}</td>
            <th>Blood type</th>
            <td>{enumDisplay(person?.bloodType)}</td>
          </tr>
          {!spouse && person && (
            <>
              <tr>
                <th>PhilHealth</th>
                <td>{enumDisplay(person.philHealthStatus)}</td>
                <th>PhilHealth ID</th>
                <td colSpan={2}>{display(person.philHealthId)}</td>
                <th>PWD ID</th>
                <td colSpan={2}>{display(person.pwdId)}</td>
              </tr>
              <tr>
                <th>4Ps member</th>
                <td><Check checked={person.is4Ps} /></td>
                <th>Indigenous</th>
                <td><Check checked={person.isIndigenous} /></td>
                <th>Ethnicity</th>
                <td>{display(person.ethnicity)}</td>
                <th>Konsulta provider</th>
                <td><Check checked={person.hasKonsultaProvider} /></td>
              </tr>
            </>
          )}
        </tbody>
      </table>
    </section>
  );
}

function Choice({ label, checked }: { label: string; checked?: boolean }) {
  return (
    <span className="registration-choice">
      <Check checked={checked} />
      {label}
    </span>
  );
}

function PersonalSocialSection({ patient }: { patient: Patient }) {
  const history = patient.ancillaryHistory?.personalSocial;
  const oral = history?.oralHealth;
  const diet = history?.dietaryIntake;
  const smoking = history?.smoking;
  const alcohol = history?.alcohol;
  const substance = history?.substanceUse;
  const mental = history?.mentalHealthTrauma;

  return (
    <section className="registration-print-section">
      <h2>Personal and Social History</h2>
      <table className="registration-print-table registration-ancillary-table">
        <tbody>
          <tr>
            <th>Oral health</th>
            <td>
              Last dental visit: {formatDate(oral?.lastDentistVisit)}
              <div className="registration-choice-list">
                <Choice label="Oral prophylaxis" checked={oral?.procedures?.oralProphylaxis} />
                <Choice label="Caries control (SDF)" checked={oral?.procedures?.cariesControlSdf} />
                <Choice label="Fillings (resin / GI)" checked={oral?.procedures?.fillingsResinGi} />
                <Choice label="None" checked={oral?.procedures?.none} />
                {oral?.proceduresLast6Months && <span>Other: {oral.proceduresLast6Months}</span>}
              </div>
            </td>
            <th>Dietary intake</th>
            <td>
              <div className="registration-choice-list">
                <Choice label="High sugar" checked={diet?.highSugar} />
                <Choice label="High fat" checked={diet?.highFat} />
                <Choice label="High salt" checked={diet?.highSalt} />
                <Choice label="Low fiber" checked={diet?.lowFiber} />
                <Choice label="Balanced diet (Pinggang Pinoy)" checked={diet?.balancedDiet} />
              </div>
            </td>
          </tr>
          <tr>
            <th>Smoking / vaping</th>
            <td>
              <div className="registration-choice-list">
                <Choice label="Never" checked={smoking?.status === 'never'} />
                <Choice label="Secondhand exposure" checked={smoking?.status === 'secondhand'} />
                <Choice label="Quit before pregnancy" checked={smoking?.status === 'prior_pregnancy'} />
                <Choice label="Current smoker" checked={smoking?.status === 'current'} />
                <Choice label="Vape user" checked={smoking?.status === 'vape' || smoking?.vapeUser} />
              </div>
              {smoking?.status === 'prior_pregnancy' && <>Date stopped: {formatDate(smoking.dateStopped)}</>}
            </td>
            <th>Alcohol use</th>
            <td>
              <div className="registration-choice-list">
                <Choice label="Never" checked={alcohol?.status === 'never'} />
                <Choice label="Prior to pregnancy" checked={alcohol?.status === 'prior'} />
                <Choice label="Current" checked={alcohol?.status === 'current'} />
              </div>
              {alcohol?.details && <div>Details: {alcohol.details}</div>}
            </td>
          </tr>
          <tr>
            <th>Substance use</th>
            <td>
              <div className="registration-choice-list">
                <Choice label="Never" checked={substance?.status === 'never'} />
                <Choice label="History of use" checked={substance?.status === 'history'} />
                <Choice label="Current user" checked={substance?.status === 'current'} />
              </div>
              {(substance?.substance || substance?.mode || substance?.amount || substance?.frequency) && (
                <div>
                  {[
                    substance.substance && `Substance: ${substance.substance}`,
                    substance.mode && `Mode: ${substance.mode}`,
                    substance.amount && `Amount: ${substance.amount}`,
                    substance.frequency && `Frequency: ${substance.frequency}`,
                  ].filter(Boolean).join(' · ')}
                </div>
              )}
            </td>
            <th>Mental health / trauma</th>
            <td>
              <div className="registration-choice-list">
                <Choice label="History of IPV / gender-based violence" checked={mental?.historyIpv} />
                <Choice label="Current IPV" checked={mental?.currentIpv} />
                <Choice label="Psychological / mood disturbance" checked={mental?.historyPsychologicalDisturbance} />
              </div>
              {mental?.details && <div>Details: {mental.details}</div>}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

function FamilyHistorySection({ patient }: { patient: Patient }) {
  const history = patient.ancillaryHistory?.familyHistory;
  const infectious = history?.infectiousContacts;
  const conditions = history?.conditions;

  return (
    <section className="registration-print-section">
      <h2>Family History</h2>
      <table className="registration-print-table">
        <tbody>
          <tr>
            <th>Birth defects</th>
            <td>
              <Choice label="Family history" checked={history?.birthDefects} />
              {history?.birthDefectsDetails && <div>Details: {history.birthDefectsDetails}</div>}
            </td>
            <th>Infectious household contacts</th>
            <td>
              <div className="registration-choice-list">
                <Choice label="Tuberculosis (TB)" checked={infectious?.tb} />
                <Choice label="Leprosy" checked={infectious?.leprosy} />
                {infectious?.others && <span>Other: {infectious.others}</span>}
              </div>
            </td>
          </tr>
          <tr>
            <th>First-degree relatives</th>
            <td colSpan={3}>
              <div className="registration-choice-list">
                <Choice label="Hypertension" checked={conditions?.hypertension} />
                <Choice label="Stroke" checked={conditions?.stroke} />
                <Choice label="Heart disease" checked={conditions?.heartDisease} />
                <Choice label="High cholesterol" checked={conditions?.highCholesterol} />
                <Choice label="Heart attack (<55 M, <60 F)" checked={conditions?.earlyHeartAttack} />
                <Choice label="Diabetes" checked={conditions?.diabetes} />
                <Choice label="Mental / neurological / substance use" checked={conditions?.mentalNeurologicalSubstance} />
                <Choice label="Cancer" checked={conditions?.cancer} />
                {conditions?.cancerDetails && <span>Cancer: {conditions.cancerDetails}</span>}
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

function PastMedicalHistorySection({ patient }: { patient: Patient }) {
  const history = patient.ancillaryHistory?.pastMedicalHistory || {};
  const cells = pastMedicalConditions.map(({ key, label }) => {
    const condition: PastMedicalCondition | undefined = history[key];
    return { key, label: condition?.condition || label, condition };
  });
  const left = cells.slice(0, 10);
  const right = cells.slice(10);

  const renderCondition = (entry: typeof cells[number]) => (
    <div className="registration-medical-item" key={entry.key}>
      <Choice label={entry.label} checked={entry.condition?.hasCondition} />
      {entry.condition?.hasCondition && entry.condition.details && (
        <span className="registration-medical-details">{entry.condition.details}</span>
      )}
    </div>
  );

  return (
    <section className="registration-print-section">
      <h2>Past Medical History</h2>
      <table className="registration-print-table registration-medical-table">
        <tbody>
          {Array.from({ length: 10 }, (_, index) => (
            <tr key={index}>
              <td>{renderCondition(left[index])}</td>
              <td>{right[index] ? renderCondition(right[index]) : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function PatientRegistrationAncillaryPrintPage() {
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
    return <div className="p-6 text-sm text-muted-foreground">Loading patient forms...</div>;
  }

  if (patientQuery.isError || !patientQuery.data) {
    return (
      <div className="space-y-4 p-6">
        <p role="alert" className="text-sm text-destructive">
          {patientQuery.error instanceof Error ? patientQuery.error.message : 'Patient information is unavailable.'}
        </p>
        <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>
      </div>
    );
  }

  const patient = patientQuery.data;

  return (
    <main className="printable-page registration-ancillary-print">
      <div className="no-print mb-4 flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to={`/patients/${patient.id}/edit`}>Edit patient information</Link>
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print two-page form
          </Button>
        </div>
      </div>

      <article className="registration-print-page">
        <header className="registration-print-header">
          <p>ANTENATAL CARE RECORD</p>
          <h1>Patient Information</h1>
          <p>Patient No.: {display(patient.patientNumber)}</p>
        </header>
        <PersonTable title="Patient Information" person={patient.info} />
        <PersonTable title="Spouse / Partner Information" person={patient.spousePartner} spouse />
        <footer className="registration-print-footer">
          <span>Patient: {getFullName(patient.info)}</span>
          <span>Patient signature: ______________________________</span>
        </footer>
      </article>

      <article className="registration-print-page registration-print-page-ancillary">
        <header className="registration-print-header">
          <p>ANTENATAL CARE RECORD</p>
          <h1>Ancillary History</h1>
          <p>Patient: {getFullName(patient.info)} · Patient No.: {display(patient.patientNumber)}</p>
        </header>
        <PersonalSocialSection patient={patient} />
        <FamilyHistorySection patient={patient} />
        <PastMedicalHistorySection patient={patient} />
        <footer className="registration-print-footer">
          <span>Patient signature: ______________________________</span>
          <span>Healthcare worker: ______________________________</span>
        </footer>
      </article>
    </main>
  );
}
