import { getJwtClaims } from '@/lib/auth';
import { db } from '@/lib/db';
import { employees, attendanceDays } from '@/db/schema';
import { and, eq, gte, lte, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { AttendanceClient } from './attendance-client';

export default async function AttendancePage() {
  const claims = await getJwtClaims();

  const [emp] = await db
    .select()
    .from(employees)
    .where(and(eq(employees.user_id, claims.sub), eq(employees.tenant_id, claims.tenant_id)))
    .limit(1);

  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';

  const records = emp
    ? await db.select().from(attendanceDays)
        .where(and(
          eq(attendanceDays.employee_id, emp.id),
          eq(attendanceDays.tenant_id, claims.tenant_id),
          gte(attendanceDays.work_date, monthStart),
          lte(attendanceDays.work_date, today),
        ))
        .orderBy(desc(attendanceDays.work_date))
    : [];

  const todayRecord = records.find(r => r.work_date === today);

  return (
    <>
      <MobileHeader title="Attendance" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-medium text-ink mb-6">Attendance</h1>
        {emp ? (
          <AttendanceClient
            employeeId={emp.id}
            tenantId={claims.tenant_id}
            todayRecord={todayRecord ?? null}
            records={records}
          />
        ) : (
          <p className="text-sm text-ink-2">Employee record not found.</p>
        )}
      </div>
    </>
  );
}
