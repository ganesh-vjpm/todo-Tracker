import db from '../config/db';

const DEFAULT_CATEGORIES = ['Work', 'Personal', 'Health', 'Learning', 'Finance'];
const CATEGORY_COLOURS: Record<string, string> = {
  Work: '#4f46e5', Personal: '#10b981', Health: '#ef4444', Learning: '#f59e0b', Finance: '#8b5cf6',
};

export async function getById(userId: string) {
  const user = await db('users').where({ id: userId }).first();
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });
  const { password_hash: _, ...safe } = user;
  return safe;
}

export async function update(userId: string, body: Record<string, unknown>) {
  const allowed = ['name', 'avatar_url', 'timezone', 'preferences', 'onboarding_completed'];
  const data = Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)));

  // NOTIF-10: if timezone changed, note it so scheduler uses new tz next minute
  const previousUser = await db('users').where({ id: userId }).select('timezone').first();
  const timezoneChanged = data.timezone && data.timezone !== previousUser?.timezone;

  const [user] = await db('users').where({ id: userId }).update({ ...data, updated_at: new Date() }).returning('*');
  const { password_hash: _, ...safe } = user;

  if (timezoneChanged) {
    console.log(`[User] Timezone changed to ${data.timezone} for user ${userId} — cron jobs will auto-apply next minute`);
  }

  return safe;
}

export async function deleteAccount(userId: string): Promise<void> {
  await db('users').where({ id: userId }).update({ delete_requested_at: new Date() });
}

// CAT-08: seed default categories for new users
export async function seedDefaultCategories(userId: string): Promise<void> {
  const existing = await db('tags').where({ user_id: userId }).count('id as c').first();
  if (Number(existing?.c ?? 0) > 0) return; // already has tags

  const inserts = DEFAULT_CATEGORIES.map((name) => ({
    user_id: userId,
    name,
    colour: CATEGORY_COLOURS[name] ?? '#6b7280',
  }));
  await db('tags').insert(inserts).onConflict(['user_id', 'name']).ignore();
}
