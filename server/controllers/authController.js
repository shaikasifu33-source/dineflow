import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

/**
 * Public customer registration only.
 * Publicly registered accounts are strictly assigned the 'customer' role.
 */
export const registerUser = async (req, res, next) => {
  const { name, email, password, phone } = req.body;

  try {
    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Please provide name, email, and password.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });

    if (userExists) {
      res.status(400);
      throw new Error('An account with this email already exists.');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone ? phone.trim() : '',
      role: 'customer', // Strictly never allow public owner/admin/staff registration
    });

    res.status(201).json({
      success: true,
      message: 'Customer account registered successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Authenticates Owner (admin), Staff (waiter / kitchen), or Customer.
 * Supports login by email OR employeeId and verifies the real role from MongoDB.
 */
export const loginUser = async (req, res, next) => {
  const { identifier, email, password, portal } = req.body;
  const loginValue = (identifier || email || '').trim();

  try {
    if (!loginValue || !password) {
      res.status(400);
      throw new Error('Please provide your credentials and password.');
    }

    const isEmail = loginValue.includes('@');
    const query = isEmail
      ? { email: loginValue.toLowerCase() }
      : { employeeId: loginValue.toUpperCase() };

    const user = await User.findOne(query);

    if (!user || !(await user.comparePassword(password))) {
      res.status(401);
      throw new Error('Invalid credentials or password.');
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error('This account has been deactivated. Contact the restaurant owner.');
    }

    // Verify actual MongoDB role matches the selected login portal (never trust frontend role claims)
    if (portal === 'owner' && user.role !== 'admin') {
      res.status(403);
      throw new Error('Access denied: This account does not have Restaurant Owner privileges.');
    }

    if (portal === 'staff' && !['waiter', 'kitchen'].includes(user.role)) {
      res.status(403);
      throw new Error(
        'Access denied: Staff Login is restricted to Waiter and Kitchen Staff accounts.'
      );
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        employeeId: user.employeeId || null,
        role: user.role,
        phone: user.phone,
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getUserProfile = async (req, res, next) => {
  try {
    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: req.user,
    });
  } catch (error) {
    next(error);
  }
};
