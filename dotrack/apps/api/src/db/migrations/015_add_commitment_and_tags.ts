import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // TODO-02: commitment_statement on todos
  await knex.schema.alterTable('todos', (t) => {
    t.text('commitment_statement').nullable();
  });

  // CAT-01–08 / TODO-10: tags
  await knex.schema.createTable('tags', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('name', 100).notNullable();
    t.string('colour', 20).notNullable().defaultTo('#6b7280');
    t.timestamps(true, true);
    t.unique(['user_id', 'name']);
  });

  await knex.schema.createTable('todo_tags', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('todo_id').notNullable().references('id').inTable('todos').onDelete('CASCADE');
    t.uuid('tag_id').notNullable().references('id').inTable('tags').onDelete('CASCADE');
    t.unique(['todo_id', 'tag_id']);
  });

  // DASH-10: daily intentions
  await knex.schema.createTable('daily_intentions', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('date', 10).notNullable(); // YYYY-MM-DD
    t.text('intention').notNullable();
    t.timestamps(true, true);
    t.unique(['user_id', 'date']);
  });

  // TODO-11: templates
  await knex.schema.createTable('templates', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('name', 255).notNullable();
    t.enum('goal_type', ['habit', 'task', 'project']).notNullable();
    t.text('description').nullable();
    t.enum('priority', ['high', 'medium', 'low']).notNullable().defaultTo('medium');
    t.string('category', 100).nullable();
    t.text('commitment_statement').nullable();
    t.jsonb('day_plans_json').notNullable().defaultTo('[]');
    t.jsonb('sub_todos_json').notNullable().defaultTo('[]');
    t.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('templates');
  await knex.schema.dropTableIfExists('daily_intentions');
  await knex.schema.dropTableIfExists('todo_tags');
  await knex.schema.dropTableIfExists('tags');
  await knex.schema.alterTable('todos', (t) => {
    t.dropColumn('commitment_statement');
  });
}
