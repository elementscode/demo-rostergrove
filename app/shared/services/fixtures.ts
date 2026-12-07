/**
 * Rows for tests. Tests roll back, so nothing here outlives the test that
 * made it.
 */
import { session, db } from "@elements/app";
import { Shift } from "#app/shared/services/shifts";

export function makeUser(name: string, role: "volunteer" | "coordinator" = "volunteer"): string {
  // A random suffix, so parallel test files never insert the same unique email.
  let email = `${name.toLowerCase().replace(/\s+/g, ".")}.${crypto.randomUUID().slice(0, 8)}@test.example`;

  return db.query<{ id: string }>`
    insert into users (name, email, phone, passwordHash, role)
    values (${name}, ${email}, '3125550000', crypt('password1', gen_salt('bf', 4)), ${role})
    returning id
  `.firstOrThrow().id;
}

export function emailOf(userId: string): string {
  return db.query<{ email: string }>`select email from users where id = ${userId}`.firstOrThrow().email;
}

export function signInAs(userId: string) {
  let user = db.query<{ name: string; role: "volunteer" | "coordinator" }>`select name, role from users where id = ${userId}`.firstOrThrow();
  session.login({ userId, userName: user.name, role: user.role });
}

export function makeShift(opts: { capacity?: number; startsInHours?: number; startsAt?: Date; hours?: number } = {}): Shift {
  let start = opts.startsAt ?? new Date(Date.now() + (opts.startsInHours ?? 48) * 3_600_000);
  let end = new Date(start.getTime() + (opts.hours ?? 3) * 3_600_000);

  return db.query<Shift>`
    insert into shifts (kind, startsAt, endsAt, location, capacity)
    values ('sorting', ${start}, ${end}, 'Test Warehouse', ${opts.capacity ?? 2})
    returning *
  `.firstOrThrow();
}

export function statusOf(shiftId: string, userId: string): string | undefined {
  return db.query<{ status: string }>`select status from signups where shiftId = ${shiftId} and userId = ${userId}`.first()?.status;
}
