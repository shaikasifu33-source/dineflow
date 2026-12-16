import User from '../models/User.js';
import Inventory from '../models/Inventory.js';
import Order from '../models/Order.js';
import Table from '../models/Table.js';
import MenuItem from '../models/MenuItem.js';
import Reservation from '../models/Reservation.js';
import Payment from '../models/Payment.js';
import KOT from '../models/KOT.js';
import WaiterRequest from '../models/WaiterRequest.js';

// ---------------- STAFF MANAGEMENT (ADMIN ONLY) ----------------

export const getStaffList = async (req, res, next) => {
  try {
    const staff = await User.find({ role: { $in: ['waiter', 'kitchen', 'admin'] } })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: staff });
  } catch (error) {
    next(error);
  }
};

export const createStaffAccount = async (req, res, next) => {
  try {
    const { name, email, employeeId, password, role, phone = '' } = req.body;
    if (!name || !email || !password || !role) {
      res.status(400);
      throw new Error('Name, email, password, and role are required.');
    }

    if (!['waiter', 'kitchen', 'admin'].includes(role)) {
      res.status(400);
      throw new Error('Staff role must be waiter, kitchen, or admin.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      res.status(400);
      throw new Error('A user with this email already exists.');
    }

    const prefix = role === 'waiter' ? 'WAIT' : role === 'kitchen' ? 'KITCH' : 'ADMIN';
    const generatedEmpId =
      employeeId && employeeId.trim()
        ? employeeId.trim().toUpperCase()
        : `${prefix}-${Math.floor(10 + Math.random() * 90)}`;

    const staffUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      employeeId: generatedEmpId,
      password,
      role,
      phone: phone.trim(),
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: `${role} account created (${generatedEmpId}).`,
      data: {
        _id: staffUser._id,
        name: staffUser.name,
        email: staffUser.email,
        employeeId: staffUser.employeeId,
        role: staffUser.role,
        phone: staffUser.phone,
        isActive: staffUser.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const toggleStaffStatus = async (req, res, next) => {
  try {
    const staff = await User.findById(req.params.id).select('-password');
    if (!staff) {
      res.status(404);
      throw new Error('Staff account not found.');
    }
    if (String(staff._id) === String(req.user._id)) {
      res.status(400);
      throw new Error('You cannot deactivate your own owner account.');
    }

    staff.isActive = !staff.isActive;
    await staff.save();
    res.json({ success: true, data: staff });
  } catch (error) {
    next(error);
  }
};

// ---------------- INVENTORY MANAGEMENT (ADMIN ONLY) ----------------

export const getInventory = async (req, res, next) => {
  try {
    const items = await Inventory.find().sort({ itemName: 1 });
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const createInventoryItem = async (req, res, next) => {
  try {
    const { itemName, category, quantity, unit, reorderThreshold, supplier } = req.body;
    if (!itemName || quantity === undefined) {
      res.status(400);
      throw new Error('Ingredient name and quantity are required.');
    }

    const item = await Inventory.create({
      itemName: itemName.trim(),
      category: category || 'Kitchen Essentials',
      quantity: Number(quantity),
      unit: unit || 'kg',
      reorderThreshold: Number(reorderThreshold) || 10,
      supplier: supplier || 'Local Market',
      lastRestocked: new Date(),
    });

    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const updateInventoryItem = async (req, res, next) => {
  try {
    const item = await Inventory.findById(req.params.id);
    if (!item) {
      res.status(404);
      throw new Error('Inventory item not found.');
    }

    const { quantity, reorderThreshold, supplier } = req.body;
    if (quantity !== undefined) {
      item.quantity = Math.max(0, Number(quantity));
      item.lastRestocked = new Date();
    }
    if (reorderThreshold !== undefined) item.reorderThreshold = Number(reorderThreshold);
    if (supplier !== undefined) item.supplier = supplier;

    await item.save();
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

// ---------------- LIVE REPORTS & OVERVIEW (MONGODB AGGREGATIONS) ----------------

export const getAdminOverview = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      pendingOrders,
      completedOrders,
      todayPayments,
      allPayments,
      tables,
      totalMenuItems,
      availableMenuItems,
      activeWaiterRequests,
      reservationsCount,
      pendingKots,
      lowStockItems,
      recentOrders,
      popularDishesAgg,
      paymentMethodsAgg,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({
        status: {
          $in: ['ORDER PLACED', 'ORDER ACCEPTED', 'FOOD PREPARING', 'FOOD READY', 'OUT FOR SERVING'],
        },
      }),
      Order.countDocuments({ status: { $in: ['SERVED', 'COMPLETED'] } }),
      Payment.find({
        createdAt: { $gte: startOfToday },
        status: { $in: ['Paid', 'Completed'] },
      }),
      Payment.find({ status: { $in: ['Paid', 'Completed'] } })
        .populate('order', 'orderNumber status')
        .populate('bill', 'billNumber')
        .sort({ createdAt: -1 })
        .limit(20),
      Table.find().sort({ tableNumber: 1 }),
      MenuItem.countDocuments(),
      MenuItem.countDocuments({ isAvailable: true }),
      WaiterRequest.countDocuments({
        status: { $in: ['Pending', 'Accepted', 'Waiter Assigned', 'In Progress'] },
      }),
      Reservation.countDocuments({ status: { $in: ['Confirmed', 'Seated'] } }),
      KOT.countDocuments({ status: { $in: ['Pending', 'Preparing'] } }),
      Inventory.find({ $expr: { $lte: ['$quantity', '$reorderThreshold'] } }),
      Order.find().sort({ createdAt: -1 }).limit(8),
      Order.aggregate([
        { $match: { status: { $ne: 'CANCELLED' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.name',
            totalOrdered: { $sum: '$items.quantity' },
            revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          },
        },
        { $sort: { totalOrdered: -1 } },
        { $limit: 6 },
      ]),
      Payment.aggregate([
        { $match: { status: { $in: ['Paid', 'Completed'] } } },
        {
          $group: {
            _id: '$method',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const todayRevenue = todayPayments.reduce((sum, p) => sum + p.amount, 0);
    const [totalRevenueResult, simulatedRevenueResult] = await Promise.all([
      Payment.aggregate([
        { $match: { status: { $in: ['Paid', 'Completed'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        {
          $match: {
            status: { $in: ['Paid', 'Completed'] },
            $or: [{ isSimulated: true }, { method: { $in: ['Dummy UPI', 'Demo Payment'] } }],
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
    ]);
    const totalRevenue = totalRevenueResult[0]?.total || 0;
    const simulatedDemoRevenue = simulatedRevenueResult[0]?.total || 0;
    const simulatedDemoCount = simulatedRevenueResult[0]?.count || 0;
    const counterRevenue = Math.max(0, totalRevenue - simulatedDemoRevenue);

    // Last 7 days daily sales chart from MongoDB
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const dailySales = await Payment.aggregate([
      {
        $match: {
          status: { $in: ['Paid', 'Completed'] },
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$amount' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const activeTables = tables.filter((t) =>
      ['Occupied', 'Billing', 'Reserved'].includes(t.status)
    ).length;
    const availableTables = tables.filter((t) => t.status === 'Available').length;

    res.json({
      success: true,
      data: {
        metrics: {
          todayRevenue,
          totalRevenue,
          simulatedDemoRevenue,
          simulatedDemoCount,
          counterRevenue,
          totalOrders,
          pendingOrders,
          completedOrders,
          activeTables,
          availableTables,
          totalTables: tables.length,
          totalMenuItems,
          availableMenuItems,
          activeWaiterRequests,
          reservationsCount,
          pendingKots,
          lowStockCount: lowStockItems.length,
        },
        popularDishes: popularDishesAgg.map((d) => ({
          name: d._id,
          orders: d.totalOrdered,
          revenue: d.revenue,
        })),
        paymentMethods: paymentMethodsAgg.map((m) => ({
          method: m._id,
          amount: m.total,
          count: m.count,
        })),
        dailySales,
        recentTransactions: allPayments,
        recentOrders,
        lowStockItems,
      },
    });
  } catch (error) {
    next(error);
  }
};
