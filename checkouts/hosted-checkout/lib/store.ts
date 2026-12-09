import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), ".data");

/**
 * One JSON file per collection under `.data/`, so the example runs without a
 * database. Replace it with your own persistence: callers only use `get`,
 * `find`, `insert` and `update`.
 *
 * Writes are serialized inside one Node process only, and serverless hosts
 * (Vercel, Netlify) don't keep files between requests. Fine for local
 * development, not for production.
 */
export function jsonStore<T extends { id: string }>(collection: string) {
  const file = path.join(DATA_DIR, `${collection}.json`);
  let pendingWrite: Promise<unknown> = Promise.resolve();

  async function readAll(): Promise<T[]> {
    try {
      return JSON.parse(await readFile(file, "utf8")) as T[];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return [];
      }
      throw error;
    }
  }

  function write<R>(change: (items: T[]) => R): Promise<R> {
    const run = pendingWrite.then(async () => {
      const items = await readAll();
      const result = change(items);
      await mkdir(DATA_DIR, { recursive: true });
      await writeFile(file, JSON.stringify(items, null, 2));
      return result;
    });
    pendingWrite = run.catch(() => undefined);
    return run;
  }

  return {
    async get(id: string): Promise<T | null> {
      return (await readAll()).find((item) => item.id === id) ?? null;
    },

    async find(predicate: (item: T) => boolean): Promise<T | null> {
      return (await readAll()).find(predicate) ?? null;
    },

    insert(item: T): Promise<T> {
      return write((items) => {
        items.push(item);
        return item;
      });
    },

    update(id: string, patch: Partial<T>): Promise<T> {
      return write((items) => {
        const index = items.findIndex((item) => item.id === id);
        if (index === -1) {
          throw new Error(`No record ${id} in ${collection}`);
        }
        items[index] = { ...items[index], ...patch };
        return items[index];
      });
    },
  };
}
