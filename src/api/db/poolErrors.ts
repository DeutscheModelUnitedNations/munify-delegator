import { logger } from '#lib/logger';
import { isConnectionLost } from '#api/services/requestFailure';

type ErrorListener = (error: Error) => void;

/** A pooled connection, as far as its `error` event goes. */
type PooledClient = {
	on(event: 'error', listener: ErrorListener): unknown;
	removeListener(event: 'error', listener: ErrorListener): unknown;
};

/** pg's `Pool`, as far as the events about broken connections go. */
type ConnectionPool<Client extends PooledClient> = {
	on(event: 'error', listener: ErrorListener): unknown;
	on(event: 'acquire', listener: (client: Client) => void): unknown;
	on(event: 'release', listener: (error: Error | undefined, client: Client) => void): unknown;
};

/**
 * A connection the database ends (a restart, a proxy dropping the socket) emits `error`, and an
 * `error` event nobody listens to ends the process. pg-pool listens only while a connection is
 * idle (and re-emits it as the pool's `error`); while a connection is checked out (a transaction
 * waiting on something else, a held advisory lock) nobody did, and a restart killed the process
 * (#832). So each connection also gets a listener from being checked out until it is released.
 * The pool drops a broken connection by itself and opens a new one on the next query.
 *
 * A lost connection is only a warning: a planned restart cuts every connection at once and nothing
 * needs a person (#833). What it breaks is reported where it breaks: the query or transaction
 * running on it fails, and requests failing while Postgres stays away (past a 30 s grace period)
 * are reported once per outage (`#api/services/requestFailure`). Any other connection error is a Sentry issue.
 */
export function listenForPoolErrors<Client extends PooledClient>({
	pool
}: {
	pool: ConnectionPool<Client>;
}) {
	const report = ({ error, checkedOut }: { error: Error; checkedOut: boolean }) => {
		if (isConnectionLost(error)) {
			logger.warn('A database connection was lost', { err: error, checkedOut });
		} else {
			logger.error('A database connection failed', { err: error, checkedOut });
		}
	};

	pool.on('error', (error) => report({ error, checkedOut: false }));

	const checkedOutListeners = new WeakMap<Client, ErrorListener>();
	pool.on('acquire', (client) => {
		if (checkedOutListeners.has(client)) return;
		const listener: ErrorListener = (error) => report({ error, checkedOut: true });
		checkedOutListeners.set(client, listener);
		client.on('error', listener);
	});
	pool.on('release', (_error, client) => {
		const listener = checkedOutListeners.get(client);
		if (!listener) return;
		checkedOutListeners.delete(client);
		client.removeListener('error', listener);
	});
}
