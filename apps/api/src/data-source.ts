import "reflect-metadata";
import "dotenv/config";
import { DataSource } from "typeorm";
import { entities } from "./entities";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities,
  migrations: [],
  synchronize: false,
  logging: process.env.NODE_ENV !== "production" ? ["error", "warn"] : ["error"],
});
