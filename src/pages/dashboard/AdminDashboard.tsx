// Admin Dashboard

import { useQuery } from '@tanstack/react-query';
import { Users, FileText, AlertTriangle, TrendingUp, Activity, Settings, Download, Search, Filter, Plus } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { patientService, userService, auditService } from '../../services/api';
import { formatDate, formatShortDate } from '../../lib/utils';
import { ROUTES } from '../../constants';
import { Link } from 'react-router-dom';

export function AdminDashboard() {
  const { data: patients } = useQuery({
    queryKey: ['admin', 'patients'],
    queryFn: () => patientService.getAll({ pageSize: 100 }),
  });
  
  const { data: users } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => userService.getAll({ pageSize: 100 }),
  });
  
  const { data: recentLogs } = useQuery({
    queryKey: ['admin', 'audit-logs'],
    queryFn: () => auditService.getAll({ pageSize: 10 }),
  });
  
  const totalPatients = patients?.total || 0;
  const totalUsers = users?.total || 0;
  const activeUsers = users?.data.filter(u => u.isActive).length || 0;
  const highRiskPatients = patients?.data.filter(p => {
    // This would check visit data for high risk classification
    return false; // Placeholder
  }).length || 0;
  
  const stats = [
    { label: 'Total Patients', value: totalPatients, icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Total Users', value: totalUsers, icon: Users, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Active Users', value: activeUsers, icon: Activity, color: 'text-purple-600', bg: 'bg-purple-100' },
    { label: 'High Risk Patients', value: highRiskPatients, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
  ];
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-muted-foreground">System overview and administration</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to={ROUTES.AUDIT_LOGS}>
              <Download className="mr-2 h-4 w-4" />
              Export Audit Logs
            </Link>
          </Button>
          <Button asChild>
            <Link to={ROUTES.USER_MANAGEMENT}>
              <Plus className="mr-2 h-4 w-4" />
              Add User
            </Link>
          </Button>
        </div>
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
      
      {/* Recent Audit Logs */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link to={ROUTES.AUDIT_LOGS}>View All</Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentLogs?.data.slice(0, 5).map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm">{formatShortDate(log.timestamp)}</TableCell>
                    <TableCell className="text-sm">{log.userName}</TableCell>
                    <TableCell>
                      <Badge variant={log.action === 'create' ? 'success' : log.action === 'delete' ? 'destructive' : log.action === 'update' ? 'warning' : 'default'}>
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{log.resourceType}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                      {log.fieldName ? `${log.fieldName} changed` : `${log.action} ${log.resourceType}`}
                    </TableCell>
                  </TableRow>
                ))}
                {(!recentLogs?.data.length) && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No recent activity
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Settings className="h-8 w-8 text-primary-600" />
              <div>
                <h3 className="font-semibold">System Settings</h3>
                <p className="text-sm text-muted-foreground">Configure system parameters</p>
              </div>
            </div>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link to={ROUTES.SETTINGS}>Manage Settings</Link>
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Users className="h-8 w-8 text-green-600" />
              <div>
                <h3 className="font-semibold">User Management</h3>
                <p className="text-sm text-muted-foreground">Manage users and roles</p>
              </div>
            </div>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link to={ROUTES.USER_MANAGEMENT}>Manage Users</Link>
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <FileText className="h-8 w-8 text-purple-600" />
              <div>
                <h3 className="font-semibold">Screening Rules</h3>
                <p className="text-sm text-muted-foreground">Configure targeted screening rules</p>
              </div>
            </div>
            <Button asChild variant="outline" className="mt-4 w-full">
              <Link to={ROUTES.SCREENING_RULES}>Manage Rules</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}