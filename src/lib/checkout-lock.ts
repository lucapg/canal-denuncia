// Serializa checkouts por empresa dentro do processo. O checkout também usa uma
// chave idempotente no POST do Asaas para cobrir retries após timeout.
const locks = new Map<string, Promise<void>>();

export async function withCompanyCheckoutLock<T>(
  companyId: string,
  operation: () => Promise<T>,
): Promise<T> {
  const previous = locks.get(companyId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  locks.set(companyId, current);
  await previous;
  try {
    return await operation();
  } finally {
    release();
    if (locks.get(companyId) === current) locks.delete(companyId);
  }
}
