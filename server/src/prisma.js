const { PrismaClient } = require('@prisma/client');

const prisma = global.__fitstudioPrisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') global.__fitstudioPrisma = prisma;

module.exports = prisma;
