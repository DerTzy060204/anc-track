// Healthcare Worker Dashboard

import { useQuery } from '@tanstack/react-query';
import { Users, Plus, Calendar, AlertTriangle, Clock, Search, Filter } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { patientService, visitService } from '../../services/api';
import { formatDate, formatShortDate, getVisitStatus, getWeeksPregnant } from '../../lib/utils';
import { ROUTES } from '../../constants';
import { Link } from 'react-router-dom';
import type { ANCVisit } from '../../types';

export function HealthcareWorkerDashboard() {
  const { data: patients } = useQuery({
    queryKey: ['hcw', 'patients'],
    queryFn: () => patientService.getAll({ pageSize: 100 }),
  });
  
  // Mock data for dashboard
  const todaysSchedule = [
    { id: '1', patientName: 'Maria Santos', aog: '10 wks', visit: 'V1', time: '09:00', status: 'scheduled' },
    { id: '2', patientName: 'Sofia Reyes', aog: '28 wks', visit: 'V4', time: '10:30', status: 'scheduled' },
    { id: '3', patientName: 'Ana Garcia', aog: '20 wks', visit: 'V2', time: '14:00', status: 'completed' },
  ];
  
  const overdueVisits = [
    { patientName: 'Ana Garcia', aog: '20 wks', visit: 'V3', dueDate: '2024-11-25', daysOverdue: 5 },
    { patientName: 'Patient 4', aog: '34 wks', visit: 'V5', dueDate: '2024-11-20', daysOverdue: 10 },
  ];
  
  const stats = [
    { label: 'Total Patients', value: patients?.total || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Today\'s Schedule', value: todaysSchedule.filter(s => s.status === 'scheduled').length, icon: Calendar, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Overdue Visits', value: overdueVisits.length, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
    { label: 'Completed Today', value: todaysSchedule.filter(s => s.status === 'completed').length, icon: Clock, color: 'text-purple-600', bg: 'bg-purple-100' },
  ];
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Healthcare Worker Dashboard</h1>
          <p className="text-muted-foreground">Patient registration and ANC visit management</p>
        </div>
        <Button asChild>
          <Link to={ROUTES.PATIENT_NEW}>
            <Plus className="mr-2 h-4 w-4" />
            Register New Patient
          </Link>
        </Button>
      </div>
      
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
      
      {/* Today's Schedule & Overdue Visits */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Today's Schedule */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Today's Schedule</CardTitle>
              <Badge variant="outline">{todaysSchedule.length} appointments</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {todaysSchedule.map((appointment) => (
                <div key={appointment.id} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-4">
                    <div className={`w-2 h-2 rounded-full ${appointment.status === 'completed' ? 'bg-green-500' : 'bg-blue-500'}`} />
                    <div>
                      <p className="font-medium">{appointment.patientName}</p>
                      <p className="text-sm text-muted-foreground">{appointment.aog} • {appointment.visit} • {appointment.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={appointment.status === 'completed' ? 'success' : 'outline'}>
                      {appointment.status}
                    </Badge>
                    <Button asChild variant="ghost" size="sm">
                      <Link to={`/patients/${appointment.id}/visits/${appointment.visit}/wizard`}>
                        {appointment.status === 'completed' ? 'View' : 'Start Visit'}
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
              {todaysSchedule.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No appointments scheduled for today
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        
        {/* Overdue Visits */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Overdue ANC Visits</CardTitle>
              <Badge variant="destructive">{overdueVisits.length} overdue</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient</TableHead>
                    <TableHead>AOG</TableHead>
                    <TableHead>Visit Due</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Days Overdue</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {overdueVisits.map((visit, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{visit.patientName}</TableCell>
                      <TableCell>{visit.aog}</TableCell>
                      <TableCell>{visit.visit}</TableCell>
                      <TableCell>{formatShortDate(visit.dueDate)}</TableCell>
                      <TableCell>
                        <Badge variant="destructive">{visit.daysOverdue} days</Badge>
                      </TableCell>
                      <TableCell>
                        <Button asChild variant="ghost" size="sm">
                          <Link to={`/patients/${i}/visits/${visit.visit}/wizard`}>Start Visit</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {overdueVisits.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No overdue visits
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Button asChild variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
              <Link to={ROUTES.PATIENT_NEW}>
                <Users className="h-8 w-8" />
                <span>Register Patient</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
              <Link to="/patients?filter=overdue">
                <Calendar className="h-8 w-8" />
                <span>View Overdue</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
              <Link to="/patients?filter=high-risk">
                <AlertTriangle className="h-8 w-8" />
                <span>High Risk Patients</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
              <Link to="/reports">
                <Search className="h-8 w-8" />
                <span>Generate Reports</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}