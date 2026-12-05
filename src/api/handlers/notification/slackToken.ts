import { createSecretBox } from '#api/services/secretBox';

/** A Slack bot token at rest, encrypted under a key of its own (`#api/services/secretBox`). */
const box = createSecretBox('munify-slack-token-1');

export const encryptSlackToken = (token: string) => box.seal(token);

export const decryptSlackToken = (ciphertext: string) => box.open(ciphertext);
