const { getPrismaClient } = require('../config/database');
const { validateExpenseCategory, parseDateOnly } = require('../utils/validators');

async function getAllExpenses(req, res) {
  try {
    const prisma = getPrismaClient();
    const { date, month, category } = req.query;
    const where = {};

    if (date) {
      const dateCheck = parseDateOnly(date);
      if (!dateCheck.valid) {
        return res.status(400).json({ success: false, message: dateCheck.message });
      }
      where.date = dateCheck.value;
    }

    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const [year, mon] = month.split('-').map(Number);
      const startDate = new Date(Date.UTC(year, mon - 1, 1));
      const endDate = new Date(Date.UTC(year, mon, 0));
      where.date = { gte: startDate, lte: endDate };
    }

    if (category) {
      const catCheck = validateExpenseCategory(category);
      if (!catCheck.valid) {
        return res.status(400).json({ success: false, message: catCheck.message });
      }
      where.category = category;
    }

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    return res.json({ success: true, data: expenses });
  } catch (error) {
    console.error('Get expenses error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch expenses' });
  }
}

async function getExpenseSummary(req, res) {
  try {
    const { period, date, month } = req.query;
    const prisma = getPrismaClient();
    const where = {};

    if (period === 'day' && date) {
      const dateCheck = parseDateOnly(date);
      if (!dateCheck.valid) {
        return res.status(400).json({ success: false, message: dateCheck.message });
      }
      where.date = dateCheck.value;
    } else if (period === 'month' && month && /^\d{4}-\d{2}$/.test(month)) {
      const [year, mon] = month.split('-').map(Number);
      const startDate = new Date(Date.UTC(year, mon - 1, 1));
      const endDate = new Date(Date.UTC(year, mon, 0));
      where.date = { gte: startDate, lte: endDate };
    }

    const expenses = await prisma.expense.findMany({ where });

    const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const byCategory = expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
      return acc;
    }, {});

    return res.json({
      success: true,
      data: {
        total: Math.round(total * 100) / 100,
        count: expenses.length,
        byCategory,
      },
    });
  } catch (error) {
    console.error('Expense summary error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch expense summary' });
  }
}

async function createExpense(req, res) {
  try {
    const { date, category, amount, description } = req.body;

    if (!date || !category || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Date, category, and amount are required',
      });
    }

    const dateCheck = parseDateOnly(date);
    if (!dateCheck.valid) {
      return res.status(400).json({ success: false, message: dateCheck.message });
    }

    const catCheck = validateExpenseCategory(category);
    if (!catCheck.valid) {
      return res.status(400).json({ success: false, message: catCheck.message });
    }

    const parsedAmount = Number(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be a positive number' });
    }

    const prisma = getPrismaClient();
    const expense = await prisma.expense.create({
      data: {
        date: dateCheck.value,
        category,
        amount: parsedAmount,
        description: description || null,
      },
    });

    return res.status(201).json({ success: true, data: expense });
  } catch (error) {
    console.error('Create expense error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create expense' });
  }
}

async function updateExpense(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    const data = {};

    if (req.body.date !== undefined) {
      const dateCheck = parseDateOnly(req.body.date);
      if (!dateCheck.valid) {
        return res.status(400).json({ success: false, message: dateCheck.message });
      }
      data.date = dateCheck.value;
    }

    if (req.body.category !== undefined) {
      const catCheck = validateExpenseCategory(req.body.category);
      if (!catCheck.valid) {
        return res.status(400).json({ success: false, message: catCheck.message });
      }
      data.category = req.body.category;
    }

    if (req.body.amount !== undefined) {
      const parsedAmount = Number(req.body.amount);
      if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ success: false, message: 'Amount must be a positive number' });
      }
      data.amount = parsedAmount;
    }

    if (req.body.description !== undefined) {
      data.description = req.body.description;
    }

    const expense = await prisma.expense.update({ where: { id }, data });
    return res.json({ success: true, data: expense });
  } catch (error) {
    console.error('Update expense error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update expense' });
  }
}

async function deleteExpense(req, res) {
  try {
    const prisma = getPrismaClient();
    const id = Number(req.params.id);

    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    await prisma.expense.delete({ where: { id } });
    return res.json({ success: true, message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Delete expense error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete expense' });
  }
}

module.exports = {
  getAllExpenses,
  getExpenseSummary,
  createExpense,
  updateExpense,
  deleteExpense,
};
