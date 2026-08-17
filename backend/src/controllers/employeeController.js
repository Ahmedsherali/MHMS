const { getPrismaClient } = require('../config/database');
const { validateEmployeeType, validatePhone } = require('../utils/validators');

async function getAllEmployees(req, res) {
  try {
    const prisma = getPrismaClient();
    const { type, active } = req.query;
    const where = {};

    if (type) {
      const typeCheck = validateEmployeeType(type);
      if (!typeCheck.valid) {
        return res.status(400).json({ success: false, message: typeCheck.message });
      }
      where.type = type;
    }

    if (active === 'true') where.isActive = true;
    if (active === 'false') where.isActive = false;

    const employees = await prisma.employee.findMany({
      where,
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });

    return res.json({ success: true, data: employees });
  } catch (error) {
    console.error('Get employees error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch employees' });
  }
}

async function getEmployeeById(req, res) {
  try {
    const prisma = getPrismaClient();
    const employee = await prisma.employee.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    return res.json({ success: true, data: employee });
  } catch (error) {
    console.error('Get employee error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch employee' });
  }
}

async function createEmployee(req, res) {
  try {
    const { name, phone, type, monthlyWage, dailyRate } = req.body;

    if (!name || !type) {
      return res.status(400).json({ success: false, message: 'Name and type are required' });
    }

    const typeCheck = validateEmployeeType(type);
    if (!typeCheck.valid) {
      return res.status(400).json({ success: false, message: typeCheck.message });
    }

    if (phone) {
      const phoneCheck = validatePhone(phone);
      if (!phoneCheck.valid) {
        return res.status(400).json({ success: false, message: phoneCheck.message });
      }
    }

    if (type === 'PERMANENT' && (monthlyWage === undefined || Number(monthlyWage) <= 0)) {
      return res.status(400).json({
        success: false,
        message: 'Monthly wage is required for permanent workers',
      });
    }

    if (type === 'DAILY_WAGER' && (dailyRate === undefined || Number(dailyRate) <= 0)) {
      return res.status(400).json({
        success: false,
        message: 'Daily rate is required for daily wagers',
      });
    }

    const prisma = getPrismaClient();
    const employee = await prisma.employee.create({
      data: {
        name,
        phone: phone || null,
        type,
        monthlyWage: type === 'PERMANENT' ? Number(monthlyWage) : null,
        dailyRate: type === 'DAILY_WAGER' ? Number(dailyRate) : null,
        isActive: true,
      },
    });

    return res.status(201).json({ success: true, data: employee });
  } catch (error) {
    console.error('Create employee error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create employee' });
  }
}

async function updateEmployee(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const data = {};

    if (req.body.name !== undefined) data.name = req.body.name;

    if (req.body.phone !== undefined) {
      if (req.body.phone) {
        const phoneCheck = validatePhone(req.body.phone);
        if (!phoneCheck.valid) {
          return res.status(400).json({ success: false, message: phoneCheck.message });
        }
      }
      data.phone = req.body.phone || null;
    }

    if (req.body.type !== undefined) {
      const typeCheck = validateEmployeeType(req.body.type);
      if (!typeCheck.valid) {
        return res.status(400).json({ success: false, message: typeCheck.message });
      }
      data.type = req.body.type;
    }

    const type = data.type || existing.type;

    if (req.body.monthlyWage !== undefined) {
      data.monthlyWage = type === 'PERMANENT' ? Number(req.body.monthlyWage) : null;
    }

    if (req.body.dailyRate !== undefined) {
      data.dailyRate = type === 'DAILY_WAGER' ? Number(req.body.dailyRate) : null;
    }

    const employee = await prisma.employee.update({ where: { id }, data });
    return res.json({ success: true, data: employee });
  } catch (error) {
    console.error('Update employee error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update employee' });
  }
}

async function terminateEmployee(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const employee = await prisma.employee.update({
      where: { id },
      data: {
        isActive: false,
        terminatedAt: new Date(),
      },
    });

    return res.json({ success: true, data: employee, message: 'Employee terminated successfully' });
  } catch (error) {
    console.error('Terminate employee error:', error);
    return res.status(500).json({ success: false, message: 'Failed to terminate employee' });
  }
}

async function deleteEmployee(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    await prisma.employee.delete({ where: { id } });
    return res.json({ success: true, message: 'Employee deleted successfully' });
  } catch (error) {
    console.error('Delete employee error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete employee' });
  }
}

module.exports = {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  terminateEmployee,
  deleteEmployee,
};
