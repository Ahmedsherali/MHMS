const { getPrismaClient } = require('../config/database');

async function getAllHalls(_req, res) {
  try {
    const prisma = getPrismaClient();
    const halls = await prisma.hall.findMany({ orderBy: { name: 'asc' } });
    return res.json({ success: true, data: halls });
  } catch (error) {
    console.error('Get halls error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch halls' });
  }
}

async function getHallById(req, res) {
  try {
    const prisma = getPrismaClient();
    const hall = await prisma.hall.findUnique({ where: { id: Number(req.params.id) } });

    if (!hall) {
      return res.status(404).json({ success: false, message: 'Hall not found' });
    }

    return res.json({ success: true, data: hall });
  } catch (error) {
    console.error('Get hall error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch hall' });
  }
}

async function createHall(req, res) {
  try {
    const { name, description, isActive } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Hall name is required' });
    }

    const prisma = getPrismaClient();
    const hall = await prisma.hall.create({
      data: {
        name,
        description: description || null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    return res.status(201).json({ success: true, data: hall });
  } catch (error) {
    console.error('Create hall error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create hall' });
  }
}

async function updateHall(req, res) {
  try {
    const { name, description, isActive } = req.body;
    const prisma = getPrismaClient();

    const existing = await prisma.hall.findUnique({ where: { id: Number(req.params.id) } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Hall not found' });
    }

    const hall = await prisma.hall.update({
      where: { id: Number(req.params.id) },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    return res.json({ success: true, data: hall });
  } catch (error) {
    console.error('Update hall error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update hall' });
  }
}

async function deleteHall(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.hall.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Hall not found' });
    }

    const bookingCount = await prisma.booking.count({ where: { hallId: id } });
    if (bookingCount > 0) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete hall with existing bookings',
      });
    }

    await prisma.hall.delete({ where: { id } });
    return res.json({ success: true, message: 'Hall deleted successfully' });
  } catch (error) {
    console.error('Delete hall error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete hall' });
  }
}

module.exports = {
  getAllHalls,
  getHallById,
  createHall,
  updateHall,
  deleteHall,
};
