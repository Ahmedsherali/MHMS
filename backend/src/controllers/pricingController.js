const { getPricingSettings } = require('../services/pricingService');
const { getPrismaClient } = require('../config/database');

async function getPricingSettingsHandler(_req, res) {
  try {
    const settings = await getPricingSettings();
    return res.json({ success: true, data: settings });
  } catch (error) {
    console.error('Get pricing settings error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch pricing settings' });
  }
}

async function updatePricingSettings(req, res) {
  try {
    const { hallOnlyBasePrice, acSurchargePerHead } = req.body;
    const prisma = getPrismaClient();

    let settings = await prisma.pricingSetting.findFirst();
    if (!settings) {
      settings = await prisma.pricingSetting.create({
        data: {
          hallOnlyBasePrice: hallOnlyBasePrice ?? 500,
          acSurchargePerHead: acSurchargePerHead ?? 100,
        },
      });
    } else {
      const data = {};
      if (hallOnlyBasePrice !== undefined) {
        const price = Number(hallOnlyBasePrice);
        if (Number.isNaN(price) || price <= 0) {
          return res.status(400).json({ success: false, message: 'Invalid hall only base price' });
        }
        data.hallOnlyBasePrice = price;
      }
      if (acSurchargePerHead !== undefined) {
        const surcharge = Number(acSurchargePerHead);
        if (Number.isNaN(surcharge) || surcharge < 0) {
          return res.status(400).json({ success: false, message: 'Invalid AC surcharge' });
        }
        data.acSurchargePerHead = surcharge;
      }

      settings = await prisma.pricingSetting.update({
        where: { id: settings.id },
        data,
      });
    }

    return res.json({ success: true, data: settings });
  } catch (error) {
    console.error('Update pricing settings error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update pricing settings' });
  }
}

module.exports = {
  getPricingSettingsHandler,
  updatePricingSettings,
};
