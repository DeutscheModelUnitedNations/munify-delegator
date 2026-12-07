import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from '#api/db/schema/index';
import { relations } from '#api/db/relations';
import { listenForPoolErrors } from '#api/db/poolErrors';
import { databaseConfig } from './config';

/**
 * The jobs' own database client. `#api/db/db` would do, but it reads the app's whole private
 * configuration (OIDC, secrets, SMTP) first, and a job should start with nothing but a
 * `DATABASE_URL`.
 */
const { DATABASE_URL: connectionString } = databaseConfig();

export const db = drizzle({ connection: { connectionString }, relations });
listenForPoolErrors({ pool: db.$client });
export { schema };
