/**
 * Local vs live. On this computer (`next dev` / `next start`) test data may be shown so the
 * flows can be exercised; on Vercel only salon-confirmed data is ever shown.
 */
export const isDeployed = () => Boolean(process.env.VERCEL);
