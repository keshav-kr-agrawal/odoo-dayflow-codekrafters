import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { employees, leaveRequests, attendanceDays, payslips } from '@/db/schema';
import { eq, and, gte, lte } from 'drizzle-orm';
import { authenticateApiRequest, isApiError, jsonError } from '@/lib/api-auth';

// CSV export of HR data for the authenticated tenant
// ?resource=employees|leave_requests|attendance|payslips
// ?from=YYYY-MM-DD&to=YYYY-MM-DD (optional date filter)

export async function GET(req: NextRequest) {
  const auth = await authenticateApiRequest(req);
  if (isApiError(auth)) return auth;
  if (auth.role !== 'hr_officer' && auth.role !== 'admin') return jsonError('Forbidden', 403);

  const url = new URL(req.url);
  const resource = url.searchParams.get('resource') ?? 'employees';
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');

  let rows: unknown[];
  let filename: string;

  switch (resource) {
    case 'employees': {
      rows = await db.select().from(employees).where(eq(employees.tenant_id, auth.tenantId));
      filename = 'employees.csv';
      break;
    }
    case 'leave_requests': {
      const conditions = [eq(leaveRequests.tenant_id, auth.tenantId)];
      if (from) conditions.push(gte(leaveRequests.from_date, from));
      if (to) conditions.push(lte(leaveRequests.to_date, to));
      rows = await db.select().from(leaveRequests).where(and(...conditions));
      filename = 'leave_requests.csv';
      break;
    }
    case 'attendance': {
      const conditions = [eq(attendanceDays.tenant_id, auth.tenantId)];
      if (from) conditions.push(gte(attendanceDays.work_date, from));
      if (to) conditions.push(lte(attendanceDays.work_date, to));
      rows = await db.select().from(attendanceDays).where(and(...conditions));
      filename = 'attendance.csv';
      break;
    }
    case 'payslips': {
      rows = await db.select().from(payslips).where(eq(payslips.tenant_id, auth.tenantId));
      filename = 'payslips.csv';
      break;
    }
    default:
      return jsonError('Unknown resource. Use: employees, leave_requests, attendance, payslips', 400);
  }

  if (rows.length === 0) {
    return new Response('No data', {
      headers: { 'Content-Type': 'text/csv', 'Content-Disposition': `attachment; filename="${filename}"` },
    });
  }

  const firstRow = rows[0] as Record<string, unknown>;
  const headers = Object.keys(firstRow);
  const csvLines = [headers.join(',')];

  for (const row of rows as Record<string, unknown>[]) {
    const values = headers.map(h => {
      const v = row[h];
      if (v === null || v === undefined) return '';
      const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
    });
    csvLines.push(values.join(','));
  }

  return new Response(csvLines.join('\n'), {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
