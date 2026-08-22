'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { attendanceDays } from '@/db/schema';
import { and, eq } from 'drizzle-orm';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function checkIn(employeeId: string, tenantId: string, timestamp: string) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');

  const jwtTenant = (user.user_metadata as Record<string, string>)?.tenant_id;
  if (jwtTenant !== tenantId) throw new Error('Unauthorized');

  const workDate = timestamp.slice(0, 10);

  const [existing] = await db.select().from(attendanceDays)
    .where(and(eq(attendanceDays.employee_id, employeeId), eq(attendanceDays.tenant_id, tenantId), eq(attendanceDays.work_date, workDate)))
    .limit(1);

  if (existing) {
    if (existing.check_in) return; // already checked in
    await db.update(attendanceDays).set({ check_in: timestamp, status: 'present', updated_at: new Date().toISOString() })
      .where(eq(attendanceDays.id, existing.id));
  } else {
    await db.insert(attendanceDays).values({
      tenant_id: tenantId, employee_id: employeeId, work_date: workDate,
      check_in: timestamp, status: 'present', source: 'self',
    });
  }

  revalidatePath('/attendance');
}

export async function checkOut(employeeId: string, tenantId: string, timestamp: string) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');

  const jwtTenant = (user.user_metadata as Record<string, string>)?.tenant_id;
  if (jwtTenant !== tenantId) throw new Error('Unauthorized');

  const workDate = timestamp.slice(0, 10);

  const [existing] = await db.select().from(attendanceDays)
    .where(and(eq(attendanceDays.employee_id, employeeId), eq(attendanceDays.tenant_id, tenantId), eq(attendanceDays.work_date, workDate)))
    .limit(1);

  if (!existing?.check_in) throw new Error('Must check in first');

  const checkInDate = new Date(existing.check_in);
  const checkOutDate = new Date(timestamp);
  const minutesWorked = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / 60000);

  await db.update(attendanceDays)
    .set({ check_out: timestamp, minutes_worked: minutesWorked, updated_at: new Date().toISOString() })
    .where(eq(attendanceDays.id, existing.id));

  revalidatePath('/attendance');
}

interface RegulariseInput {
  employeeId: string;
  tenantId: string;
  date: string;
  checkIn: string;
  checkOut: string;
  note: string;
}

export async function regularise(input: RegulariseInput) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Unauthenticated');

  const jwtTenant = (user.user_metadata as Record<string, string>)?.tenant_id;
  if (jwtTenant !== input.tenantId) throw new Error('Unauthorized');

  const checkInTs = `${input.date}T${input.checkIn}:00+05:30`;
  const checkOutTs = `${input.date}T${input.checkOut}:00+05:30`;
  const minutesWorked = Math.round((new Date(checkOutTs).getTime() - new Date(checkInTs).getTime()) / 60000);

  const [existing] = await db.select().from(attendanceDays)
    .where(and(eq(attendanceDays.employee_id, input.employeeId), eq(attendanceDays.tenant_id, input.tenantId), eq(attendanceDays.work_date, input.date)))
    .limit(1);

  if (existing) {
    await db.update(attendanceDays)
      .set({
        check_in: checkInTs, check_out: checkOutTs, minutes_worked: minutesWorked,
        status: 'present', source: 'regularised',
        notes: input.note, updated_at: new Date().toISOString(),
        regularised_by: user.id, regularised_at: new Date().toISOString(),
      })
      .where(eq(attendanceDays.id, existing.id));
  } else {
    await db.insert(attendanceDays).values({
      tenant_id: input.tenantId, employee_id: input.employeeId, work_date: input.date,
      check_in: checkInTs, check_out: checkOutTs, minutes_worked: minutesWorked,
      status: 'present', source: 'regularised',
      notes: input.note, regularised_by: user.id, regularised_at: new Date().toISOString(),
    });
  }

  revalidatePath('/attendance');
}
