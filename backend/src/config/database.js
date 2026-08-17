const { PrismaClient } = require('@prisma/client');

let prisma;

function getPrismaClient() {
  try {
    if (!prisma) {
      prisma = new PrismaClient({
        log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
      });
    }
    return prisma;
  } catch (error) {
    console.error('Failed to initialize Prisma client:', error);
    throw error;
  }
}

async function disconnectDatabase() {
  try {
    if (prisma) {
      await prisma.$disconnect();
    }
  } catch (error) {
    console.error('Failed to disconnect Prisma client:', error);
    throw error;
  }
}

module.exports = { getPrismaClient, disconnectDatabase };
