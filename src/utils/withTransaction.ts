import type { PoolClient } from "pg";
import { pool } from "../config/db";

type cbType<T> = (client: PoolClient) => Promise<T>;

export const withTransaction = async <T>(fn: cbType<T>): Promise<T> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");

    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
