import { env } from 'cloudflare:workers';
import coreSql from '../../migrations/0001-core.sql?raw';
import detailSql from '../../migrations/0002-listing-detail.sql?raw';
import subcategoriesSql from '../../migrations/0003-subcategories.sql?raw';
import importFieldsSql from '../../migrations/0004-import-fields.sql?raw';
import taxonomySql from '../../seeds/taxonomy.sql?raw';
import demoListingsSql from '../fixtures/demo-listings.sql?raw';

// node:fs in workerd only sees a virtual /bundle root on Windows, so SQL is
// imported as text through Vite instead. D1.exec expects one statement per line.
function statements(sql: string): string[] {
  return sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean);
}

await env.DB.batch([
  ...statements(coreSql),
  ...statements(detailSql),
  ...statements(subcategoriesSql),
  ...statements(importFieldsSql),
  ...statements(taxonomySql),
  ...statements(demoListingsSql),
].map((statement) => env.DB.prepare(statement)));
