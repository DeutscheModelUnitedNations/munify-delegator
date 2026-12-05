import { convertAllConferences } from '#api/handlers/conferenceDocument/documentConversion';
import { logger } from '#lib/logger';
import { databaseConfig } from './config';

/**
 * Turns the paper registration of every conference not converted yet into application documents
 * (`documentConversion.ts`). Run once after the release that brings the documents; a later run
 * finds nothing left and does nothing.
 */
export async function runConvertDocuments() {
	databaseConfig();
	const converted = await convertAllConferences();
	logger.info('Converted conferences to application documents', { converted });
}
