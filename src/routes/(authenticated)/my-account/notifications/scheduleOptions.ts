import { m } from '#lib/paraglide/messages';

/** How the summary reaches somebody, as the settings page offers it. */
export const DIGEST_CHANNELS = ['EMAIL', 'SLACK', 'BOTH'] as const;
export type DigestChannel = (typeof DIGEST_CHANNELS)[number];

/** The stored pair of switches as one choice. */
export function digestChannelOf(schedule: { digestEmail: boolean; digestSlack: boolean }) {
	if (schedule.digestEmail && schedule.digestSlack) return 'BOTH';
	return schedule.digestSlack ? 'SLACK' : 'EMAIL';
}

/** The change storing a choice. */
export const digestChannelChange = (channel: DigestChannel) => ({
	digestEmail: channel !== 'SLACK',
	digestSlack: channel !== 'EMAIL'
});

/** How a duration in minutes reads: minutes below an hour, hours from there. */
function duration(minutes: number) {
	return minutes < 60
		? m.notificationsMinutes({ minutes })
		: m.notificationsHours({ hours: minutes / 60 });
}

/** An option of the delay. */
export const delayLabel = (minutes: number) =>
	minutes === 0 ? m.notificationsDelayNone() : duration(minutes);

/** An option of the pause. */
export const cooldownLabel = (minutes: number) =>
	minutes === 0 ? m.notificationsCooldownNone() : duration(minutes);

/**
 * Numbers the saves of each control, so a save that fails late knows whether a newer one of the
 * same control started after it: then it must not put back the old value over the newer one.
 *
 * It also keeps the value the server holds per control, which a failed save puts back. The stored
 * value read when a save starts lags behind this tab's saves until their live updates arrive, so
 * a stored value that is one of this tab's confirmed saves is only their echo (the newer
 * confirmed one stays), an unchanged one says nothing new, and any other one came from elsewhere
 * and is taken over. Saves of one control run one after another (`queue`), so they are confirmed in
 * the order the server stored them.
 */
export function createSaveTickets<K extends object, V>() {
	const latest = new WeakMap<K, number>();
	const confirmed = new WeakMap<K, V>();
	const seen = new WeakMap<K, V>();
	/** This tab's confirmed values per control, oldest first, whose live update is not seen yet. */
	const unechoed = new WeakMap<K, V[]>();
	const running = new WeakMap<K, Promise<unknown>>();
	const notice = ({ control, stored }: { control: K; stored: V }) => {
		if (seen.has(control) && seen.get(control) === stored) return;
		seen.set(control, stored);
		const own = unechoed.get(control) ?? [];
		const echo = own.indexOf(stored);
		if (echo >= 0) {
			// the live update of one of this tab's saves: it and the older ones are through
			unechoed.set(control, own.slice(echo + 1));
			if (!confirmed.has(control)) confirmed.set(control, stored);
			return;
		}
		confirmed.set(control, stored);
		unechoed.set(control, []);
	};
	return {
		/** A new save of `control`, whose stored value reads `stored`: its ticket. */
		take({ control, stored }: { control: K; stored: V }) {
			notice({ control, stored });
			const ticket = (latest.get(control) ?? 0) + 1;
			latest.set(control, ticket);
			return ticket;
		},
		/** Runs `task` once the saves of `control` queued before it are done, failed ones too. */
		queue<T>({ control, task }: { control: K; task: () => Promise<T> }): Promise<T> {
			const previous = running.get(control) ?? Promise.resolve();
			const next = previous.then(task, task);
			running.set(
				control,
				next.catch(() => undefined)
			);
			return next;
		},
		/** The server stored `value` for `control`. */
		confirm({ control, value }: { control: K; value: V }) {
			confirmed.set(control, value);
			unechoed.set(control, [...(unechoed.get(control) ?? []), value]);
		},
		/**
		 * After a failed save: the value to put back, the last confirmed one, or `undefined` when a
		 * newer save of `control` started after `ticket` and must not be overwritten.
		 */
		revertTo({ control, ticket }: { control: K; ticket: number }) {
			return latest.get(control) === ticket ? confirmed.get(control) : undefined;
		}
	};
}
