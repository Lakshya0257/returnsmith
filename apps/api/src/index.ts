import { AppDataSource } from "./data-source";

async function main() {
  await AppDataSource.initialize();
  console.log("Database connected");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
