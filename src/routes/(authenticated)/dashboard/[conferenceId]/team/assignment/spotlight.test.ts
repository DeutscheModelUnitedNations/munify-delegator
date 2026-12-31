import { describe, expect, it } from 'vitest';
import { createRoleSpotlight } from './spotlight.svelte';

describe('createRoleSpotlight', () => {
	it('lights the role the pointer enters and clears it on leaving', () => {
		const spotlight = createRoleSpotlight();
		expect(spotlight.roleId).toBeUndefined();
		spotlight.set({ roleId: 'nation-fra', on: true });
		expect(spotlight.roleId).toBe('nation-fra');
		spotlight.set({ roleId: 'nation-fra', on: false });
		expect(spotlight.roleId).toBeUndefined();
	});

	it('keeps the next role lit when the last one reports leaving after it', () => {
		const spotlight = createRoleSpotlight();
		spotlight.set({ roleId: 'nation-fra', on: true });
		spotlight.set({ roleId: 'nation-deu', on: true });
		spotlight.set({ roleId: 'nation-fra', on: false });
		expect(spotlight.roleId).toBe('nation-deu');
	});
});
