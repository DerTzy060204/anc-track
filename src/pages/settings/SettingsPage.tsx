// Settings Page

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Settings, Users, FileText, Shield, Database, Bell, Palette, Globe } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Separator } from '../../components/ui/separator';
import { Input } from '../../components/ui/input';
import { SelectField } from '../../components/ui/select';
import { Checkbox } from '../../components/ui/checkbox';
import { Label } from '../../components/ui/label';
import { ROUTES } from '../../constants';
import { useAuthStore } from '../../store/authStore';

export function SettingsPage() {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('general');
  
  const settingsTabs = [
    { id: 'general', label: 'General', icon: Settings },
    { id: 'facility', label: 'Facility', icon: Globe },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'backup', label: 'Backup & Restore', icon: Database },
  ];
  
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">System Settings</h1>
        <p className="text-muted-foreground">Configure system-wide settings and preferences</p>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
          {settingsTabs.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-2">
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        
        {/* General Settings */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Basic system configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Facility Name" defaultValue="Rural Health Unit" />
                <Input label="Facility Code" defaultValue="RHU-001" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Default Language"
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'fil', label: 'Filipino' },
                  ]}
                  defaultValue="en"
                />
                <SelectField
                  label="Timezone"
                  options={[
                    { value: 'Asia/Manila', label: 'Asia/Manila (PHT)' },
                    { value: 'UTC', label: 'UTC' },
                  ]}
                  defaultValue="Asia/Manila"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Session Timeout (minutes)" type="number" defaultValue="30" />
                <Input label="Auto-save Interval (seconds)" type="number" defaultValue="30" />
              </div>
              <Separator />
              <Button>Save General Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Facility Settings */}
        <TabsContent value="facility">
          <Card>
            <CardHeader>
              <CardTitle>Facility Information</CardTitle>
              <CardDescription>Health facility details for reports and referrals</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Facility Name" defaultValue="Rural Health Unit" />
                <Input label="License Number" defaultValue="DOH-2024-001" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Address" defaultValue="123 Main St., Poblacion" />
                <Input label="City/Municipality" defaultValue="Manila" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Province" defaultValue="Metro Manila" />
                <Input label="ZIP Code" defaultValue="1000" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Contact Number" defaultValue="02-8123-4567" />
                <Input label="Email" defaultValue="rhu@doh.gov.ph" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Facility Level"
                  options={[
                    { value: 'level1', label: 'Level 1 (Primary)' },
                    { value: 'level2', label: 'Level 2 (Secondary)' },
                    { value: 'level3', label: 'Level 3 (Tertiary)' },
                  ]}
                  defaultValue="level1"
                />
                <SelectField
                  label="PhilHealth Accreditation"
                  options={[
                    { value: 'accredited', label: 'Accredited' },
                    { value: 'pending', label: 'Pending' },
                    { value: 'not_accredited', label: 'Not Accredited' },
                  ]}
                  defaultValue="accredited"
                />
              </div>
              <Separator />
              <Button>Save Facility Information</Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Notifications */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>Configure system notifications and alerts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Email Notifications</h4>
                <div className="space-y-2 ml-4">
                  <Checkbox label="New patient registration" defaultChecked />
                  <Checkbox label="High-risk patient alerts" defaultChecked />
                  <Checkbox label="Overdue visit reminders" defaultChecked />
                  <Checkbox label="Lab result notifications" defaultChecked />
                  <Checkbox label="Weekly summary reports" />
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">SMS Notifications</h4>
                <div className="space-y-2 ml-4">
                  <Checkbox label="Appointment reminders" defaultChecked />
                  <Checkbox label="Lab result alerts" defaultChecked />
                  <Checkbox label="Emergency referrals" defaultChecked />
                </div>
              </div>
              
              <Separator />
              
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="SMS Gateway API Key" type="password" placeholder="Enter API key" />
                <Input label="SMS Sender ID" placeholder="ANC-Track" />
              </div>
              
              <Button>Save Notification Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Appearance */}
        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize the look and feel</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Theme"
                  options={[
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' },
                    { value: 'system', label: 'System' },
                  ]}
                  defaultValue="system"
                />
                <SelectField
                  label="Primary Color"
                  options={[
                    { value: 'green', label: 'Green (Default)' },
                    { value: 'blue', label: 'Blue' },
                    { value: 'purple', label: 'Purple' },
                    { value: 'teal', label: 'Teal' },
                  ]}
                  defaultValue="green"
                />
              </div>
              <div className="space-y-4">
                <h4 className="font-medium">Display Options</h4>
                <div className="space-y-2 ml-4">
                  <Checkbox label="Compact mode" />
                  <Checkbox label="Show animations" defaultChecked />
                  <Checkbox label="High contrast mode" />
                </div>
              </div>
              <Button>Save Appearance Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Security */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>Authentication and access control</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Password Policy</h4>
                <div className="grid gap-4 sm:grid-cols-2 ml-4">
                  <Input label="Minimum Length" type="number" defaultValue="8" />
                  <Input label="Max Age (days)" type="number" defaultValue="90" />
                  <Checkbox label="Require uppercase" defaultChecked />
                  <Checkbox label="Require numbers" defaultChecked />
                  <Checkbox label="Require special characters" defaultChecked />
                  <Checkbox label="Prevent reuse (last 5)" defaultChecked />
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Session Management</h4>
                <div className="grid gap-4 sm:grid-cols-2 ml-4">
                  <Input label="Session Timeout (min)" type="number" defaultValue="30" />
                  <Input label="Max Concurrent Sessions" type="number" defaultValue="3" />
                  <Checkbox label="Force logout on password change" defaultChecked />
                  <Checkbox label="Log all access attempts" defaultChecked />
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Two-Factor Authentication</h4>
                <div className="space-y-2 ml-4">
                  <Checkbox label="Enable 2FA for admins" defaultChecked />
                  <Checkbox label="Enable 2FA for doctors" />
                  <Checkbox label="Enable 2FA for all staff" />
                </div>
              </div>
              
              <Button>Save Security Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Backup */}
        <TabsContent value="backup">
          <Card>
            <CardHeader>
              <CardTitle>Backup & Restore</CardTitle>
              <CardDescription>Data backup and disaster recovery</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium">Automatic Backups</h4>
                <div className="grid gap-4 sm:grid-cols-2 ml-4">
                  <Checkbox label="Enable daily backups" defaultChecked />
                  <Checkbox label="Enable weekly full backups" defaultChecked />
                  <SelectField
                    label="Retention Period"
                    options={[
                      { value: '30', label: '30 days' },
                      { value: '90', label: '90 days' },
                      { value: '365', label: '1 year' },
                    ]}
                    defaultValue="90"
                  />
                  <Input label="Backup Time" type="time" defaultValue="02:00" />
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Manual Backup</h4>
                <div className="flex gap-4">
                  <Button>
                    <Download className="mr-2 h-4 w-4" />
                    Create Backup Now
                  </Button>
                  <Button variant="outline">
                    <Upload className="mr-2 h-4 w-4" />
                    Restore from Backup
                  </Button>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Export Data</h4>
                <div className="flex gap-4 flex-wrap">
                  <Button variant="outline">
                    <FileText className="mr-2 h-4 w-4" />
                    Export Patients (CSV)
                  </Button>
                  <Button variant="outline">
                    <FileText className="mr-2 h-4 w-4" />
                    Export Visits (CSV)
                  </Button>
                  <Button variant="outline">
                    <FileText className="mr-2 h-4 w-4" />
                    Export Audit Logs (CSV)
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Need Upload icon
import { Download, Upload } from 'lucide-react';