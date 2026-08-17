const { getPrismaClient } = require('../config/database');

async function getAllMenuPackages(req, res) {
  try {
    const prisma = getPrismaClient();
    const activeOnly = req.query.active === 'true';

    const menuPackages = await prisma.menuPackage.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: { name: 'asc' },
    });

    return res.json({ success: true, data: menuPackages });
  } catch (error) {
    console.error('Get menu packages error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch menu packages' });
  }
}

async function getMenuPackageById(req, res) {
  try {
    const prisma = getPrismaClient();
    const menuPackage = await prisma.menuPackage.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!menuPackage) {
      return res.status(404).json({ success: false, message: 'Menu package not found' });
    }

    return res.json({ success: true, data: menuPackage });
  } catch (error) {
    console.error('Get menu package error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch menu package' });
  }
}

async function createMenuPackage(req, res) {
  try {
    const { name, description, pricePerHead, isActive } = req.body;

    if (!name || pricePerHead === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name and price per head are required',
      });
    }

    const price = Number(pricePerHead);
    if (Number.isNaN(price) || price <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid price per head' });
    }

    const prisma = getPrismaClient();
    const menuPackage = await prisma.menuPackage.create({
      data: {
        name,
        description: description || null,
        pricePerHead: price,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    return res.status(201).json({ success: true, data: menuPackage });
  } catch (error) {
    console.error('Create menu package error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create menu package' });
  }
}

async function updateMenuPackage(req, res) {
  try {
    const { name, description, pricePerHead, isActive } = req.body;
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.menuPackage.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Menu package not found' });
    }

    const data = {};
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (pricePerHead !== undefined) {
      const price = Number(pricePerHead);
      if (Number.isNaN(price) || price <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid price per head' });
      }
      data.pricePerHead = price;
    }

    const menuPackage = await prisma.menuPackage.update({ where: { id }, data });
    return res.json({ success: true, data: menuPackage });
  } catch (error) {
    console.error('Update menu package error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update menu package' });
  }
}

async function deleteMenuPackage(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.menuPackage.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Menu package not found' });
    }

    await prisma.menuPackage.update({
      where: { id },
      data: { isActive: false },
    });

    return res.json({ success: true, message: 'Menu package deactivated successfully' });
  } catch (error) {
    console.error('Delete menu package error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete menu package' });
  }
}

module.exports = {
  getAllMenuPackages,
  getMenuPackageById,
  createMenuPackage,
  updateMenuPackage,
  deleteMenuPackage,
};
