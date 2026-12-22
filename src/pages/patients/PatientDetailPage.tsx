// Patient Detail Page

import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Edit, Calendar, FileText, Baby, AlertTriangle, Plus, Heart, MapPin, Shield, Settings } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { patientService, visitService, labService, birthPlanService } from '../../services/api';
import { formatDate, formatShortDate, getFullName, getFullName as getSpouseName, formatAddress, getWeeksPregnant, calculateEDD } from '../../lib/utils';
import { ROUTES } from '../../constants';
import { Link, useNavigate } from 'react-router-dom';
import type { Patient } from '../../types';

export function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const { data: patient, isLoading } = useQuery({
    queryKey: ['patient', 'detail', id, 'response'],
    queryFn: () => patientService.getById(id!),
    enabled: !!id,
  });
  
  const { data: visits } = useQuery({
    queryKey: ['patient', 'visits', id, 'response'],
    queryFn: () => visitService.getAll({ patientId: id || '' }),
    enabled: !!id,
  });
  
  const { data: labs } = useQuery({
    queryKey: ['patient', 'labs', id],
    queryFn: () => labService.getAll({ patientId: id || '' }),
    enabled: !!id,
  });
  
  const { data: birthPlan } = useQuery({
    queryKey: ['patient', 'birthplan', id],
    queryFn: () => birthPlanService.getByPatient(id || ''),
    enabled: !!id,
  });
  
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }
  
  if (!patient?.success || !patient.data) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Patient not found</p>
        <Button asChild className="mt-4">
          <Link to={ROUTES.PATIENTS_LIST}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Patients
          </Link>
        </Button>
      </div>
    );
  }
  
  const p = patient.data;
  const lmp = p.info.lmp || p.obGyneHistory?.menstrual?.lmp;
  const currentAOG = lmp ? getWeeksPregnant(lmp) : 0;
  const edd = lmp ? calculateEDD(lmp) : '';
  
  return (
    <div className="printable-page space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" className="no-print" onClick={() => navigate(ROUTES.PATIENTS_LIST)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="no-print flex items-center gap-2">
          <Button asChild variant="outline">
            <Link to={ROUTES.PATIENT_EDIT.replace(':id', p.id)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const originalTitle = document.title;
              document.title = `Patient - ${getFullName(p.info)}`;
              window.print();
              document.title = originalTitle;
            }}
          >
            <FileText className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button asChild>
            <Link to={`/patients/${p.id}/visits/new`}>
              <Plus className="mr-2 h-4 w-4" />
              New Visit
            </Link>
          </Button>
        </div>
      </div>
      
      {/* Patient Header Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-6 lg:grid-cols-4">
            <div className="lg:col-span-3 space-y-4">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-20 h-20 rounded-full bg-primary-100 flex items-center justify-center">
                  <Baby className="h-10 w-10 text-primary-600" />
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold">{getFullName(p.info)}</h1>
                    <Badge variant="outline">{p.patientNumber}</Badge>
                    {p.info.age >= 35 && <Badge variant="destructive">Advanced Maternal Age</Badge>}
                    {p.info.age <= 19 && <Badge variant="destructive">Teenage Pregnancy</Badge>}
                  </div>
                  <p className="text-muted-foreground">
                    {p.info.age} years old • {p.info.civilStatus?.replace('_', ' ') || 'Civil status not recorded'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {p.info.currentAddress ? formatAddress(p.info.currentAddress) : 'Address not recorded'}
                  </p>
                </div>
              </div>
              
              <div className="grid gap-4 md:grid-cols-3">
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar className="h-5 w-5 text-primary-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">EDD</p>
                    <p className="font-semibold">{edd ? formatShortDate(edd) : 'Not recorded'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Heart className="h-5 w-5 text-primary-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Current AOG</p>
                    <p className="font-semibold">{currentAOG} weeks</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Shield className="h-5 w-5 text-primary-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">PhilHealth</p>
                    <p className="font-semibold">{p.info.philHealthId || 'Not registered'}</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.VISIT_NEW.replace(':patientId', p.id)}>
                      <Plus className="mr-2 h-4 w-4 shrink-0" />
                      New ANC Visit
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.SECTION_A.replace(':patientId', p.id)}>
                      <FileText className="mr-2 h-4 w-4 shrink-0" />
                      Section A: OB-Gyne History
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.SECTION_A_PRINT.replace(':patientId', p.id)}>
                      <FileText className="mr-2 h-4 w-4 shrink-0" />
                      Print Section A
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.SECTIONS_B.replace(':patientId', p.id)}>
                      <FileText className="mr-2 h-4 w-4 shrink-0" />
                      Sections B.1–B.3: General Survey and Warning Signs
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.SECTIONS_C.replace(':patientId', p.id)}>
                      <FileText className="mr-2 h-4 w-4 shrink-0" />
                      Section C: Abdominal and Physical Exam
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.REVIEW_OF_SYSTEMS.replace(':patientId', p.id)}>
                      <FileText className="mr-2 h-4 w-4 shrink-0" />
                      Section B.4: Review of Systems
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.SECTIONS_D_E.replace(':patientId', p.id)}>
                      <FileText className="mr-2 h-4 w-4 shrink-0" />
                      Sections D &amp; E: Diagnosis and Plans
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.ANCILLARY_HISTORY.replace(':patientId', p.id)}>
                      <Settings className="mr-2 h-4 w-4 shrink-0" />
                      Ancillary History
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.REGISTRATION_ANCILLARY_PRINT.replace(':patientId', p.id)}>
                      <FileText className="mr-2 h-4 w-4 shrink-0" />
                      Print Patient &amp; Ancillary Forms
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.BIRTH_PLAN.replace(':patientId', p.id)}>
                      <Baby className="mr-2 h-4 w-4 shrink-0" />
                      Birth Plan
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.ANNEX_A.replace(':patientId', p.id)}>
                      <FileText className="mr-2 h-4 w-4 shrink-0" />
                      Annex A: Plans &amp; Screening
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-auto min-h-12 w-full justify-start whitespace-normal py-3 text-left">
                    <Link to={ROUTES.ANNEX_B.replace(':patientId', p.id)}>
                      <FileText className="mr-2 h-4 w-4 shrink-0" />
                      Lab Results (Annex B)
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Tabs for different sections */}
      <Tabs defaultValue="visits" className="space-y-4">
        <TabsList>
          <TabsTrigger value="visits">ANC Visits ({visits?.data.length || 0}/8)</TabsTrigger>
          <TabsTrigger value="labs">Lab Results ({labs?.length || 0})</TabsTrigger>
          <TabsTrigger value="birthplan">Birth Plan</TabsTrigger>
          <TabsTrigger value="info">Patient Info</TabsTrigger>
        </TabsList>
        
        {/* Visits Tab */}
        <TabsContent value="visits">
          <Card>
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
                  
                  return (
                    <div key={visitNum} className="flex items-center justify-between p-4 rounded-lg border">
                      <div className="flex items-center gap-4">
                        <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-medium ${isCompleted ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {isCompleted ? '✓' : visitNum}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">Visit {visitNum}</span>
                            {isCompleted && <Badge variant="success">Completed</Badge>}
                            {!isCompleted && <Badge variant="outline">Pending</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Target: {target?.min}-{target?.max} weeks AOG
                            {visit && ` • Done: ${formatShortDate(visit.dateOfConsult)} • AOG: ${visit.aogByLmp} wks`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {visit && (
                          <Button asChild variant="ghost" size="sm">
                            <Link to={`/patients/${p.id}/visits/${visit.id}`}>View</Link>
                          </Button>
                        )}
                        {!visit && visitNum === (visits?.data.length || 0) + 1 && (
                          <Button asChild size="sm">
                            <Link to={`/patients/${p.id}/visits/new`}>Schedule</Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Labs Tab */}
        <TabsContent value="labs">
          <Card>
            <CardContent>
              {labs && labs.length > 0 ? (
                <div className="space-y-3">
                  {labs.map((lab) => (
                    <div key={lab.id} className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="font-medium">{lab.testName}</p>
                        <p className="text-sm text-muted-foreground">
                          Visit {lab.visitNumber} • {formatShortDate(lab.dateDone)} • {lab.value || 'No value'} {lab.unit || ''}
                        </p>
                      </div>
                      <Badge variant={lab.isAbnormal ? 'destructive' : 'success'}>
                        {lab.isAbnormal ? 'Abnormal' : 'Normal'}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No lab results available
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Birth Plan Tab */}
        <TabsContent value="birthplan">
          <Card>
            <CardContent>
              {birthPlan ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Birth Plan Created</h3>
                      <p className="text-sm text-muted-foreground">Last updated: {formatShortDate(birthPlan.updatedAt)}</p>
                    </div>
                    <Button asChild variant="outline">
                      <Link to={`/patients/${p.id}/birth-plan`}>View / Edit</Link>
                    </Button>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-sm text-muted-foreground">Place of Delivery</p>
                      <p className="font-medium">{birthPlan.placeOfDelivery}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Planned Delivery</p>
                      <p className="font-medium">{birthPlan.plannedDeliveryType.toUpperCase()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Birth Attendant</p>
                      <p className="font-medium">{birthPlan.birthAttendant}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Estimated Cost</p>
                      <p className="font-medium">₱{birthPlan.estimatedCost.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Baby className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-medium">No Birth Plan Yet</h3>
                  <p className="text-sm text-muted-foreground mt-2">Create a birth plan to prepare for delivery</p>
                  <Button asChild className="mt-4">
                    <Link to={`/patients/${p.id}/birth-plan`}>Create Birth Plan</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Patient Info Tab */}
        <TabsContent value="info">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Full Name</p>
                    <p className="font-medium">{getFullName(p.info)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Age / Birthday</p>
                    <p className="font-medium">{p.info.age} • {formatShortDate(p.info.birthday)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Civil Status</p>
                    <p className="font-medium">{p.info.civilStatus?.replace('_', ' ') || 'Not recorded'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Contact</p>
                    <p className="font-medium">{p.info.contactNumber}</p>
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-sm text-muted-foreground">Current Address</p>
                    <p className="font-medium">{formatAddress(p.info.currentAddress)}</p>
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-sm text-muted-foreground">Permanent Address</p>
                    <p className="font-medium">{formatAddress(p.info.permanentAddress)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Religion</p>
                    <p className="font-medium">{p.info.religion?.replace('_', ' ') || 'Not recorded'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Employment</p>
                    <p className="font-medium">{p.info.employmentStatus?.replace('_', ' ') || 'Not recorded'} - {p.info.occupation || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Education</p>
                    <p className="font-medium">{p.info.educationLevel?.replace('_', ' ') || 'Not recorded'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">PhilHealth</p>
                    <p className="font-medium">{p.info.philHealthStatus} - {p.info.philHealthId || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">4Ps Beneficiary</p>
                    <p className="font-medium">{p.info.is4Ps ? 'Yes' : 'No'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Indigenous</p>
                    <p className="font-medium">{p.info.isIndigenous ? 'Yes' : 'No'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Spouse / Partner / Guardian</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {p.spousePartner ? (
                  <div className="grid gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Name</p>
                      <p className="font-medium">{getSpouseName(p.spousePartner)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Relationship</p>
                      <p className="font-medium">{p.spousePartner.relationshipToPatient.replace('_', ' ')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Age / Birthday</p>
                      <p className="font-medium">{p.spousePartner.age} • {formatShortDate(p.spousePartner.birthday)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Contact</p>
                      <p className="font-medium">{p.spousePartner.contactNumber}</p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-sm text-muted-foreground">Address</p>
                      <p className="font-medium">{formatAddress(p.spousePartner.currentAddress)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Blood Type</p>
                      <p className="font-medium">{p.spousePartner.bloodType || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Employment</p>
                      <p className="font-medium">{p.spousePartner.employmentStatus.replace('_', ' ')} - {p.spousePartner.occupation || 'N/A'}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground">No spouse/partner/guardian information recorded</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}