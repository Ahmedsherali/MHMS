const { getPrismaClient } = require('../config/database');
const { calculateTotals } = require('../services/pricingService');
const {
  validatePhone,
  validateGuestCount,
  validateDiscountPercent,
  parseDateOnly,
} = require('../utils/validators');

async function getAllCateringOrders(req, res) {
  try {
    const prisma = getPrismaClient();
    const orders = await prisma.cateringOrder.findMany({
      include: { menuPackage: true },
      orderBy: { eventDate: 'desc' },
    });
    return res.json({ success: true, data: orders });
  } catch (error) {
    console.error('Get catering orders error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch catering orders' });
  }
}

async function getCateringOrderById(req, res) {
  try {
    const prisma = getPrismaClient();
    const order = await prisma.cateringOrder.findUnique({
      where: { id: Number(req.params.id) },
      include: { menuPackage: true },
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Catering order not found' });
    }

    return res.json({ success: true, data: order });
  } catch (error) {
    console.error('Get catering order error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch catering order' });
  }
}

async function createCateringOrder(req, res) {
  try {
    const {
      customerName,
      phone,
      eventDate,
      guestCount,
      menuPackageId,
      isAC,
      discountPercent,
      notes,
    } = req.body;

    if (!customerName || !phone || !eventDate || !guestCount || !menuPackageId) {
      return res.status(400).json({
        success: false,
        message: 'Customer name, phone, event date, guest count, and menu package are required',
      });
    }

    const phoneCheck = validatePhone(phone);
    if (!phoneCheck.valid) {
      return res.status(400).json({ success: false, message: phoneCheck.message });
    }

    const guestCheck = validateGuestCount(guestCount);
    if (!guestCheck.valid) {
      return res.status(400).json({ success: false, message: guestCheck.message });
    }

    const discountCheck = validateDiscountPercent(discountPercent);
    if (!discountCheck.valid) {
      return res.status(400).json({ success: false, message: discountCheck.message });
    }

    const dateCheck = parseDateOnly(eventDate);
    if (!dateCheck.valid) {
      return res.status(400).json({ success: false, message: dateCheck.message });
    }

    const totals = await calculateTotals({
      packageType: 'HALL_WITH_CATERING',
      menuPackageId: Number(menuPackageId),
      guestCount: guestCheck.value,
      isAC: Boolean(isAC),
      discountPercent: discountCheck.value,
    });

    const prisma = getPrismaClient();
    const order = await prisma.cateringOrder.create({
      data: {
        customerName,
        phone,
        eventDate: dateCheck.value,
        guestCount: guestCheck.value,
        menuPackageId: Number(menuPackageId),
        isAC: Boolean(isAC),
        discountPercent: discountCheck.value,
        estimatedTotal: totals.estimatedTotal,
        discountAmount: totals.discountAmount,
        finalTotal: totals.finalTotal,
        notes: notes || null,
      },
      include: { menuPackage: true },
    });

    return res.status(201).json({ success: true, data: order });
  } catch (error) {
    console.error('Create catering order error:', error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Failed to create catering order' });
  }
}

async function updateCateringOrder(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.cateringOrder.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Catering order not found' });
    }

    const guestCheck = validateGuestCount(req.body.guestCount ?? existing.guestCount);
    if (!guestCheck.valid) {
      return res.status(400).json({ success: false, message: guestCheck.message });
    }

    if (req.body.phone !== undefined) {
      const phoneCheck = validatePhone(req.body.phone);
      if (!phoneCheck.valid) {
        return res.status(400).json({ success: false, message: phoneCheck.message });
      }
    }

    const discountCheck = validateDiscountPercent(req.body.discountPercent ?? existing.discountPercent);
    if (!discountCheck.valid) {
      return res.status(400).json({ success: false, message: discountCheck.message });
    }

    let eventDate = existing.eventDate;
    if (req.body.eventDate !== undefined) {
      const dateCheck = parseDateOnly(req.body.eventDate);
      if (!dateCheck.valid) {
        return res.status(400).json({ success: false, message: dateCheck.message });
      }
      eventDate = dateCheck.value;
    }

    const menuPackageId = req.body.menuPackageId !== undefined
      ? Number(req.body.menuPackageId)
      : existing.menuPackageId;

    const isAC = req.body.isAC !== undefined ? Boolean(req.body.isAC) : existing.isAC;

    const totals = await calculateTotals({
      packageType: 'HALL_WITH_CATERING',
      menuPackageId,
      guestCount: guestCheck.value,
      isAC,
      discountPercent: discountCheck.value,
    });

    const order = await prisma.cateringOrder.update({
      where: { id },
      data: {
        ...(req.body.customerName !== undefined && { customerName: req.body.customerName }),
        ...(req.body.phone !== undefined && { phone: req.body.phone }),
        eventDate,
        guestCount: guestCheck.value,
        menuPackageId,
        isAC,
        discountPercent: discountCheck.value,
        estimatedTotal: totals.estimatedTotal,
        discountAmount: totals.discountAmount,
        finalTotal: totals.finalTotal,
        ...(req.body.notes !== undefined && { notes: req.body.notes }),
      },
      include: { menuPackage: true },
    });

    return res.json({ success: true, data: order });
  } catch (error) {
    console.error('Update catering order error:', error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Failed to update catering order' });
  }
}

async function deleteCateringOrder(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.cateringOrder.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Catering order not found' });
    }

    await prisma.cateringOrder.delete({ where: { id } });
    return res.json({ success: true, message: 'Catering order deleted successfully' });
  } catch (error) {
    console.error('Delete catering order error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete catering order' });
  }
}

module.exports = {
  getAllCateringOrders,
  getCateringOrderById,
  createCateringOrder,
  updateCateringOrder,
  deleteCateringOrder,
};
