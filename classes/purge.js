const TWO_WEEKS = 14 * 24 * 60 * 60_000;
const MAX_SCAN = 1000;

/**
 * Deletes up to `amount` recent messages. Discord does not allow bulk deletion after two weeks,
 * so older messages are left alone.
 * @param {any} channel
 * @param {number} amount
 * @param {{ before?: string, filter?: (message: any) => boolean }} [options] `before` is a message or interaction id
 * @returns {Promise<any[]>} the deleted messages
 */
async function purge(channel, amount, { before, filter = () => true } = {}) {
  const matches = [];
  let cursor = before;
  for (let scanned = 0; scanned < MAX_SCAN && matches.length < amount; ) {
    const batch = await channel.messages.fetch({ limit: 100, before: cursor });
    if (!batch.size) break;
    scanned += batch.size;
    cursor = batch.lastKey();
    const recent = [...batch.values()].filter((message) => Date.now() - message.createdTimestamp < TWO_WEEKS - 60_000);
    matches.push(...recent.filter((message) => !message.pinned && filter(message)));
    if (recent.length < batch.size) break;
  }
  const targets = matches.slice(0, amount);
  for (let i = 0; i < targets.length; i += 100) await channel.bulkDelete(targets.slice(i, i + 100), true);
  return targets;
}

module.exports = { purge };
