const { PrismaClient } = require("@prisma/client");

const globalForPrisma = globalThis;

const prisma = globalForPrisma.__dimodaliPrisma || new PrismaClient();
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__dimodaliPrisma = prisma;
}

module.exports = prisma;
