import { sqliteTable, text } from "drizzle-orm/sqlite-core";
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
export const productOverrides = sqliteTable("product_overrides", {
  id: text("id").primaryKey(),
  data: text("data").notNull(),
});
export const orders = sqliteTable("orders", {
  id: text("id").primaryKey(),
  data: text("data").notNull(),
  createdAt: text("created_at").notNull(),
  status: text("status").notNull().default("requested"),
});
