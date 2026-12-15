import { FlaskConical } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';

export function LabStaffDashboard() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Laboratory Dashboard</h1>
        <p className="text-muted-foreground">Lab results entry and management (Annex B)</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5" />
            Laboratory activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Lab requests and result entry will appear here when the Annex B workflow is connected to the database.
            No sample patient or laboratory data is displayed.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
