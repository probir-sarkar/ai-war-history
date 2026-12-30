import { index, primaryKey, sqliteTable, unique } from 'drizzle-orm/sqlite-core'

import type { BattleCasualties } from '../api/schema'

export type Theatre = 'Air' | 'Land' | 'Sea'

/**
 * D1 (SQLite) schema, migrated from the original Postgres schema.
 * Dialect differences handled here:
 * - enums and Postgres arrays: `theatres` is a JSON text column
 *   ('["Air","Land"]') instead of a `theatres` enum column array.
 * - jsonb: `casualties` is JSON text with a $type for typed access.
 * - serial: ids are plain INTEGER PRIMARY KEY (data carries the Postgres ids).
 */
export const battles = sqliteTable(
  'battles',
  (t) => ({
    id: t.integer().primaryKey(),
    name: t.text('name').notNull(),
    year: t.integer('year').notNull(),
    latitude: t.real('latitude').notNull(),
    longitude: t.real('longitude').notNull(),
    scale: t.integer('scale'),
    massacre: t.integer('massacre', { mode: 'boolean' }),
    theatres: t.text('theatres', { mode: 'json' }).$type<Theatre[]>(),
    summary: t.text('summary'),
    casualties: t
      .text('casualties', { mode: 'json' })
      .$type<BattleCasualties>(),
    countryId: t.integer('country_id').references(() => countries.id),
    winnerId: t.integer('winner_id').references(() => countries.id),
    loserId: t.integer('loser_id').references(() => countries.id),
    warId: t
      .integer('war_id')
      .notNull()
      .references(() => wars.id),
  }),
  (t) => [
    unique('battles_name_year_unique').on(t.name, t.year),
    index('battles_year_idx').on(t.year),
    // Composite covers warId equality AND the (year, id) sort used when
    // listing a war's battles, so the index serves filter + order together.
    index('battles_war_year_id_idx').on(t.warId, t.year, t.id),
    index('battles_country_idx').on(t.countryId),
    index('battles_winner_idx').on(t.winnerId),
    index('battles_loser_idx').on(t.loserId),
  ],
)

export const wars = sqliteTable('wars', (t) => ({
  id: t.integer().primaryKey(),
  name: t.text('name').notNull().unique(),
  summary: t.text('summary'),
}))

export const countries = sqliteTable('countries', (t) => ({
  id: t.integer().primaryKey(),
  name: t.text('name').notNull().unique(),
}))

export const participants = sqliteTable('participants', (t) => ({
  id: t.integer().primaryKey(),
  name: t.text('name').notNull().unique(),
}))

export const battlesToParticipants = sqliteTable(
  'battles_to_participants',
  (t) => ({
    battleId: t
      .integer('battle_id')
      .notNull()
      .references(() => battles.id),
    participantId: t
      .integer('participant_id')
      .notNull()
      .references(() => participants.id),
  }),
  (t) => [
    primaryKey({
      columns: [t.battleId, t.participantId],
    }),
    index('b2p_participant_idx').on(t.participantId),
  ],
)
