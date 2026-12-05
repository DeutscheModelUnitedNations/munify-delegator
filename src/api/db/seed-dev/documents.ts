import { DOCUMENT_TEMPLATES } from '../seed-data/documentTemplates';
import { EMPTY_DOCUMENT_CONTENT, mapDocumentLinks } from '#lib/documents/schema';
import { STEP_DEFAULTS } from '#lib/documents/steps';
import type { SeedBatch } from './batch';
import type { ConferenceSeed } from './context';

/** The global application documents, as the release converting the postal registration inserts them. */
export function addDocumentTemplates(batch: SeedBatch) {
	batch.documentTemplate.push(...DOCUMENT_TEMPLATES);
}

/** Every template copied into the conference as an unpublished draft, its links on the copies. */
export function addConferenceDocuments(cs: ConferenceSeed) {
	const copyId = (templateId: string) => cs.rowId(`document-${templateId}`);
	const templateIds = new Set(DOCUMENT_TEMPLATES.map((t) => t.id));
	for (const template of DOCUMENT_TEMPLATES) {
		cs.world.batch.conferenceDocument.push({
			id: copyId(template.id),
			conferenceId: cs.id,
			templateId: template.id,
			title: template.title,
			kind: template.kind,
			audience: template.audience,
			condition: template.condition,
			conditionFacts: template.conditionFacts,
			needsGuardianSignature: template.needsGuardianSignature,
			guardianCount: template.guardianCount,
			guardianText: template.guardianText,
			sortOrder: template.sortOrder,
			draftContent: mapDocumentLinks({
				content: template.content,
				target: (id) => (templateIds.has(id) ? copyId(id) : undefined)
			})
		});
	}
}

/** The rows of the flow's fixed steps, as a new conference gets them. */
export function addStepDocuments(cs: ConferenceSeed) {
	for (const step of STEP_DEFAULTS) {
		cs.world.batch.conferenceDocument.push({
			id: cs.rowId(`document-step-${step.step}`),
			conferenceId: cs.id,
			title: step.title,
			kind: 'REFERENCE',
			audience: [],
			step: step.step,
			sortOrder: step.sortOrder,
			draftContent: EMPTY_DOCUMENT_CONTENT
		});
	}
}
