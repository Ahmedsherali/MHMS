const { getPrismaClient } = require('../config/database');

function toNumber(value) {
  return Number(value);
}

function roundMoney(value) {
  return Math.round(value * 100) / 100;
}

async function getPricingSettings() {
  try {
    const prisma = getPrismaClient();
    let settings = await prisma.pricingSetting.findFirst();

    if (!settings) {
      settings = await prisma.pricingSetting.create({
        data: {
          hallOnlyBasePrice: 500,
          acSurchargePerHead: 100,
        },
      });
    }

    return settings;
  } catch (error) {
    console.error('Failed to fetch pricing settings:', error);
    throw error;
  }
}

async function resolvePerHeadPrice({ packageType, menuPackageId }) {
  try {
    const settings = await getPricingSettings();

    if (packageType === 'HALL_ONLY') {
      return toNumber(settings.hallOnlyBasePrice);
    }

    if (!menuPackageId) {
      const err = new Error('Menu package is required for HALL_WITH_CATERING');
      err.statusCode = 400;
      throw err;
    }

    const prisma = getPrismaClient();
    const menuPackage = await prisma.menuPackage.findUnique({
      where: { id: Number(menuPackageId) },
    });

    if (!menuPackage || !menuPackage.isActive) {
      const err = new Error('Selected menu package not found or inactive');
      err.statusCode = 404;
      throw err;
    }

    return toNumber(menuPackage.pricePerHead);
  } catch (error) {
    console.error('Failed to resolve per-head price:', error);
    throw error;
  }
}

async function calculateTotals({ packageType, menuPackageId, guestCount, isAC, discountPercent }) {
  try {
    const settings = await getPricingSettings();
    const perHead = await resolvePerHeadPrice({ packageType, menuPackageId });
    const acSurcharge = isAC ? toNumber(settings.acSurchargePerHead) : 0;
    const ratePerHead = perHead + acSurcharge;

    const estimatedTotal = roundMoney(ratePerHead * guestCount);
    const discountAmount = roundMoney(estimatedTotal * (discountPercent / 100));
    const finalTotal = roundMoney(estimatedTotal - discountAmount);

    return {
      perHead,
      acSurcharge,
      ratePerHead,
      estimatedTotal,
      discountAmount,
      finalTotal,
    };
  } catch (error) {
    console.error('Failed to calculate totals:', error);
    throw error;
  }
}

module.exports = {
  getPricingSettings,
  resolvePerHeadPrice,
  calculateTotals,
  roundMoney,
};
