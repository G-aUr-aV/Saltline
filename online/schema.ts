import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core'

// A single best per anonymous browser, activity and difficulty.
// Higher tie values always win. Shots and deaths are stored negated.
export const scores = sqliteTable('scores', {
  mode: text().notNull(),
  difficulty: integer().notNull(),
  owner: text().notNull(),
  score: integer().notNull(),
  tie: integer().notNull(),
  achieved: integer().notNull(),
}, (t) => [
  primaryKey({ columns: [t.mode, t.difficulty, t.owner] }),
  index('standings').on(t.mode, t.difficulty, t.score, t.tie, t.achieved),
])

export const profiles = sqliteTable('profiles', {
  owner: text().primaryKey(),
  name: text().notNull(),
})
