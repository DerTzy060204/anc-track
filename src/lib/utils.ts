// Utility Functions

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO, differenceInDays, differenceInWeeks, addDays, addWeeks, isValid, startOfDay } from 'date-fns';
import type { Address, PersonInfo, VisitNumber } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, formatStr = 'MMMM d, yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) return 'Invalid Date';
  return format(d, formatStr);
}

export function formatDateTime(date: string | Date): string {
  return formatDate(date, 'MMMM d, yyyy hh:mm a');
}

export function formatShortDate(date: string | Date): string {
  return formatDate(date, 'MM/dd/yyyy');
}

export function getAge(birthday: string): number {
  const birth = parseISO(birthday);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export function calculateAOG(lmp: string, consultDate: string): number {
  const lmpDate = parseISO(lmp);
  const consult = parseISO(consultDate);
  if (!isValid(lmpDate) || !isValid(consult)) return 0;
  const diffDays = differenceInDays(consult, lmpDate);
  return Math.max(0, Math.floor(diffDays / 7));
}

export function calculateEDD(lmp: string): string {
  const lmpDate = parseISO(lmp);
  if (!isValid(lmpDate)) return '';
  // Naegele's rule: LMP + 1 year - 3 months + 7 days
  const edd = addDays(addWeeks(lmpDate, 40), 0); // 40 weeks from LMP
  return format(edd, 'yyyy-MM-dd');
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  if (heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export function getBMICategory(bmi: number): 'underweight' | 'normal' | 'overweight' | 'obese' {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

export function getRecommendedWeightGain(bmiCategory: 'underweight' | 'normal' | 'overweight' | 'obese'): { min: number; max: number } {
  const ranges = {
    underweight: { min: 12.7, max: 18.1 },
    normal: { min: 11.3, max: 15.9 },
    overweight: { min: 6.8, max: 11.3 },
    obese: { min: 5, max: 9 },
  };
  return ranges[bmiCategory];
}

export function getVisitStatus(visitNumber: VisitNumber, aogWeeks: number): 'on_time' | 'early' | 'late' | 'overdue' {
  const targets = {
    1: { min: 0, max: 12 },
    2: { min: 18, max: 22 },
    3: { min: 24, max: 28 },
    4: { min: 28, max: 32 },
    5: { min: 32, max: 36 },
    6: { min: 34, max: 38 },
    7: { min: 36, max: 40 },
    8: { min: 38, max: 42 },
  };
  
  const target = targets[visitNumber];
  if (aogWeeks < target.min) return 'early';
  if (aogWeeks > target.max) return 'late';
  return 'on_time';
}

export function generatePatientNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ANC-${year}-${random}`;
}

export function getInitials(name: PersonInfo): string {
  const parts = [name.firstName, name.middleName, name.surname].filter(Boolean);
  return parts.map(p => p[0]).join('').toUpperCase().slice(0, 3);
}

export function getFullName(person: PersonInfo): string {
  const parts = [person.firstName, person.middleName, person.surname, person.suffix].filter(Boolean);
  return parts.join(' ');
}

export function formatAddress(address?: Address | null): string {
  if (!address) return 'Not recorded';
  const parts = [address.street, address.barangay, address.city, address.province, address.zipCode].filter(Boolean);
  return parts.join(', ');
}

import { VITAL_SIGNS_RANGES } from '../constants';

export function isVitalSignAbnormal(key: keyof typeof VITAL_SIGNS_RANGES, value: number, method?: string): boolean {
  // This is a placeholder - actual implementation would use the ranges
  return false;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), wait);
  };
}

export function generateId(prefix = ''): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}${timestamp}${random}`;
}

export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export function isEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function groupBy<T>(array: T[], key: keyof T | ((item: T) => string)): Record<string, T[]> {
  return array.reduce((groups, item) => {
    const groupKey = typeof key === 'function' ? key(item) : String(item[key]);
    if (!groups[groupKey]) groups[groupKey] = [];
    groups[groupKey].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}

export function sortBy<T>(array: T[], key: keyof T | ((item: T) => string | number), order: 'asc' | 'desc' = 'asc'): T[] {
  return [...array].sort((a, b) => {
    const aVal = typeof key === 'function' ? key(a) : a[key];
    const bVal = typeof key === 'function' ? key(b) : b[key];
    if (aVal < bVal) return order === 'asc' ? -1 : 1;
    if (aVal > bVal) return order === 'asc' ? 1 : -1;
    return 0;
  });
}

export function getVisitTargetWeeks(visitNumber: VisitNumber): { min: number; max: number; label: string } {
  const targets = {
    1: { min: 0, max: 12, label: 'V1 ≤12 wks' },
    2: { min: 18, max: 22, label: 'V2 20 wks' },
    3: { min: 24, max: 28, label: 'V3 26 wks' },
    4: { min: 28, max: 32, label: 'V4 30 wks' },
    5: { min: 32, max: 36, label: 'V5 34 wks' },
    6: { min: 34, max: 38, label: 'V6 36 wks' },
    7: { min: 36, max: 40, label: 'V7 38 wks' },
    8: { min: 38, max: 42, label: 'V8 40 wks' },
  };
  return targets[visitNumber];
}

export function getWeeksPregnant(lmp: string): number {
  const lmpDate = parseISO(lmp);
  const today = startOfDay(new Date());
  if (!isValid(lmpDate)) return 0;
  return differenceInWeeks(today, lmpDate);
}

export function getDaysUntilNextVisit(currentAOG: number, nextVisitNumber: VisitNumber): number {
  const target = getVisitTargetWeeks(nextVisitNumber);
  const targetMid = (target.min + target.max) / 2;
  const weeksUntil = targetMid - currentAOG;
  return Math.max(0, Math.round(weeksUntil * 7));
}

export function validatePhilHealthId(id: string): boolean {
  // PhilHealth ID format: XX-XXXXXXXXX-X (12 digits with hyphens)
  return /^\d{2}-\d{9}-\d{1}$/.test(id);
}

export function validatePWDId(id: string): boolean {
  // PWD ID format varies, basic validation
  return id.length >= 6 && /^[A-Z0-9-]+$/i.test(id);
}

export function validateContactNumber(number: string): boolean {
  // Philippine mobile: 09XX-XXX-XXXX or +639XX-XXX-XXXX
  // Landline: (02) XXXX-XXXX or (0XX) XXX-XXXX
  const mobile = /^(\+63|0)9\d{9}$/;
  const landline = /^(\(\d{2,3}\)\s?)?\d{3,4}-?\d{4}$/;
  const cleaned = number.replace(/\s|-/g, '');
  return mobile.test(cleaned) || landline.test(number);
}

export function formatContactNumber(number: string): string {
  const cleaned = number.replace(/\D/g, '');
  if (cleaned.startsWith('63')) {
    return `+${cleaned.slice(0, 2)} ${cleaned.slice(2, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`;
  }
  if (cleaned.startsWith('09')) {
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;
  }
  return number;
}

export function getColorForBMI(bmi: number): string {
  if (bmi < 18.5) return 'text-blue-600 bg-blue-50';
  if (bmi < 25) return 'text-green-600 bg-green-50';
  if (bmi < 30) return 'text-yellow-600 bg-yellow-50';
  return 'text-red-600 bg-red-50';
}

export function getColorForVitalSign(key: string, value: number): string {
  // Returns color class based on vital sign value
  switch (key) {
    case 'bpSystolic':
      if (value >= 180) return 'text-red-600 bg-red-50';
      if (value >= 140) return 'text-orange-600 bg-orange-50';
      if (value >= 120) return 'text-yellow-600 bg-yellow-50';
      if (value < 90) return 'text-blue-600 bg-blue-50';
      return 'text-green-600 bg-green-50';
    case 'bpDiastolic':
      if (value >= 120) return 'text-red-600 bg-red-50';
      if (value >= 90) return 'text-orange-600 bg-orange-50';
      if (value >= 80) return 'text-yellow-600 bg-yellow-50';
      if (value < 60) return 'text-blue-600 bg-blue-50';
      return 'text-green-600 bg-green-50';
    case 'heartRate':
      if (value < 50 || value > 120) return 'text-red-600 bg-red-50';
      if (value < 60 || value > 100) return 'text-yellow-600 bg-yellow-50';
      return 'text-green-600 bg-green-50';
    case 'respiratoryRate':
      if (value < 10 || value > 30) return 'text-red-600 bg-red-50';
      if (value < 12 || value > 20) return 'text-yellow-600 bg-yellow-50';
      return 'text-green-600 bg-green-50';
    case 'temperature':
      if (value >= 38.5) return 'text-red-600 bg-red-50';
      if (value >= 38) return 'text-orange-600 bg-orange-50';
      if (value < 36) return 'text-blue-600 bg-blue-50';
      return 'text-green-600 bg-green-50';
    case 'oxygenSaturation':
      if (value < 90) return 'text-red-600 bg-red-50';
      if (value < 95) return 'text-yellow-600 bg-yellow-50';
      return 'text-green-600 bg-green-50';
    default:
      return 'text-gray-600';
  }
}

export function calculateFundicHeightExpected(aogWeeks: number): number {
  // Approximate fundic height in cm = AOG in weeks (after 20 weeks)
  // Before 20 weeks, fundus is not palpable abdominally
  if (aogWeeks < 12) return 0;
  if (aogWeeks < 16) return aogWeeks - 4;
  if (aogWeeks < 20) return aogWeeks - 2;
  if (aogWeeks <= 36) return aogWeeks;
  // After 36 weeks, fundic height may decrease as baby engages
  return 36 - (aogWeeks - 36) * 0.5;
}

export function isFundicHeightNormal(actual: number, expected: number): boolean {
  const diff = Math.abs(actual - expected);
  return diff <= 2; // Within 2 cm is normal
}

export function getFundicHeightStatus(actual: number, aogWeeks: number): 'low' | 'normal' | 'high' {
  const expected = calculateFundicHeightExpected(aogWeeks);
  if (actual < expected - 2) return 'low';
  if (actual > expected + 2) return 'high';
  return 'normal';
}