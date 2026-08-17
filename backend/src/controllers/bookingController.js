const { getPrismaClient } = require('../config/database');
const { calculateTotals } = require('../services/pricingService');
const {
  validatePhone,
  validateShift,
  validateGuestCount,
  validateDiscountPercent,
  validatePackageType,
  parseDateOnly,
} = require('../utils/validators');

async function validateBookingInput(body, isUpdate = false) {
  const errors = [];

  if (!isUpdate || body.phone !== undefined) {
    const phoneCheck = validatePhone(body.phone);
    if (!phoneCheck.valid) errors.push(phoneCheck.message);
  }

  if (!isUpdate || body.shift !== undefined) {
    const shiftCheck = validateShift(body.shift);
    if (!shiftCheck.valid) errors.push(shiftCheck.message);
  }

  if (!isUpdate || body.guestCount !== undefined) {
    const guestCheck = validateGuestCount(body.guestCount);
    if (!guestCheck.valid) errors.push(guestCheck.message);
  }

  if (!isUpdate || body.packageType !== undefined) {
    const pkgCheck = validatePackageType(body.packageType);
    if (!pkgCheck.valid) errors.push(pkgCheck.message);
  }

  if (!isUpdate || body.discountPercent !== undefined) {
    const discountCheck = validateDiscountPercent(body.discountPercent);
    if (!discountCheck.valid) errors.push(discountCheck.message);
  }

  if (!isUpdate || body.date !== undefined) {
    const dateCheck = parseDateOnly(body.date);
    if (!dateCheck.valid) errors.push(dateCheck.message);
  }

  if (!isUpdate) {
    if (!body.hallId) errors.push('Hall is required');
    if (!body.customerName) errors.push('Customer name is required');
    if (!body.date) errors.push('Date is required');
    if (!body.shift) errors.push('Shift is required');
    if (!body.guestCount) errors.push('Guest count is required');
    if (!body.packageType) errors.push('Package type is required');
    if (!body.phone) errors.push('Phone is required');
  }

  if (body.packageType === 'HALL_WITH_CATERING' && !body.menuPackageId) {
    errors.push('Menu package is required for HALL_WITH_CATERING');
  }

  return errors;
}

async function getAllBookings(req, res) {
  try {
    const prisma = getPrismaClient();
    const { date, hallId } = req.query;

    const where = {};
    if (date) {
      const dateCheck = parseDateOnly(date);
      if (!dateCheck.valid) {
        return res.status(400).json({ success: false, message: dateCheck.message });
      }
      where.date = dateCheck.value;
    }
    if (hallId) where.hallId = Number(hallId);

    const bookings = await prisma.booking.findMany({
      where,
      include: { hall: true, menuPackage: true },
      orderBy: [{ date: 'asc' }, { shift: 'asc' }],
    });

    return res.json({ success: true, data: bookings });
  } catch (error) {
    console.error('Get bookings error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch bookings' });
  }
}

async function getBookingById(req, res) {
  try {
    const prisma = getPrismaClient();
    const booking = await prisma.booking.findUnique({
      where: { id: Number(req.params.id) },
      include: { hall: true, menuPackage: true },
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    return res.json({ success: true, data: booking });
  } catch (error) {
    console.error('Get booking error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch booking' });
  }
}

async function getCalendarSummary(req, res) {
  try {
    const { month } = req.query;
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        success: false,
        message: 'Month query param required in YYYY-MM format',
      });
    }

    const [year, mon] = month.split('-').map(Number);
    const startDate = new Date(Date.UTC(year, mon - 1, 1));
    const endDate = new Date(Date.UTC(year, mon, 0));

    const prisma = getPrismaClient();
    const bookings = await prisma.booking.findMany({
      where: {
        date: { gte: startDate, lte: endDate },
      },
      select: { date: true },
    });

    const summary = {};
    for (const booking of bookings) {
      const key = booking.date.toISOString().slice(0, 10);
      summary[key] = (summary[key] || 0) + 1;
    }

    return res.json({ success: true, data: summary });
  } catch (error) {
    console.error('Calendar summary error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch calendar summary' });
  }
}

async function createBooking(req, res) {
  try {
    const errors = await validateBookingInput(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors.join('; ') });
    }

    const {
      hallId,
      date,
      shift,
      customerName,
      phone,
      guestCount,
      packageType,
      menuPackageId,
      isAC,
      discountPercent,
      notes,
    } = req.body;

    const dateCheck = parseDateOnly(date);
    const guestCheck = validateGuestCount(guestCount);
    const discountCheck = validateDiscountPercent(discountPercent);

    const prisma = getPrismaClient();

    const hall = await prisma.hall.findUnique({ where: { id: Number(hallId) } });
    if (!hall || !hall.isActive) {
      return res.status(404).json({ success: false, message: 'Hall not found or inactive' });
    }

    const existing = await prisma.booking.findUnique({
      where: {
        hallId_date_shift: {
          hallId: Number(hallId),
          date: dateCheck.value,
          shift,
        },
      },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This hall is already booked for the selected date and shift. Delete the existing booking first.',
      });
    }

    const totals = await calculateTotals({
      packageType,
      menuPackageId: menuPackageId ? Number(menuPackageId) : null,
      guestCount: guestCheck.value,
      isAC: Boolean(isAC),
      discountPercent: discountCheck.value,
    });

    const booking = await prisma.booking.create({
      data: {
        hallId: Number(hallId),
        date: dateCheck.value,
        shift,
        customerName,
        phone,
        guestCount: guestCheck.value,
        packageType,
        menuPackageId: menuPackageId ? Number(menuPackageId) : null,
        isAC: Boolean(isAC),
        discountPercent: discountCheck.value,
        estimatedTotal: totals.estimatedTotal,
        discountAmount: totals.discountAmount,
        finalTotal: totals.finalTotal,
        notes: notes || null,
      },
      include: { hall: true, menuPackage: true },
    });

    return res.status(201).json({ success: true, data: booking });
  } catch (error) {
    console.error('Create booking error:', error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Failed to create booking' });
  }
}

async function updateBooking(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.booking.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const errors = await validateBookingInput(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors.join('; ') });
    }

    const merged = { ...existing, ...req.body };
    const packageType = req.body.packageType ?? existing.packageType;

    if (packageType === 'HALL_WITH_CATERING') {
      const menuId = req.body.menuPackageId ?? existing.menuPackageId;
      if (!menuId) {
        return res.status(400).json({
          success: false,
          message: 'Menu package is required for HALL_WITH_CATERING',
        });
      }
    }

    const dateCheck = req.body.date ? parseDateOnly(req.body.date) : { valid: true, value: existing.date };
    if (!dateCheck.valid) {
      return res.status(400).json({ success: false, message: dateCheck.message });
    }

    const hallId = req.body.hallId !== undefined ? Number(req.body.hallId) : existing.hallId;
    const shift = req.body.shift ?? existing.shift;

    if (hallId !== existing.hallId || dateCheck.value.getTime() !== existing.date.getTime() || shift !== existing.shift) {
      const collision = await prisma.booking.findFirst({
        where: {
          hallId,
          date: dateCheck.value,
          shift,
          NOT: { id },
        },
      });

      if (collision) {
        return res.status(409).json({
          success: false,
          message: 'This hall is already booked for the selected date and shift.',
        });
      }
    }

    const guestCheck = validateGuestCount(req.body.guestCount ?? existing.guestCount);
    if (!guestCheck.valid) {
      return res.status(400).json({ success: false, message: guestCheck.message });
    }

    const discountCheck = validateDiscountPercent(req.body.discountPercent ?? existing.discountPercent);
    if (!discountCheck.valid) {
      return res.status(400).json({ success: false, message: discountCheck.message });
    }

    const totals = await calculateTotals({
      packageType,
      menuPackageId: req.body.menuPackageId ?? existing.menuPackageId,
      guestCount: guestCheck.value,
      isAC: req.body.isAC !== undefined ? Boolean(req.body.isAC) : existing.isAC,
      discountPercent: discountCheck.value,
    });

    const booking = await prisma.booking.update({
      where: { id },
      data: {
        ...(req.body.hallId !== undefined && { hallId: Number(req.body.hallId) }),
        ...(req.body.date !== undefined && { date: dateCheck.value }),
        ...(req.body.shift !== undefined && { shift: req.body.shift }),
        ...(req.body.customerName !== undefined && { customerName: req.body.customerName }),
        ...(req.body.phone !== undefined && { phone: req.body.phone }),
        guestCount: guestCheck.value,
        packageType,
        menuPackageId:
          packageType === 'HALL_ONLY'
            ? null
            : req.body.menuPackageId !== undefined
              ? Number(req.body.menuPackageId)
              : existing.menuPackageId,
        ...(req.body.isAC !== undefined && { isAC: Boolean(req.body.isAC) }),
        discountPercent: discountCheck.value,
        estimatedTotal: totals.estimatedTotal,
        discountAmount: totals.discountAmount,
        finalTotal: totals.finalTotal,
        ...(req.body.notes !== undefined && { notes: req.body.notes }),
      },
      include: { hall: true, menuPackage: true },
    });

    return res.json({ success: true, data: booking });
  } catch (error) {
    console.error('Update booking error:', error);
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Failed to update booking' });
  }
}

async function deleteBooking(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.booking.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    await prisma.booking.delete({ where: { id } });
    return res.json({ success: true, message: 'Booking deleted successfully' });
  } catch (error) {
    console.error('Delete booking error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete booking' });
  }
}

module.exports = {
  getAllBookings,
  getBookingById,
  getCalendarSummary,
  createBooking,
  updateBooking,
  deleteBooking,
};
