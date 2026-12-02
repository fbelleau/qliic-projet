export const MICROBLOCKS_RUN_URL_PREFIX = 'https://microblocks.fun/run/microblocks.html#scripts=';

/**
 * Builds a MicroBlocks Web IDE URL that opens the serialized .ubp project directly:
 * https://microblocks.fun/run/microblocks.html#scripts=<encoded source>
 */
export function buildMicroBlocksUrl(ubpSource: string): string {
  return `${MICROBLOCKS_RUN_URL_PREFIX}${encodeURIComponent(ubpSource)}`;
}
