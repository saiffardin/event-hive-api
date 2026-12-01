import { env } from "./config/env";
import { initDB } from "./config/db";
import app from "./app";

const main = () => {
  initDB();

  // =======================

  app.listen(env.PORT, () => {
    console.log(`Server running at http://localhost:${env.PORT}`);
  });
};

main();
