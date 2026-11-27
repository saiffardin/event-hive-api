import { env } from "./config/env.ts";
import app from "./app.ts";
import { Pool } from "pg";

const main = () => {
  const pool = new Pool({
    connectionString: env.CONNECTION_STRING,
  });

  const initDB = async () => {
    try {
      await pool.query(`
      CREATE TABLE IF NOT EXISTS test_users(
      id SERIAL PRIMARY KEY,
      name VARCHAR(255),
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      age INT,
      is_active BOOLEAN DEFAULT true,
      
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      );
      `);

      console.log("====Database connected!!====");
    } catch (error) {
      console.log(error);
    }
  };

  initDB();

  // =======================

  app.listen(env.PORT, () => {
    console.log(`Server running at http://localhost:${env.PORT}`);
  });
};

main();
