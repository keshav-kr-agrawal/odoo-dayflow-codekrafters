import { createSupabaseServerClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { employees, attendanceDays } from '@/db/schema';
import { and, eq, gte, lte, desc } from 'drizzle-orm';
import { MobileHeader } from '@/components/nav';
import { AttendanceClient } from './attendance-client';

export default async function AttendancePage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const tenantId = (user?.user_metadata as Record<string, string>)?.tenant_id ?? '';

  const [emp] = user
    ? await db.select().from(employees).where(and(eq(employees.user_id, user.id), eq(employees.tenant_id, tenantId))).limit(1)
    : [];

  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';

  const records = emp
    ? await db.select().from(attendanceDays)
        .where(and(
          eq(attendanceDays.employee_id, emp.id),
          eq(attendanceDays.tenant_id, tenantId),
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
            tenantId={tenantId}
            todayRecord={todayRecord ?? null}
            records={records}
          />
        ) : (
          <div className="bg-paper-1 border border-rule rounded p-8 text-center">
            <p className="text-sm text-ink-2">Employee record not found. Contact your HR admin.</p>
          </div>
        )}
      </div>
    </>
  );
}
