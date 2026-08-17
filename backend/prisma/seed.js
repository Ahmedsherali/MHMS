const bcrypt = require('bcryptjs');
const { getPrismaClient, disconnectDatabase } = require('../src/config/database');

async function main() {
  try {
    const prisma = getPrismaClient();

    const adminUsername = process.env.ADMIN_USERNAME?.trim();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminUsername || !adminPassword) {
      throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD must be set before running the database seed.');
    }

    const passwordHash = await bcrypt.hash(adminPassword, 12);

    await prisma.admin.upsert({
      where: { username: adminUsername },
      update: { passwordHash },
      create: { username: adminUsername, passwordHash },
    });

    await prisma.hall.upsert({
      where: { id: 1 },
      update: {},
      create: {
        name: 'Main Marriage Hall',
        description: 'Primary hall for evening and night events',
        isActive: true,
      },
    });

    const existingSettings = await prisma.pricingSetting.findFirst();
    if (!existingSettings) {
      await prisma.pricingSetting.create({
        data: {
          hallOnlyBasePrice: 500,
          acSurchargePerHead: 100,
        },
      });
    }

    const menuPackages = [
      {
        name: 'Chicken Rice & Chicken Qorma',
        description: 'Hall with catering - chicken combo',
        pricePerHead: 900,
      },
      {
        name: 'Chicken Rice & Beef Qorma',
        description: 'Hall with catering - beef combo',
        pricePerHead: 1200,
      },
    ];

    for (const pkg of menuPackages) {
      const existing = await prisma.menuPackage.findFirst({
        where: { name: pkg.name },
      });
      if (!existing) {
        await prisma.menuPackage.create({ data: pkg });
      }
    }

    console.log('Seed completed successfully.');
    console.log(`Admin username: ${adminUsername}`);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  } finally {
    try {
      await disconnectDatabase();
    } catch (error) {
      console.error('Failed to disconnect after seed:', error);
      process.exit(1);
    }
  }
}

main();
