// Lab Staff Dashboard

import { useQuery } from '@tanstack/react-query';
import { FlaskConical, CheckCircle, Clock, AlertTriangle, Search, Filter, FileText } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { patientService, labService } from '../../services/api';
import { formatDate, formatShortDate } from '../../lib/utils';
import { ROUTES } from '../../constants';
import { Link } from 'react-router-dom';
import type { LabResult } from '../../types';

export function LabStaffDashboard() {
  // Mock pending lab requests
  const pendingLabs = [
    { id: '1', patientName: 'Maria Santos', patientId: 'p1', visit: 'V1', tests: ['CBC', 'Blood Typing', 'Hep B', 'RPR', 'HIV', 'Urinalysis'], requestedDate: '2024-10-15', priority: 'routine' },
    { id: '2', patientName: 'Sofia Reyes', patientId: 'p3', visit: 'V3', tests: ['75g OGTT', 'CBC', 'Urinalysis', 'HIV'], requestedDate: '2024-11-02', priority: 'routine' },
    { id: '3', patientName: 'Ana Garcia', patientId: 'p2', visit: 'V2', tests: ['CBC', 'Urinalysis', 'Liver Function'], requestedDate: '2024-11-15', priority: 'urgent' },
  ];
  
  const completedToday = 3;
  const pendingCount = pendingLabs.length;
  const urgentCount = pendingLabs.filter(l => l.priority === 'urgent').length;
  
  const stats = [
    { label: 'Pending Results', value: pendingCount, icon: FlaskConical, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Urgent', value: urgentCount, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
    { label: 'Completed Today', value: completedToday, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Total This Month', value: 47, icon: FileText, color: 'text-purple-600', bg: 'bg-purple-100' },
  ];
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Laboratory Dashboard</h1>
          <p className="text-muted-foreground">Lab results entry and management (Annex B)</p>
        </div>
        <Button variant="outline">
          <FileText className="mr-2 h-4 w-4" />
          Generate Lab Report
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
      
      {/* Pending Lab Requests */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Pending Lab Requests</CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant={urgentCount > 0 ? 'destructive' : 'success'}>
                {urgentCount > 0 ? `${urgentCount} Urgent` : 'All Routine'}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {pendingLabs.map((lab) => (
              <div key={lab.id} className={`flex items-start justify-between p-4 rounded-lg border ${lab.priority === 'urgent' ? 'border-red-200 bg-red-50' : 'border-gray-200'}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{lab.patientName}</span>
                    <Badge variant={lab.priority === 'urgent' ? 'destructive' : 'outline'}>{lab.priority.toUpperCase()}</Badge>
                    <Badge variant="secondary">{lab.visit}</Badge>
                    <span className="text-sm text-muted-foreground ml-auto">Requested: {formatShortDate(lab.requestedDate)}</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    Tests: {lab.tests.join(', ')}
                  </p>
                </div>
                <Button asChild size="sm">
                  <Link to={`/patients/${lab.patientId}/annex-b`}>Enter Results</Link>
                </Button>
              </div>
            ))}
            {pendingLabs.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No pending lab requests
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Quick Lab Entry */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Lab Entry</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'CBC', icon: FlaskConical },
              { label: 'Blood Typing', icon: FlaskConical },
              { label: 'Urinalysis', icon: FlaskConical },
              { label: '75g OGTT', icon: FlaskConical },
              { label: 'HIV/RPR/Hep B', icon: FlaskConical },
              { label: 'Ultrasound', icon: FlaskConical },
            ].map((item, i) => (
              <Button key={i} asChild variant="outline" className="h-20 flex flex-col items-center justify-center gap-2">
                <Link to="/annex-b-quick-entry">
                  <item.icon className="h-6 w-6" />
                  <span className="text-sm">{item.label}</span>
                </Link>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}