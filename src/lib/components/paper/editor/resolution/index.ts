// Main exports - using the library wrapper
export { default as ResolutionEditor } from './ResolutionEditorWrapper.svelte';

// Re-export types and utilities from the library
export {
	// Components
	ResolutionPreview,
	// Types
	type Resolution,
	type ClauseBlock,
	type SubClause,
	type ResolutionHeaderData,
	// Validation and migration
	validateResolution,
	migrateResolution,
	// RES-Markup exchange language
	serialize,
	// Factory functions
	createEmptyResolution,
	createEmptyOperativeClause,
	createEmptyPreambleClause,
	createEmptySubClause,
	createTextBlock,
	createSubclausesBlock,
	// Label generation
	getSubClauseLabel,
	toRoman,
	toLetter,
	toLowerRoman,
	MAX_SUBCLAUSE_DEPTH,
	// Utilities
	isClauseEmpty,
	getFirstTextContent,
	hasSubclauses,
	getAllTextContent,
	// Block manipulation
	mergeTextBlocks,
	mergeSubclausesBlocks,
	cleanupBlocks,
	subClauseToOperativeClause,
	findLastSubclausesBlockIndex,
	appendNestedSubClause
} from '@deutschemodelunitednations/munify-resolution-editor';
