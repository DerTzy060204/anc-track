// Annex C: Birth Plan Page (View-only for most roles, editable for patient/HCW)

import { useParams } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Edit, Baby, Shield, MapPin, Users, Heart, FileText } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Separator } from '../../components/ui/separator';
import { birthPlanService } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { formatShortDate } from '../../lib/utils';
import type { BloodType } from '../../types';

function formatBloodType(bloodType: BloodType) {
  return bloodType === 'not_known' ? 'Not known' : bloodType;
}

export function AnnexCPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { isRole } = useAuthStore();
  const isPatient = isRole('patient');
  const canEdit = isPatient || isRole('healthcare_worker') || isRole('admin');
  
  const { data: birthPlan, isLoading } = useQuery({
    queryKey: ['birthplan', patientId],
    queryFn: () => birthPlanService.getByPatient(patientId!),
    enabled: !!patientId,
  });
  
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }
  
  const bp = birthPlan;
  
  if (!bp) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">Birth Plan (Annex C)</h1>
        </div>
        
        <Card>
          <CardContent className="pt-12 text-center">
            <Baby className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-medium">No Birth Plan Created</h3>
            <p className="text-sm text-muted-foreground mt-2">A birth plan helps prepare for delivery and emergency situations</p>
            {canEdit && (
              <Button asChild className="mt-4">
                <a href={`/patients/${patientId}/birth-plan`}>Create Birth Plan</a>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Birth Plan (Annex C)</h1>
          <p className="text-muted-foreground">Prepared for delivery and emergency referral</p>
        </div>
        <div className="flex items-center gap-2">
          {canEdit && (
            <Button asChild variant="outline">
              <a href={`/patients/${patientId}/birth-plan`}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </a>
            </Button>
          )}
          <Button variant="outline">
            <FileText className="mr-2 h-4 w-4" />
            Print
          </Button>
        </div>
      </div>
      
      {/* Summary Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Shield className="h-5 w-5 text-primary-600" />
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className="font-semibold">Complete</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <MapPin className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Delivery Facility</p>
                <p className="font-semibold text-sm truncate">{bp.placeOfDelivery}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Heart className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm text-muted-foreground">Planned Delivery</p>
                <p className="font-semibold">{bp.plannedDeliveryType.toUpperCase()}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Users className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm text-muted-foreground">Blood Type</p>
                <p className="font-semibold">{formatBloodType(bp.patientBloodType)}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Tabs */}
      <Tabs defaultValue="acknowledgments" className="space-y-4">
        <TabsList>
          <TabsTrigger value="acknowledgments">Acknowledgments</TabsTrigger>
          <TabsTrigger value="details">Birth Details</TabsTrigger>
          <TabsTrigger value="support">Support System</TabsTrigger>
          <TabsTrigger value="blood">Blood Info & Donors</TabsTrigger>
          <TabsTrigger value="conforme">Conforme</TabsTrigger>
        </TabsList>
        
        {/* Acknowledgments */}
        <TabsContent value="acknowledgments">
          <Card>
            <CardHeader>
              <CardTitle>Acknowledgments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {[
                  { label: 'Complications can develop at any time during pregnancy, labor, and delivery.', value: bp.ackComplicationsCanDevelop },
                  { label: 'It is best to deliver in a health facility with a skilled birth attendant.', value: bp.ackBestToDeliverInFacility },
                  { label: 'I agree to be transferred to a higher-level facility if needed.', value: bp.ackAgreeToTransfer },
                ].map((item, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                    <div className={`w-6 h-6 rounded border-2 flex items-center justify-center ${item.value ? 'bg-green-500 border-green-500' : 'border-gray-300'}`}>
                      {item.value && <span className="text-white text-xs">✓</span>}
                    </div>
                    <span className="text-sm">{item.label}</span>
                  </div>
                ))}
              </div>
              
              {bp.ackAgreeToTransfer && (
                <div className="grid gap-4 sm:grid-cols-2 border-t pt-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Transfer Hospital</p>
                    <p className="font-medium">{bp.transferHospital || 'Not specified'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Transport Method</p>
                    <p className="font-medium">{bp.transferTransport || 'Not specified'}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Birth Details */}
        <TabsContent value="details">
          <Card>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Birth Attendant</p>
                  <p className="font-medium">{bp.birthAttendant}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Place of Delivery</p>
                  <p className="font-medium">{bp.placeOfDelivery}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Location</p>
                  <p className="font-medium">{bp.placeOfDeliveryLocation}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Distance from Residence</p>
                  <p className="font-medium">{bp.distanceFromResidence || 'Not specified'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">PhilHealth Accredited</p>
                  <Badge variant={bp.isPhilhealthAccredited ? 'success' : 'outline'}>{bp.isPhilhealthAccredited ? 'Yes' : 'No'}</Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Planned Delivery Type</p>
                  <Badge variant="info">{bp.plannedDeliveryType.toUpperCase()}</Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Estimated Cost</p>
                  <p className="font-medium">₱{bp.estimatedCost.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Mode of Payment</p>
                  <p className="font-medium">{bp.modeOfPayment}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Support System */}
        <TabsContent value="support">
          <Card>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Transport Person</p>
                  <p className="font-medium">{bp.transportPersonName}</p>
                  <p className="text-sm text-muted-foreground">{bp.transportPersonContact}</p>
                  <p className="text-sm text-muted-foreground">{bp.transportPersonAddress}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Available Means of Transportation</p>
                  <p className="font-medium">{bp.transportMeans || 'Not specified'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Accompanied By</p>
                  <p className="font-medium">{bp.accompaniedBy}</p>
                  <p className="text-sm text-muted-foreground">Relationship: {bp.accompaniedByRelationship || 'Not specified'}</p>
                  <p className="text-sm text-muted-foreground">Address: {bp.accompaniedByAddress || 'Not specified'}</p>
                  <p className="text-sm text-muted-foreground">Contact: {bp.accompaniedByContact || 'Not specified'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Caretaker for Children/Home</p>
                  <p className="font-medium">{bp.caretakerForChildren}</p>
                  <p className="text-sm text-muted-foreground">Relationship: {bp.caretakerRelationship || 'Not specified'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Emergency Contact</p>
                  <p className="font-medium">{bp.emergencyContactName}</p>
                  <p className="text-sm text-muted-foreground">{bp.emergencyContactNumber}</p>
                  <p className="text-sm text-muted-foreground">{bp.emergencyContactAddress || 'Address not specified'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Nearest CEmONC Facility</p>
                  <p className="font-medium">{bp.nearestCemoncFacility}</p>
                  <p className="text-sm text-muted-foreground">{bp.nearestCemoncFacilityAddress || 'Address not specified'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Blood Info */}
        <TabsContent value="blood">
          <Card>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                <Heart className="h-8 w-8 text-red-600" />
                <div>
                  <p className="text-sm text-muted-foreground">Patient Blood Type</p>
                  <p className="text-2xl font-bold">{formatBloodType(bp.patientBloodType)}</p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="font-medium mb-3">Possible Blood Donors ({bp.possibleDonors?.length || 0})</h3>
                {!bp.possibleDonors?.length ? (
                  <p className="text-muted-foreground">No donors registered</p>
                ) : (
                  <div className="space-y-3">
                    {bp.possibleDonors.map((donor, index) => (
                      <div key={index} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{donor.name}</p>
                            <p className="text-sm text-muted-foreground">{donor.contact} • {donor.address}</p>
                          </div>
                          <Badge variant="info">{formatBloodType(donor.bloodType)}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Conforme */}
        <TabsContent value="conforme">
          <Card>
            <CardContent className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm">
                  By signing below, I confirm that I have read and understood this birth plan,
                  discussed it with my healthcare provider, and agree to the arrangements specified herein.
                </p>
              </div>
              
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <p className="text-sm text-muted-foreground">Signed By</p>
                  <p className="font-medium">{bp.conformeName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">{formatShortDate(bp.conformeDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Signature</p>
                  {bp.conformeSignature.startsWith('data:') ? (
                    <img src={bp.conformeSignature} alt="Signature" className="h-16 border rounded" />
                  ) : (
                    <p className="font-medium">{bp.conformeSignature}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}