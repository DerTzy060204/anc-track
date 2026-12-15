// Patient Dashboard

import { useQuery } from '@tanstack/react-query';
import { Calendar, Heart, Baby, Shield } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Progress } from '../../components/ui/progress';
import { serverApi } from '../../services/serverApi';
import { formatShortDate, getWeeksPregnant, calculateEDD } from '../../lib/utils';
import { ROUTES } from '../../constants';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import type { ANCVisit, LabResult } from '../../types';

interface PatientPortalRecord {
  id: string;
  patientNumber: string;
  info: {
    firstName: string;
    surname: string;
    birthday: string;
    lmp?: string;
    philHealthId?: string;
  };
  visits: Pick<ANCVisit, 'id' | 'visitNumber' | 'status' | 'dateOfConsult' | 'aogByLmp'>[];
  labResults: Pick<LabResult, 'id' | 'testName' | 'value' | 'unit' | 'dateDone' | 'isAbnormal'>[];
  birthPlan: { id: string } | null;
}

export function PatientDashboard() {
  const { user } = useAuthStore();
  
  const { data: patient, isLoading, isError } = useQuery({
    queryKey: ['patient', 'me'],
    queryFn: async () => {
      const response = await serverApi.request<{ data: PatientPortalRecord }>('/patients/me');
      return response.data;
    },
    enabled: !!user,
  });

  if (isLoading) {
    return <div className="py-12 text-center text-muted-foreground">Loading your patient record...</div>;
  }

  if (isError) {
    return <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">Unable to load your patient record. Please try again later.</p>;
  }
  
  if (!patient) {
    return (
      <div className="text-center py-12">
        <Baby className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-semibold">Welcome to ANC-Track</h2>
        <p className="text-muted-foreground mt-2">Your patient profile is being set up. Please contact your healthcare provider.</p>
      </div>
    );
  }
  
  const visits = { data: patient.visits };
  const labs = patient.labResults;
  const birthPlan = patient.birthPlan;
  const currentAOG = patient.info.lmp ? getWeeksPregnant(patient.info.lmp) : 0;
  const edd = patient.info.lmp ? calculateEDD(patient.info.lmp) : '';
  const weeksUntilEDD = edd
    ? Math.max(0, Math.floor((new Date(edd).getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 7)))
    : null;
  
  // Determine next visit
  const completedVisits = visits?.data.filter(v => v.status === 'completed').length || 0;
  const nextVisitNumber = Math.min(completedVisits + 1, 8);
  const nextVisitTarget = {
    1: { min: 0, max: 12, label: 'V1 ≤12 wks' },
    2: { min: 18, max: 22, label: 'V2 20 wks' },
    3: { min: 24, max: 28, label: 'V3 26 wks' },
    4: { min: 28, max: 32, label: 'V4 30 wks' },
    5: { min: 32, max: 36, label: 'V5 34 wks' },
    6: { min: 34, max: 38, label: 'V6 36 wks' },
    7: { min: 36, max: 40, label: 'V7 38 wks' },
    8: { min: 38, max: 42, label: 'V8 40 wks' },
  }[nextVisitNumber];
  
  const pregnancyProgress = Math.min(100, Math.max(0, (currentAOG / 40) * 100));
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Pregnancy Journey</h1>
          <p className="text-muted-foreground">{patient.info.firstName} {patient.info.surname} • {patient.patientNumber}</p>
        </div>
        <Badge variant="outline" className="text-lg px-3 py-1">
          {currentAOG} weeks pregnant
        </Badge>
      </div>
      
      {/* Pregnancy Progress Card */}
      <Card className="bg-gradient-to-r from-primary-50 to-medical-50 border-primary-200">
        <CardContent className="pt-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-primary-700">Pregnancy Progress</span>
                <span className="text-sm font-semibold text-primary-900">{Math.round(pregnancyProgress)}%</span>
              </div>
              <Progress value={pregnancyProgress} className="h-3" />
              <div className="flex justify-between text-xs text-primary-600 mt-1">
                <span>Conception</span>
                <span>Due Date</span>
              </div>
            </div>
            <div className="text-center p-4 bg-white/50 rounded-lg">
              <div className="text-3xl font-bold text-primary-700">{currentAOG}</div>
              <div className="text-sm text-primary-600">Weeks Pregnant</div>
              <div className="text-xs text-primary-500 mt-1">{weeksUntilEDD === null ? 'Due date unavailable' : `${weeksUntilEDD} weeks to go`}</div>
            </div>
          </div>
          
          <div className="mt-6 grid gap-4 md:grid-cols-3 text-center">
            <div className="p-4 bg-white/50 rounded-lg">
              <Calendar className="h-6 w-6 text-primary-600 mx-auto mb-2" />
              <div className="text-sm text-primary-700">Due Date</div>
              <div className="font-semibold text-primary-900">{edd ? formatShortDate(edd) : 'Not available'}</div>
            </div>
            <div className="p-4 bg-white/50 rounded-lg">
              <Heart className="h-6 w-6 text-primary-600 mx-auto mb-2" />
              <div className="text-sm text-primary-700">Next Visit</div>
              <div className="font-semibold text-primary-900">{nextVisitTarget?.label || 'Complete'}</div>
            </div>
            <div className="p-4 bg-white/50 rounded-lg">
              <Shield className="h-6 w-6 text-primary-600 mx-auto mb-2" />
              <div className="text-sm text-primary-700">PhilHealth</div>
              <div className="font-semibold text-primary-900">{patient.info.philHealthId || 'Not registered'}</div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Visit Timeline */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>ANC Visit Timeline</CardTitle>
            <Badge variant="outline">{visits?.data.length || 0} of 8 visits</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((visitNum) => {
              const visit = visits?.data.find(v => v.visitNumber === visitNum);
              const target = {
                1: { min: 0, max: 12 },
                2: { min: 18, max: 22 },
                3: { min: 24, max: 28 },
                4: { min: 28, max: 32 },
                5: { min: 32, max: 36 },
                6: { min: 34, max: 38 },
                7: { min: 36, max: 40 },
                8: { min: 38, max: 42 },
              }[visitNum];
              
              const isCompleted = !!visit;
              const isCurrent = !isCompleted && visitNum === nextVisitNumber;
              const isOverdue = !isCompleted && visitNum < nextVisitNumber;
              
              return (
                <div key={visitNum} className={`flex items-center gap-4 p-3 rounded-lg ${isCompleted ? 'bg-green-50 border-green-200' : isCurrent ? 'bg-blue-50 border-blue-200' : isOverdue ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'} border`}>
                  <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-medium ${isCompleted ? 'bg-green-100 text-green-700' : isCurrent ? 'bg-blue-100 text-blue-700' : isOverdue ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'}`}>
                    {isCompleted ? '✓' : visitNum}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Visit {visitNum}</span>
                      {isCompleted && <Badge variant="success">Completed</Badge>}
                      {isCurrent && <Badge variant="info">Next</Badge>}
                      {isOverdue && <Badge variant="destructive">Overdue</Badge>}
                      {!isCompleted && !isCurrent && !isOverdue && <Badge variant="outline">Pending</Badge>}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Target: {target?.min}-{target?.max} weeks AOG
                      {visit && ` • Done: ${formatShortDate(visit.dateOfConsult)} • AOG: ${visit.aogByLmp} wks`}
                    </div>
                  </div>
                  {visit && (
                    <Button asChild variant="ghost" size="sm">
                      <Link to={`/patients/${patient.id}/visits/${visit.id}`}>View Details</Link>
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
      
      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>My Birth Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {birthPlan ? 'Birth plan created' : 'Birth plan not yet created'}
              </p>
              <div className="flex items-center gap-2">
                <Badge variant={birthPlan ? 'success' : 'outline'}>{birthPlan ? 'Complete' : 'Incomplete'}</Badge>
              </div>
            </div>
            <Button asChild className="mt-4 w-full">
              <Link to={ROUTES.BIRTH_PLAN}>{birthPlan ? 'View / Edit' : 'Create Birth Plan'}</Link>
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>My Lab Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {labs?.length || 0} lab results available
              </p>
              {labs && labs.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {labs.slice(0, 5).map((lab) => (
                    <Badge key={lab.id} variant="outline">{lab.testName}</Badge>
                  ))}
                  {labs.length > 5 && <Badge variant="secondary">+{labs.length - 5} more</Badge>}
                </div>
              )}
            </div>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link to={`/patients/${patient.id}/annex-b`}>View All Results</Link>
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Health Education</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Tips for your current trimester</p>
              <div className="space-y-2">
                <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm text-green-800"><strong>Nutrition:</strong> Eat iron-rich foods (malunggay, liver, eggs) with vitamin C for better absorption.</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-800"><strong>Supplements:</strong> Take your daily iron + folic acid and calcium as prescribed.</p>
                </div>
              </div>
            </div>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link to="/education">View All Tips</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}