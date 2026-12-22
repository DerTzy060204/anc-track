import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CalendarPlus } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { DatePickerInput } from '../../components/ui/date-picker';
import { patientService, visitService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import type { VisitNumber } from '../../types';

const VISIT_NUMBERS: VisitNumber[] = [1, 2, 3, 4, 5, 6, 7, 8];

function todayInputValue() {
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

function suggestedAog(lmp: string | undefined, visits: Array<{ dateOfConsult: string; aogByLmp: number }>) {
  const now = new Date();
  if (lmp) {
    const lmpDate = new Date(lmp);
    if (!Number.isNaN(lmpDate.getTime())) {
      return Math.max(0, (now.getTime() - lmpDate.getTime()) / (7 * 24 * 60 * 60 * 1000));
    }
  }

  const latestVisit = [...visits].sort(
    (left, right) => new Date(right.dateOfConsult).getTime() - new Date(left.dateOfConsult).getTime(),
  )[0];
  if (!latestVisit) return undefined;

  const elapsedDays = Math.max(
    0,
    (now.getTime() - new Date(latestVisit.dateOfConsult).getTime()) / (24 * 60 * 60 * 1000),
  );
  return latestVisit.aogByLmp + elapsedDays / 7;
}

export function NewVisitPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [consultDate, setConsultDate] = useState(todayInputValue);
  const [aogInput, setAogInput] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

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
    return <div className="p-6 text-sm text-muted-foreground">Preparing a new ANC visit...</div>;
  }

  if (patientQuery.isError || visitsQuery.isError || !patientQuery.data || !visitsQuery.data) {
    const error = patientQuery.error || visitsQuery.error;
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unable to start an ANC visit</CardTitle>
          <CardDescription>
            {error instanceof Error ? error.message : 'Patient or visit information is unavailable.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link to={patientId ? `/patients/${patientId}` : '/patients'}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to patient
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const patient = patientQuery.data;
  const visits = visitsQuery.data;
  const nextVisitNumber = VISIT_NUMBERS.find(
    (number) => !visits.some((visit) => visit.visitNumber === number),
  );
  const lmp = patient.obGyneHistory?.menstrual?.lmp;
  const suggested = suggestedAog(lmp, visits);
  const aogValue = aogInput ?? (suggested === undefined ? '' : suggested.toFixed(1));
  const aog = aogValue === '' ? Number.NaN : Number(aogValue);
  const canCreate = !!nextVisitNumber &&
    !!user &&
    !!consultDate &&
    Number.isFinite(aog) &&
    aog >= 0 &&
    aog <= 45 &&
    !isCreating;

  const createVisit = async () => {
    if (!nextVisitNumber || !user || !canCreate) return;
    setIsCreating(true);
    try {
      const response = await visitService.create({
        patientId: patient.id,
        visitNumber: nextVisitNumber,
        dateOfConsult: new Date(`${consultDate}T12:00:00`).toISOString(),
        aogByLmp: aog,
        recordedBy: user.id,
        recordedByName: user.name,
        status: 'draft',
      });
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Unable to create the ANC visit.');
      }
      await queryClient.invalidateQueries({ queryKey: ['patient', 'visits', patient.id] });
      navigate(`/patients/${patient.id}/visits/${response.data.id}/wizard`);
    } catch (error) {
      toast({
        title: 'Unable to start the visit',
        description: error instanceof Error ? error.message : 'An unexpected error occurred.',
        variant: 'destructive',
      });
      setIsCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to={`/patients/${patient.id}`}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to patient
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarPlus className="h-5 w-5" />
            Start a new ANC visit
          </CardTitle>
          <CardDescription>
            {patient.info.firstName} {patient.info.surname} · {patient.patientNumber}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {nextVisitNumber ? (
            <>
              <p className="text-sm text-muted-foreground">This will create Visit {nextVisitNumber} as a draft and open the visit wizard.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <DatePickerInput
                  label="Consult date"
                  value={consultDate}
                  onChange={setConsultDate}
                  required
                />
                <Input
                  label="AOG by LMP (weeks)"
                  type="number"
                  min="0"
                  max="45"
                  step="0.1"
                  value={aogValue}
                  onChange={(event) => setAogInput(event.target.value)}
                  required
                />
              </div>
              {!lmp && !visits.length && (
                <p className="text-sm text-muted-foreground">
                  No LMP or previous visit is recorded. Enter the clinically confirmed AOG to continue.
                </p>
              )}
              <Button onClick={() => void createVisit()} disabled={!canCreate} loading={isCreating}>
                <CalendarPlus className="mr-2 h-4 w-4" />
                Continue to visit wizard
              </Button>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">All eight ANC visit slots are already in use.</p>
              <Button asChild variant="outline">
                <Link to={`/patients/${patient.id}`}>Return to patient record</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
