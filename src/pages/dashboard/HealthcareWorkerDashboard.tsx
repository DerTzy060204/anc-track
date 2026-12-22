import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  HeartPulse,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../../components/ui/button';
import { patientService } from '../../services/api';
import { ROUTES } from '../../constants';
import type { Patient } from '../../types';

type TrendPoint = {
  month: string;
  registrations: number;
  previousPeriod: number;
};

const dashboardDate = new Date();
const emptyPatients: Patient[] = [];

function monthStart(date: Date, offset: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function getPatientName(patient: Patient): string {
  return `${patient.info.firstName} ${patient.info.surname}`;
}

function formatDate(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date));
}

async function getDashboardPatients() {
  const firstPage = await patientService.getAll({ pageSize: 100 });
  if (firstPage.total <= firstPage.data.length) return firstPage;
  return patientService.getAll({ pageSize: firstPage.total });
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(...values, 1);
  const points = values
    .map((value, index) => `${(index / Math.max(values.length - 1, 1)) * 100},${30 - (value / max) * 26}`)
    .join(' ');

  return (
    <svg viewBox="0 0 100 34" className="dashboard-sparkline" aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  trend,
  values,
  color = '#dc2626',
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Users;
  trend?: number;
  values: number[];
  color?: string;
}) {
  return (
    <article className="dashboard-glass dashboard-metric">
      <div className="dashboard-metric-top">
        <span className="dashboard-metric-label">{label}</span>
        <span className="dashboard-metric-icon" style={{ color }}>
          <Icon size={17} aria-hidden="true" />
        </span>
      </div>
      <div className="dashboard-metric-bottom">
        <div>
          <p className="dashboard-metric-value">{value}</p>
          <p className="dashboard-metric-detail">
            {trend !== undefined && (
              <span className={trend >= 0 ? 'dashboard-trend-up' : 'dashboard-trend-down'}>
                {trend >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                {Math.abs(trend)}%
              </span>
            )}
            {detail}
          </p>
        </div>
        <Sparkline values={values} color={color} />
      </div>
    </article>
  );
}

export function HealthcareWorkerDashboard() {
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<6 | 12>(6);
  const { data: patients, isLoading, isError, error } = useQuery({
    queryKey: ['hcw', 'patients'],
    queryFn: getDashboardPatients,
  });
  const records = patients?.data ?? emptyPatients;
  const now = dashboardDate;
  const thisMonth = monthKey(now);
  const monthRecords = records.filter((patient) => monthKey(new Date(patient.createdAt)) === thisMonth);
  const recentlyUpdated = records.filter((patient) => {
    const updatedAt = new Date(patient.updatedAt).getTime();
    return Number.isFinite(updatedAt) && updatedAt >= now.getTime() - 30 * 24 * 60 * 60 * 1000;
  }).length;
  const olderPatients = records.filter((patient) => patient.info.age >= 35).length;
  const previousMonthRecords = records.filter(
    (patient) => monthKey(new Date(patient.createdAt)) === monthKey(monthStart(now, -1)),
  ).length;
  const registrationChange = previousMonthRecords === 0
    ? undefined
    : Math.round(((monthRecords.length - previousMonthRecords) / previousMonthRecords) * 100);

  const chartData = useMemo<TrendPoint[]>(() => {
    return Array.from({ length: period }, (_, index) => {
      const currentMonth = monthStart(now, index - period + 1);
      const previousMonth = monthStart(now, index - period + 1 - period);
      const currentKey = monthKey(currentMonth);
      const previousKey = monthKey(previousMonth);
      const registrations = records.filter((patient) => monthKey(new Date(patient.createdAt)) === currentKey).length;
      const previousPeriod = records.filter((patient) => monthKey(new Date(patient.createdAt)) === previousKey).length;

      return {
        month: new Intl.DateTimeFormat(undefined, period > 6
          ? { month: 'short', year: '2-digit' }
          : { month: 'short' }).format(currentMonth),
        registrations,
        previousPeriod,
      };
    });
  }, [period, records, now]);

  const ageDistribution = [
    { name: 'Under 20', value: records.filter((patient) => patient.info.age < 20).length, color: '#fda4af' },
    { name: '20–29', value: records.filter((patient) => patient.info.age >= 20 && patient.info.age < 30).length, color: '#dc2626' },
    { name: '30–34', value: records.filter((patient) => patient.info.age >= 30 && patient.info.age < 35).length, color: '#fb7185' },
    { name: '35 and over', value: olderPatients, color: '#3b82f6' },
  ].filter((segment) => segment.value > 0);

  const filteredPatients = records.filter((patient) => {
    const query = search.trim().toLowerCase();
    return !query || getPatientName(patient).toLowerCase().includes(query) || patient.patientNumber.toLowerCase().includes(query);
  });

  return (
    <div className="maternal-dashboard">
      <div className="dashboard-main">
        <div className="dashboard-heading">
          <div>
            <p className="dashboard-eyebrow">ANTENATAL CARE · OVERVIEW</p>
            <h1>Maternal care overview</h1>
            <p className="dashboard-subtitle">A clear view of your patient population and registrations.</p>
          </div>
          <Button asChild className="dashboard-primary-button">
            <Link to={ROUTES.PATIENT_NEW}><Plus size={16} /> Register patient</Link>
          </Button>
        </div>

        <section className="dashboard-metrics" aria-label="Patient overview metrics">
          <MetricCard
            label="Total patients"
            value={String(patients?.total ?? 0)}
            detail="in your records"
            icon={Users}
            values={chartData.map((point) => point.registrations)}
          />
          <MetricCard
            label="New this month"
            value={String(monthRecords.length)}
            detail="vs last month"
            icon={CalendarDays}
            trend={registrationChange}
            values={chartData.map((point) => point.registrations)}
          />
          <MetricCard
            label="Recently updated"
            value={String(recentlyUpdated)}
            detail="updated in 30 days"
            icon={Activity}
            values={chartData.map((point) => point.previousPeriod)}
          />
          <MetricCard
            label="Age 35 and over"
            value={String(olderPatients)}
            detail="patient records"
            icon={HeartPulse}
            color="#2563eb"
            values={chartData.map((point) => point.registrations)}
          />
        </section>

        <section className="dashboard-analysis" aria-label="Patient analytics">
          <article className="dashboard-glass dashboard-chart-card">
            <div className="dashboard-card-heading">
              <div>
                <h2>Patient registrations</h2>
                <p>New patient records compared with the previous period</p>
              </div>
              <label className="dashboard-period-select">
                <span className="sr-only">Chart time period</span>
                <select value={period} onChange={(event) => setPeriod(event.target.value === '12' ? 12 : 6)}>
                  <option value={6}>Last 6 months</option>
                  <option value={12}>Last 12 months</option>
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
            </div>
            <div className="dashboard-chart-legend">
              <span><i className="dashboard-legend-dot is-red" /> Registrations</span>
              <span><i className="dashboard-legend-dot is-blue" /> Previous period</span>
            </div>
            <div className="dashboard-area-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="registration-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#dc2626" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#dc2626" stopOpacity={0.015} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#e8ebf1" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#7c8798', fontSize: 11 }} dy={9} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#7c8798', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #fff', background: 'rgba(255,255,255,.94)', boxShadow: '0 8px 28px rgba(31,41,55,.12)', backdropFilter: 'blur(12px)' }}
                    labelStyle={{ color: '#334155', fontWeight: 600 }}
                  />
                  <Area type="monotone" dataKey="previousPeriod" name="Previous period" stroke="#3b82f6" strokeWidth={1.7} fill="transparent" dot={false} activeDot={{ r: 3, fill: '#3b82f6' }} />
                  <Area type="monotone" dataKey="registrations" name="Registrations" stroke="#dc2626" strokeWidth={2.5} fill="url(#registration-fill)" activeDot={{ r: 4, fill: '#dc2626', stroke: '#fff', strokeWidth: 2 }} animationDuration={700} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="dashboard-glass dashboard-demographic-card">
            <div className="dashboard-card-heading">
              <div>
                <h2>Patient age groups</h2>
                <p>Distribution across registered patients</p>
              </div>
            </div>
            <div className="dashboard-donut-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={ageDistribution} dataKey="value" nameKey="name" innerRadius="69%" outerRadius="89%" paddingAngle={3} stroke="none" animationDuration={700}>
                    {ageDistribution.map((segment) => <Cell key={segment.name} fill={segment.color} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #fff', background: 'rgba(255,255,255,.94)', boxShadow: '0 8px 28px rgba(31,41,55,.12)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="dashboard-donut-center">
                <strong>{patients?.total ?? 0}</strong>
                <span>Patients</span>
              </div>
            </div>
            <div className="dashboard-age-legend">
              {[
                { name: 'Under 20', color: '#fda4af' },
                { name: '20–29', color: '#dc2626' },
                { name: '30–34', color: '#fb7185' },
                { name: '35 and over', color: '#3b82f6' },
              ].map((segment) => (
                <div className="dashboard-age-legend-item" key={segment.name}>
                  <span><i style={{ backgroundColor: segment.color }} />{segment.name}</span>
                  <strong>{records.filter((patient) => segment.name === 'Under 20'
                    ? patient.info.age < 20
                    : segment.name === '20–29'
                      ? patient.info.age >= 20 && patient.info.age < 30
                      : segment.name === '30–34'
                        ? patient.info.age >= 30 && patient.info.age < 35
                        : patient.info.age >= 35).length}</strong>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="dashboard-glass dashboard-patients-card">
          <div className="dashboard-table-heading">
            <div>
              <h2>Recently registered patients</h2>
              <p>Your latest patient records</p>
            </div>
            <div className="dashboard-table-actions">
              <label className="dashboard-search">
                <Search size={15} aria-hidden="true" />
                <span className="sr-only">Search patient records</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search patients"
                />
              </label>
              <Button asChild variant="outline" className="dashboard-secondary-button">
                <Link to={ROUTES.PATIENTS_LIST}>View all</Link>
              </Button>
            </div>
          </div>
          {isError ? (
            <div className="dashboard-query-message is-error" role="alert">
              Unable to load patient records{error instanceof Error ? `: ${error.message}` : '.'}
            </div>
          ) : isLoading ? (
            <div className="dashboard-query-message" role="status">Loading patient records…</div>
          ) : (
            <div className="dashboard-table-scroll">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th scope="col">Patient</th>
                    <th scope="col">Patient ID</th>
                    <th scope="col">Age</th>
                    <th scope="col">Registered</th>
                    <th scope="col">Record status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPatients.slice(0, 5).map((patient) => (
                    <tr key={patient.id}>
                      <td>
                        <Link className="dashboard-patient-name" to={`/patients/${encodeURIComponent(patient.id)}`}>
                          {getPatientName(patient)}
                        </Link>
                      </td>
                      <td className="dashboard-patient-number">{patient.patientNumber}</td>
                      <td>{patient.info.age}</td>
                      <td>{formatDate(patient.createdAt)}</td>
                      <td><span className="dashboard-status"><i />On file</span></td>
                    </tr>
                  ))}
                  {filteredPatients.length === 0 && (
                    <tr><td colSpan={5} className="dashboard-empty-row">No patient records match your search.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="dashboard-footer-note">Patient information is available only to authorized care team members.</p>
      </div>
    </div>
  );
}
