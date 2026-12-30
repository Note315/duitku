/**
 * Duitku SQLite Database Provider
 *
 * Wraps the app root in SQLiteProvider with:
 *   - databaseName="duitku.db" – the persistent database file.
 *   - onInit={initializeDatabase} – runs once on first launch to
 *     create tables, apply migrations, and seed default categories.
 *
 * After the initial migration, user_version is persisted in the
 * database header, so subsequent app launches skip all migration
 * logic and open the database instantly.
 *
 * Usage:
 *   <DatabaseProvider>
 *     <ThemeProvider value={theme}>
 *       <AppTabs />
 *     </ThemeProvider>
 *   </DatabaseProvider>
 */
import { SQLiteProvider } from 'expo-sqlite'
import { DATABASE_NAME } from '@/core/database'
import { initializeDatabase } from '@/core/database/database'

export function DatabaseProvider({ databaseName, children }: {
  databaseName?: string
  children: React.ReactNode
}) {
  return (
    <SQLiteProvider
      databaseName={databaseName || DATABASE_NAME}
      onInit={initializeDatabase}
    >
      {children}
    </SQLiteProvider>
  )
}