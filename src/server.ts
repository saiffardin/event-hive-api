import { env } from "./config/env";
import { initDB } from "./config/db";
import app from "./app";

const main = async () => {
  try {
    await initDB();

    app.listen(env.PORT, () => {
      console.log(`Server running at http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

main();
