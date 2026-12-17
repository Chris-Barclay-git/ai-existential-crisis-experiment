// What one database role may do to one table, as checkReadOnlyAccess found it.
export interface TableAccess {
  table: string
  canRead: boolean
  writesAllowed: string[] // the writes that went through: insert, update or delete
}

// The whole check: every table, and whether the role could create a new table.
export interface AccessReport {
  tables: TableAccess[]
  canCreateTable: boolean
  readOnly: boolean // true only when every table reads and no write of any kind went through
}
