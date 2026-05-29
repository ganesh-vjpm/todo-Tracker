import db from '../config/db';

// ─── CSV helpers ────────────────────────────────────────────────────────────

function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowsToCsv(headers: string[], rows: Record<string, unknown>[]): string {
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsv(row[h])).join(','));
  }
  return lines.join('\n');
}

// ─── PDF helpers ─────────────────────────────────────────────────────────────

async function buildPdf(content: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  const PDFDocument = require('pdfkit');
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    content(doc);
    doc.end();
  });
}

// ─── Exports ─────────────────────────────────────────────────────────────────

export async function todoToCsv(todoId: string, userId: string, _filters: Record<string, string>): Promise<string> {
  await assertOwnership(todoId, userId);
  const rows = await db('daily_checkins').where({ todo_id: todoId }).orderBy('date', 'asc');
  return rowsToCsv(
    ['date', 'actual_progress', 'progress_points', 'daily_status', 'state', 'daily_note'],
    rows
  );
}

export async function todoToPdf(todoId: string, userId: string, _filters: Record<string, string>): Promise<Buffer> {
  await assertOwnership(todoId, userId);
  const todo = await db('todos').where({ id: todoId }).first();
  const checkIns = await db('daily_checkins').where({ todo_id: todoId }).orderBy('date', 'asc');
  const streak = await db('streak_records').where({ todo_id: todoId }).first();

  return buildPdf((doc) => {
    doc.fontSize(20).font('Helvetica-Bold').text(`DoTrack — ${todo.title}`, { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(11).font('Helvetica').text(`Goal type: ${todo.goal_type}  |  Priority: ${todo.priority}  |  Status: ${todo.status}`);
    doc.text(`Due: ${todo.due_date}  |  Current streak: ${streak?.current_streak ?? 0}  |  Longest: ${streak?.longest_streak ?? 0}`);
    doc.moveDown();
    doc.fontSize(13).font('Helvetica-Bold').text('Daily Check-ins');
    doc.moveDown(0.3);

    for (const ci of checkIns) {
      doc.fontSize(10).font('Helvetica-Bold').text(`${ci.date}  [${ci.state}]  ${ci.daily_status}`, { continued: false });
      doc.font('Helvetica').text(`  Progress: ${ci.actual_progress}%  |  Points: ${ci.progress_points}/10${ci.daily_note ? `  |  Note: ${ci.daily_note}` : ''}`);
      doc.moveDown(0.2);
    }

    if (checkIns.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor('grey').text('No check-ins recorded yet.');
    }
  });
}

export async function allToCsv(userId: string, _filters: Record<string, string>): Promise<string> {
  const todos = await db('todos').where({ user_id: userId }).whereNull('deleted_at').orderBy('created_at', 'desc');
  const checkIns = await db('daily_checkins')
    .join('todos', 'todos.id', 'daily_checkins.todo_id')
    .where('todos.user_id', userId)
    .select(
      'daily_checkins.date',
      'todos.title as todo_title',
      'todos.goal_type',
      'daily_checkins.actual_progress',
      'daily_checkins.progress_points',
      'daily_checkins.daily_status',
      'daily_checkins.state',
      'daily_checkins.daily_note'
    )
    .orderBy('daily_checkins.date', 'desc');

  const sections: string[] = [];

  sections.push('=== TODOS ===');
  sections.push(rowsToCsv(['id', 'title', 'goal_type', 'priority', 'status', 'due_date', 'created_at'], todos));

  sections.push('\n=== CHECK-INS ===');
  sections.push(rowsToCsv(
    ['date', 'todo_title', 'goal_type', 'actual_progress', 'progress_points', 'daily_status', 'state', 'daily_note'],
    checkIns
  ));

  return sections.join('\n');
}

export async function allToPdf(userId: string, _filters: Record<string, string>): Promise<Buffer> {
  const todos = await db('todos').where({ user_id: userId }).whereNull('deleted_at').orderBy('created_at', 'desc');
  const checkIns = await db('daily_checkins')
    .join('todos', 'todos.id', 'daily_checkins.todo_id')
    .where('todos.user_id', userId)
    .select('daily_checkins.*', 'todos.title as todo_title')
    .orderBy('daily_checkins.date', 'desc');

  return buildPdf((doc) => {
    doc.fontSize(22).font('Helvetica-Bold').text('DoTrack — Full Export', { align: 'center' });
    doc.moveDown();

    doc.fontSize(14).font('Helvetica-Bold').text('Todos Summary');
    doc.moveDown(0.3);
    for (const t of todos) {
      doc.fontSize(10).font('Helvetica-Bold').text(`${t.title}  [${t.status}]  ${t.priority} priority`);
      doc.font('Helvetica').text(`  Type: ${t.goal_type}  |  Due: ${t.due_date}`);
      doc.moveDown(0.2);
    }

    doc.addPage();
    doc.fontSize(14).font('Helvetica-Bold').text('Check-ins History');
    doc.moveDown(0.3);
    for (const ci of checkIns) {
      doc.fontSize(10).font('Helvetica-Bold').text(`${ci.date}  ${(ci as { todo_title: string }).todo_title}  [${ci.state}]`);
      doc.font('Helvetica').text(`  Progress: ${ci.actual_progress}%  |  Points: ${ci.progress_points}/10  |  Mood: ${ci.daily_status}${ci.daily_note ? `  |  ${ci.daily_note}` : ''}`);
      doc.moveDown(0.2);
    }
  });
}

async function assertOwnership(todoId: string, userId: string) {
  const todo = await db('todos').where({ id: todoId, user_id: userId }).first();
  if (!todo) throw Object.assign(new Error('Todo not found'), { status: 404 });
}
