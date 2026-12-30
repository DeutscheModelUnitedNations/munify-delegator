import { client } from '#lib/api/rumbleClient/client';

/** Which of the three registration paths the caller has already taken for this conference. */
export async function fetchExistingRegistrations({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId: string;
}) {
	const forUser = { conference: { id: { eq: conferenceId } }, user: { id: { eq: userId } } };

	const [supervisors, delegationMembers, singleParticipants] = await Promise.all([
		client.subscribe.conferenceSupervisors({ __args: { where: forUser }, id: true }),
		client.subscribe.delegationMembers({ __args: { where: forUser }, id: true }),
		client.subscribe.singleParticipants({ __args: { where: forUser }, id: true })
	]);

	return { supervisors, delegationMembers, singleParticipants };
}
