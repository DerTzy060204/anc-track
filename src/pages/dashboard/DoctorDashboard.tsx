// Doctor Dashboard

import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Users, ClipboardCheck, Bell } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { patientService, visitService } from '../../services/api';
import { formatShortDate, getFullName } from '../../lib/utils';
import { Link } from 'react-router-dom';
import type { ANCVisit } from '../../types';

export function DoctorDashboard() {
  const { data: patients, isLoading: isLoadingPatients, isError: hasPatientError } = useQuery({
    queryKey: ['doctor', 'patients'],
    queryFn: () => patientService.getAll({ pageSize: 100 }),
  });

  const { data: visitResponse, isLoading: isLoadingVisits, isError: hasVisitError } = useQuery({
    queryKey: ['doctor', 'visits'],
    queryFn: () => visitService.getAll(),
  });

  const patientList = patients?.data ?? [];
  const visits = visitResponse?.data ?? [];
  const patientById = new Map(patientList.map((patient) => [patient.id, patient]));
  const alerts = visits.flatMap((visit) => {
    const patient = patientById.get(visit.patientId);
    if (!patient || visit.status === 'endorsed') return [];

    const hasWarningSigns = visit.obWarningSigns?.anyPresent === true;
    const isHighRisk = visit.diagnosis?.riskClassification === 'high_risk';
    const systolic = visit.vitalSigns?.bpSystolic;
    const diastolic = visit.vitalSigns?.bpDiastolic;
    const hasElevatedBloodPressure = (systolic !== undefined && systolic >= 140) ||
      (diastolic !== undefined && diastolic >= 90);
    if (!hasWarningSigns && !isHighRisk && !hasElevatedBloodPressure) return [];
    const warningSigns = visit.obWarningSigns;
    const hasCriticalWarningSign = warningSigns?.convulsionSeizure ||
      warningSigns?.lossOfConsciousness ||
      warningSigns?.vaginalBleedingSpotting ||
      warningSigns?.passageOfClots ||
      warningSigns?.fastDifficultBreathing ||
      warningSigns?.shortnessOfBreathChestPain;
    const isCritical = hasCriticalWarningSign ||
      (systolic !== undefined && systolic >= 160) ||
      (diastolic !== undefined && diastolic >= 110);

    const message = [
      hasWarningSigns ? 'Reported obstetric warning signs' : '',
      hasElevatedBloodPressure ? `Elevated BP (${systolic}/${diastolic})` : '',
      isHighRisk ? 'High-risk classification' : '',
    ].filter(Boolean).join(' • ');

    return [{
      patient,
      visit,
      message,
      severity: isCritical ? 'critical' as const : 'warning' as const,
    }];
  });

  const pendingEndorsements = visits.filter(
    (visit) => visit.status === 'completed' && !visit.endorsedByDoctor
  );
  const latestVisitByPatient = new Map<string, ANCVisit>();
  [...visits]
    .sort((a, b) => new Date(b.dateOfConsult).getTime() - new Date(a.dateOfConsult).getTime())
    .forEach((visit) => {
      if (!latestVisitByPatient.has(visit.patientId)) latestVisitByPatient.set(visit.patientId, visit);
    });
  const recentVisits = [...latestVisitByPatient.values()]
    .filter((visit) => patientById.has(visit.patientId))
    .slice(0, 5);

  const highRiskCount = alerts.filter(a => a.severity === 'critical' || a.severity === 'warning').length;

  const stats = [
    { label: 'Patients with Visits', value: latestVisitByPatient.size, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'High Risk Alerts', value: highRiskCount, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
    { label: 'Pending Endorsements', value: pendingEndorsements.length, icon: ClipboardCheck, color: 'text-yellow-600', bg: 'bg-yellow-100' },
    { label: 'Critical Alerts', value: alerts.filter(a => a.severity === 'critical').length, icon: Bell, color: 'text-red-600', bg: 'bg-red-100' },
  ];
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Doctor Dashboard</h1>
          <p className="text-muted-foreground">Clinical oversight and patient management</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Bell className="mr-2 h-4 w-4" />
            Alerts ({highRiskCount})
          </Button>
        </div>
      </div>

      {(hasPatientError || hasVisitError) && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Could not load dashboard records. Refresh the page to try again.
        </p>
      )}
      
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color} ${stat.bg} p-2 rounded-full`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {/* Alert Queue */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Alert Queue</CardTitle>
            <Badge variant={alerts.some(a => a.severity === 'critical') ? 'destructive' : 'warning'}>
              {alerts.length} Active
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {alerts.slice(0, 5).map((alert) => (
              <div
                key={alert.visit.id}
                className={`flex items-start gap-4 p-4 rounded-lg border ${
                  alert.severity === 'critical' ? 'border-red-200 bg-red-50' :
                  alert.severity === 'warning' ? 'border-yellow-200 bg-yellow-50' :
                  'border-blue-200 bg-blue-50'
                }`}
              >
                <div className={`flex-shrink-0 w-2 h-2 mt-2 rounded-full ${
                  alert.severity === 'critical' ? 'bg-red-500' :
                  alert.severity === 'warning' ? 'bg-yellow-500' :
                  'bg-blue-500'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{getFullName(alert.patient.info)}</span>
                    <Badge variant={alert.severity === 'critical' ? 'destructive' : alert.severity === 'warning' ? 'warning' : 'info'}>
                      {alert.severity.toUpperCase()}
                    </Badge>
                    <span className="text-sm text-muted-foreground ml-auto">{formatShortDate(alert.visit.dateOfConsult)}</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">Visit {alert.visit.visitNumber}</Badge>
                    <Button asChild variant="ghost" size="sm">
                      <Link to={`/patients/${alert.visit.patientId}/visits/${alert.visit.id}`}>Review</Link>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            {alerts.length === 0 && (
              <p className="py-4 text-sm text-muted-foreground">No visits currently require clinical review.</p>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Today's Patients & Pending Endorsements */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Today's Patients */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Visits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>Visit</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentVisits.map((visit) => {
                    const patient = patientById.get(visit.patientId);
                    if (!patient) return null;
                    const isHighRisk = visit.diagnosis?.riskClassification === 'high_risk';
                    return (
                      <TableRow key={visit.id}>
                        <TableCell className="font-medium">{getFullName(patient.info)}</TableCell>
                        <TableCell>V{visit.visitNumber}</TableCell>
                        <TableCell>{formatShortDate(visit.dateOfConsult)}</TableCell>
                        <TableCell>
                          <Badge variant={isHighRisk ? 'destructive' : visit.status === 'endorsed' ? 'success' : 'outline'}>
                            {isHighRisk ? 'High Risk' : visit.status.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button asChild variant="ghost" size="sm">
                            <Link to={`/patients/${visit.patientId}/visits/${visit.id}`}>View</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {!isLoadingPatients && !isLoadingVisits && recentVisits.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                        No visits found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
        
        {/* Pending Endorsements */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Pending Endorsements</CardTitle>
              <Badge variant="warning">{pendingEndorsements.length}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pendingEndorsements.slice(0, 5).map((visit) => {
                const patient = patientById.get(visit.patientId);
                if (!patient) return null;
                return (
                  <div key={visit.id} className="flex items-center justify-between gap-4 rounded-lg border p-3">
                    <div>
                      <p className="font-medium">{getFullName(patient.info)}</p>
                      <p className="text-sm text-muted-foreground">
                        Visit {visit.visitNumber} • {formatShortDate(visit.dateOfConsult)}
                      </p>
                    </div>
                    <Button asChild size="sm">
                      <Link to={`/patients/${visit.patientId}/visits/${visit.id}`}>Endorse</Link>
                    </Button>
                  </div>
                );
              })}
              {pendingEndorsements.length === 0 && (
                <p className="py-4 text-sm text-muted-foreground">No completed visits are awaiting endorsement.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}