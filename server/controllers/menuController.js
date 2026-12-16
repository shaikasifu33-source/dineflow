import Category from '../models/Category.js';
import MenuItem from '../models/MenuItem.js';
import { emitToRoles } from '../sockets/socketHandler.js';

const toSlug = (text) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const emitMenuUpdated = (req, payload = {}) => {
  const io = req.app.get('io');
  if (io) {
    io.emit('menu:updated', payload);
  }
  emitToRoles(req, ['admin', 'waiter'], 'menu:updated', payload);
};

// ---------------- CATEGORIES ----------------

export const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({
      displayOrder: 1,
      name: 1,
    });
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const { name, description = '', displayOrder = 0 } = req.body;
    if (!name || !name.trim()) {
      res.status(400);
      throw new Error('Category name is required.');
    }

    const slug = toSlug(name);
    const existing = await Category.findOne({ $or: [{ name: name.trim() }, { slug }] });
    if (existing) {
      res.status(400);
      throw new Error('Category already exists.');
    }

    const category = await Category.create({
      name: name.trim(),
      slug,
      description: description.trim(),
      displayOrder: Number(displayOrder) || 0,
    });

    emitMenuUpdated(req, { action: 'category_created', category });
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Category not found.');
    }

    const { name, description, displayOrder, isActive } = req.body;
    if (name && name.trim()) {
      category.name = name.trim();
      category.slug = toSlug(name);
      await MenuItem.updateMany(
        { category: category._id },
        { categoryName: category.name }
      );
    }
    if (description !== undefined) category.description = description;
    if (displayOrder !== undefined) category.displayOrder = Number(displayOrder);
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();
    emitMenuUpdated(req, { action: 'category_updated', category });
    res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const itemCount = await MenuItem.countDocuments({ category: req.params.id });
    if (itemCount > 0) {
      res.status(400);
      throw new Error(
        `Cannot delete category while ${itemCount} menu item(s) belong to it.`
      );
    }

    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error('Category not found.');
    }

    emitMenuUpdated(req, { action: 'category_deleted', deletedId: req.params.id });
    res.json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
};

// ---------------- MENU ITEMS ----------------

export const getMenuItems = async (req, res, next) => {
  try {
    const {
      category,
      search,
      veg,
      availableOnly,
      special,
      recommended,
      popular,
      sort,
    } = req.query;
    const filter = {};

    if (category && category !== 'All') {
      filter.categoryName = category;
    }
    if (veg === 'true') filter.isVeg = true;
    if (veg === 'false') filter.isVeg = false;
    if (availableOnly === 'true') filter.isAvailable = true;
    if (special === 'true') filter.isTodaySpecial = true;
    if (recommended === 'true') filter.isRecommended = true;
    if (popular === 'true') filter.isSignature = true;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { categoryName: regex }];
    }

    let sortObj = { isSignature: -1, isRecommended: -1, createdAt: 1 };
    if (sort === 'price-asc') sortObj = { price: 1 };
    else if (sort === 'price-desc') sortObj = { price: -1 };
    else if (sort === 'popular') sortObj = { orderCount: -1, isSignature: -1 };

    const items = await MenuItem.find(filter)
      .populate('category', 'name slug')
      .sort(sortObj);

    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getMenuItemById = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id).populate('category', 'name slug');
    if (!item) {
      res.status(404);
      throw new Error('Menu item not found.');
    }
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const createMenuItem = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      categoryId,
      categoryName,
      isVeg,
      isAvailable,
      prepTime,
      spiceLevel,
      isSignature,
      isRecommended,
      isTodaySpecial,
      imageUrl,
    } = req.body;

    if (!name || !description || !price) {
      res.status(400);
      throw new Error('Dish name, description, and price are required.');
    }

    let categoryDoc = null;
    if (categoryId) {
      categoryDoc = await Category.findById(categoryId);
    } else if (categoryName) {
      categoryDoc = await Category.findOne({ name: categoryName.trim() });
    }

    if (!categoryDoc) {
      res.status(400);
      throw new Error('Valid food category is required.');
    }

    const resolvedImage = req.file
      ? `/uploads/menu/${req.file.filename}`
      : imageUrl || '/images/menu/hyderabadi-chicken-biryani.jpg';

    const item = await MenuItem.create({
      name: name.trim(),
      description: description.trim(),
      price: Number(price),
      category: categoryDoc._id,
      categoryName: categoryDoc.name,
      image: resolvedImage,
      isVeg: isVeg === true || isVeg === 'true',
      isAvailable: isAvailable === undefined ? true : isAvailable === true || isAvailable === 'true',
      prepTime: prepTime || '15 min',
      spiceLevel: spiceLevel || 'Medium',
      isSignature: isSignature === true || isSignature === 'true',
      isRecommended: isRecommended === true || isRecommended === 'true',
      isTodaySpecial: isTodaySpecial === true || isTodaySpecial === 'true',
    });

    emitMenuUpdated(req, { action: 'created', item });
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const updateMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      res.status(404);
      throw new Error('Menu item not found.');
    }

    const {
      name,
      description,
      price,
      categoryId,
      categoryName,
      isVeg,
      isAvailable,
      prepTime,
      spiceLevel,
      isSignature,
      isRecommended,
      isTodaySpecial,
      imageUrl,
    } = req.body;

    if (name !== undefined) item.name = name.trim();
    if (description !== undefined) item.description = description.trim();
    if (price !== undefined) item.price = Number(price);
    if (prepTime !== undefined) item.prepTime = prepTime;
    if (spiceLevel !== undefined) item.spiceLevel = spiceLevel;
    if (isVeg !== undefined) item.isVeg = isVeg === true || isVeg === 'true';
    if (isAvailable !== undefined) {
      item.isAvailable = isAvailable === true || isAvailable === 'true';
    }
    if (isSignature !== undefined) {
      item.isSignature = isSignature === true || isSignature === 'true';
    }
    if (isRecommended !== undefined) {
      item.isRecommended = isRecommended === true || isRecommended === 'true';
    }
    if (isTodaySpecial !== undefined) {
      item.isTodaySpecial = isTodaySpecial === true || isTodaySpecial === 'true';
    }

    if (categoryId || categoryName) {
      const catDoc = categoryId
        ? await Category.findById(categoryId)
        : await Category.findOne({ name: categoryName.trim() });
      if (catDoc) {
        item.category = catDoc._id;
        item.categoryName = catDoc.name;
      }
    }

    if (req.file) {
      item.image = `/uploads/menu/${req.file.filename}`;
    } else if (imageUrl) {
      item.image = imageUrl;
    }

    await item.save();
    emitMenuUpdated(req, { action: 'updated', item });
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const toggleMenuAvailability = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      res.status(404);
      throw new Error('Menu item not found.');
    }
    item.isAvailable = !item.isAvailable;
    await item.save();
    emitMenuUpdated(req, { action: 'availability', item });
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const deleteMenuItem = async (req, res, next) => {
  try {
    const deleted = await MenuItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error('Menu item not found.');
    }
    emitMenuUpdated(req, { action: 'deleted', deletedId: req.params.id });
    res.json({ success: true, message: 'Menu item removed.' });
  } catch (error) {
    next(error);
  }
};
