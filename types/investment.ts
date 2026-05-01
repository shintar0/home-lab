import { investmentTrusts } from "../db/schema/investment.js";

export type InvestmentTrust = typeof investmentTrusts.$inferSelect;
