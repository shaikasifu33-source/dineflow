import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Category from '../models/Category.js';
import MenuItem from '../models/MenuItem.js';
import Table from '../models/Table.js';
import Inventory from '../models/Inventory.js';
import {
  createUniqueTableId,
  generateTableQR,
  getPublicClientBaseUrl,
} from './qrGenerator.js';

dotenv.config();

const CATEGORIES_SEED = [
  { name: 'Biryani', slug: 'biryani', displayOrder: 1, description: 'Slow-cooked saffron dum biryanis sealed in copper handis.' },
  { name: 'Starters', slug: 'starters', displayOrder: 2, description: 'Crispy coastal, Hyderabadi, and spiced appetizers.' },
  { name: 'Main Course', slug: 'main-course', displayOrder: 3, description: 'Royal Indian curries, rich makhani gravies, and signature platters.' },
  { name: 'Chinese', slug: 'chinese', displayOrder: 4, description: 'Fiery wok-tossed Indo-Chinese fried rice, noodles, and starters.' },
  { name: 'Indian Breads', slug: 'indian-breads', displayOrder: 5, description: 'Hand-stretched clay-oven butter naan, garlic naan, and tandoori rotis.' },
  { name: 'Desserts', slug: 'desserts', displayOrder: 6, description: 'Classic Indian sweets, saffron puddings, and warm gulab jamun.' },
  { name: 'Beverages', slug: 'beverages', displayOrder: 7, description: 'Creamy lassis, masala chai, filter coffee, and sparkling coolers.' },
  { name: 'Special Combos', slug: 'special-combos', displayOrder: 8, description: 'Value-packed royal feasts combining biryanis, kebabs, breads, and coolers.' },
  { name: 'Tandoori', slug: 'tandoori', displayOrder: 9, description: 'Charcoal clay-oven kebabs, tikkas, and grilled platters.' },
  { name: 'South Indian', slug: 'south-indian', displayOrder: 10, description: 'Crisp dosas, steamed idlis, vadas, and traditional Andhra meals.' },
  { name: 'North Indian', slug: 'north-indian', displayOrder: 11, description: 'Velvety makhani curries, slow-simmered dals, and royal gravies.' },
  { name: 'Pizza and Burgers', slug: 'pizza-and-burgers', displayOrder: 12, description: 'Stone-baked fusion pizzas and crispy brioche burgers.' },
];

const MENU_SEED = [
  // 1. Biryani
  {
    name: 'Hyderabadi Chicken Dum Biryani',
    categoryName: 'Biryani',
    price: 340,
    isVeg: false,
    prepTime: '22 min',
    spiceLevel: 'Medium',
    isSignature: true,
    image: '/images/menu/hyderabadi-chicken-biryani.jpg',
    description: 'Long-grain saffron basmati rice layered with marinated chicken, caramelized onions, mint, and slow-cooked on dum.',
    customizations: ['Extra Raita', 'Extra Mirchi Ka Salan', 'Less Spicy'],
  },
  {
    name: 'Mutton Dum Biryani',
    categoryName: 'Biryani',
    price: 440,
    isVeg: false,
    prepTime: '25 min',
    spiceLevel: 'Medium',
    isSignature: true,
    image: '/images/menu/mutton-biryani.jpg',
    description: 'Tender bone-in mutton simmered in Nizami spices and sealed beneath fragrant saffron basmati rice.',
    customizations: ['Extra Raita', 'Double Masala'],
  },
  {
    name: 'Chicken Fry Piece Biryani',
    categoryName: 'Biryani',
    price: 350,
    isVeg: false,
    prepTime: '20 min',
    spiceLevel: 'Spicy',
    isSignature: true,
    image: '/images/menu/chicken-fry-biryani.jpg',
    description: 'Aromatic spiced biryani rice crowned with crisp golden-fried Andhra masala chicken pieces.',
  },
  {
    name: 'Chicken 65 Biryani',
    categoryName: 'Biryani',
    price: 360,
    isVeg: false,
    prepTime: '20 min',
    spiceLevel: 'Spicy',
    isSignature: false,
    image: '/images/menu/chicken-65-biryani.jpg',
    description: 'Fragrant dum rice topped with crispy curry-leaf tempered Chicken 65 bites.',
  },
  {
    name: 'Vijayawada Chicken Biryani',
    categoryName: 'Biryani',
    price: 370,
    isVeg: false,
    prepTime: '22 min',
    spiceLevel: 'Extra Spicy',
    isSignature: true,
    image: '/images/menu/vijayawada-biryani.jpg',
    description: 'Boneless spicy coastal chicken roasted in cashew-chilli masala and layered over aromatic rice.',
  },
  {
    name: 'Gongura Chicken Biryani',
    categoryName: 'Biryani',
    price: 380,
    isVeg: false,
    prepTime: '22 min',
    spiceLevel: 'Spicy',
    isSignature: false,
    image: '/images/menu/gongura-biryani.jpg',
    description: 'Tangy sorrel-leaf (gongura) infused chicken layered with bold Andhra spices and basmati.',
  },
  {
    name: 'Paneer Biryani',
    categoryName: 'Biryani',
    price: 300,
    isVeg: true,
    prepTime: '18 min',
    spiceLevel: 'Medium',
    isSignature: true,
    image: '/images/menu/paneer-biryani.jpg',
    description: 'Charred cottage cheese cubes tossed in spiced yogurt masala and steamed with saffron rice.',
  },
  {
    name: 'Veg Dum Biryani',
    categoryName: 'Biryani',
    price: 260,
    isVeg: true,
    prepTime: '18 min',
    spiceLevel: 'Mild',
    isSignature: false,
    image: '/images/menu/veg-biryani.jpg',
    description: 'Seasonal garden vegetables, paneer, rose water, and saffron basmati slow-cooked on dum.',
  },

  // 2. Tandoori
  {
    name: 'Tandoori Chicken',
    categoryName: 'Tandoori',
    price: 360,
    isVeg: false,
    prepTime: '22 min',
    spiceLevel: 'Medium',
    isSignature: true,
    image: '/images/menu/tandoori-chicken.jpg',
    description: 'Clay-oven roasted chicken marinated 24 hours in Kashmiri chilli, hung curd, and charred spices.',
    customizations: ['Half (4 pcs)', 'Full (8 pcs)', 'Extra Mint Chutney'],
  },
  {
    name: 'Chicken Tikka',
    categoryName: 'Tandoori',
    price: 320,
    isVeg: false,
    prepTime: '18 min',
    spiceLevel: 'Medium',
    isSignature: true,
    image: '/images/menu/chicken-tikka.jpg',
    description: 'Smoky boneless chicken skewers marinated in spiced yogurt and grilled over glowing embers.',
  },
  {
    name: 'Malai Chicken Tikka',
    categoryName: 'Tandoori',
    price: 340,
    isVeg: false,
    prepTime: '18 min',
    spiceLevel: 'Mild',
    isSignature: false,
    image: '/images/menu/malai-tikka.jpg',
    description: 'Cream, cardamom, and aged cheddar marinated tender chicken grilled to golden perfection.',
  },
  {
    name: 'Paneer Tikka',
    categoryName: 'Tandoori',
    price: 290,
    isVeg: true,
    prepTime: '16 min',
    spiceLevel: 'Medium',
    isSignature: true,
    image: '/images/menu/paneer-tikka.jpg',
    description: 'Cottage cheese cubes, onion petals, and bell peppers charred in traditional tandoori masala.',
  },
  {
    name: 'Garlic Naan',
    categoryName: 'Tandoori',
    price: 85,
    isVeg: true,
    prepTime: '8 min',
    spiceLevel: 'Mild',
    isSignature: false,
    image: '/images/menu/garlic-naan.jpg',
    description: 'Hand-stretched clay-oven naan topped with roasted garlic, coriander, and cultured butter.',
  },

  // 3. South Indian
  {
    name: 'Masala Dosa',
    categoryName: 'South Indian',
    price: 140,
    isVeg: true,
    prepTime: '10 min',
    spiceLevel: 'Medium',
    isSignature: true,
    image: '/images/menu/masala-dosa.jpg',
    description: 'Crisp golden crepe filled with spiced potato masala, served with coconut chutney and sambar.',
  },
  {
    name: 'Idli and Vada',
    categoryName: 'South Indian',
    price: 110,
    isVeg: true,
    prepTime: '8 min',
    spiceLevel: 'Mild',
    isSignature: false,
    image: '/images/menu/idli-vada.jpg',
    description: 'Pillow-soft steamed rice cakes paired with crispy medu vada, sambar, and fresh chutneys.',
  },
  {
    name: 'Andhra Meals',
    categoryName: 'South Indian',
    price: 260,
    isVeg: true,
    prepTime: '15 min',
    spiceLevel: 'Medium',
    isSignature: true,
    image: '/images/menu/andhra-meals.jpg',
    description: 'Traditional South Indian spread with steamed rice, pappu, sambar, rasam, curries, papad, and sweet.',
  },

  // 4. North Indian
  {
    name: 'Butter Chicken',
    categoryName: 'North Indian',
    price: 350,
    isVeg: false,
    prepTime: '18 min',
    spiceLevel: 'Mild',
    isSignature: true,
    image: '/images/menu/butter-chicken.jpg',
    description: 'Charred tandoori chicken simmered in velvety tomato, butter, and fenugreek makhani gravy.',
  },
  {
    name: 'Paneer Butter Masala',
    categoryName: 'North Indian',
    price: 290,
    isVeg: true,
    prepTime: '15 min',
    spiceLevel: 'Mild',
    isSignature: true,
    image: '/images/menu/paneer-butter-masala.jpg',
    description: 'Soft cottage cheese cubes bathed in rich butter-tomato cashew gravy.',
  },
  {
    name: 'Dal Makhani',
    categoryName: 'North Indian',
    price: 250,
    isVeg: true,
    prepTime: '15 min',
    spiceLevel: 'Mild',
    isSignature: false,
    image: '/images/menu/dal-makhani.jpg',
    description: '24-hour slow-simmered black urad lentils finished with cream, butter, and charcoal smoke.',
  },

  // 5. Starters
  {
    name: 'Chicken 65',
    categoryName: 'Starters',
    price: 290,
    isVeg: false,
    prepTime: '15 min',
    spiceLevel: 'Spicy',
    isSignature: true,
    image: '/images/menu/chicken-65.jpg',
    description: 'Hyderabadi favorite—crisp spiced chicken tempered with curry leaves, garlic, and green chillies.',
  },
  {
    name: 'Apollo Fish',
    categoryName: 'Starters',
    price: 350,
    isVeg: false,
    prepTime: '16 min',
    spiceLevel: 'Spicy',
    isSignature: true,
    image: '/images/menu/apollo-fish.jpg',
    description: 'Crispy boneless fish strips tossed in aromatic Hyderabadi curry-leaf chilli glaze.',
  },
  {
    name: 'Punjabi Samosa',
    categoryName: 'Starters',
    price: 120,
    isVeg: true,
    prepTime: '8 min',
    spiceLevel: 'Mild',
    isSignature: false,
    image: '/images/menu/samosa.jpg',
    description: 'Flaky golden pastry triangles stuffed with spiced potatoes, peas, and roasted cumin.',
  },

  // 6. Chinese
  {
    name: 'Chicken Fried Rice',
    categoryName: 'Chinese',
    price: 240,
    isVeg: false,
    prepTime: '14 min',
    spiceLevel: 'Medium',
    isSignature: false,
    image: '/images/menu/chicken-fried-rice.jpg',
    description: 'Smoky wok-tossed basmati rice with tender chicken, spring onions, and soy-pepper seasoning.',
  },
  {
    name: 'Chicken Noodles',
    categoryName: 'Chinese',
    price: 245,
    isVeg: false,
    prepTime: '14 min',
    spiceLevel: 'Medium',
    isSignature: false,
    image: '/images/menu/chicken-noodles.jpg',
    description: 'Street-style wok-tossed noodles with shredded chicken, crisp veggies, and dark soy.',
  },
  {
    name: 'Chilli Chicken',
    categoryName: 'Chinese',
    price: 290,
    isVeg: false,
    prepTime: '15 min',
    spiceLevel: 'Spicy',
    isSignature: true,
    image: '/images/menu/chilli-chicken.jpg',
    description: 'Crispy chicken tossed with green chillies, garlic, soy glaze, and crunchy capsicum.',
  },

  // 7. Pizza and Burgers
  {
    name: 'Margherita Pizza',
    categoryName: 'Pizza and Burgers',
    price: 280,
    isVeg: true,
    prepTime: '14 min',
    spiceLevel: 'Mild',
    isSignature: false,
    image: '/images/menu/margherita-pizza.jpg',
    description: 'Stone-baked crust topped with tangy San Marzano tomato sauce, mozzarella, and fresh basil.',
  },
  {
    name: 'Paneer Tikka Pizza',
    categoryName: 'Pizza and Burgers',
    price: 360,
    isVeg: true,
    prepTime: '16 min',
    spiceLevel: 'Medium',
    isSignature: true,
    image: '/images/menu/paneer-pizza.jpg',
    description: 'Fusion favorite with smoky tandoori paneer tikka, red onions, and makhani drizzle.',
  },
  {
    name: 'Crispy Chicken Burger',
    categoryName: 'Pizza and Burgers',
    price: 240,
    isVeg: false,
    prepTime: '14 min',
    spiceLevel: 'Medium',
    isSignature: false,
    image: '/images/menu/chicken-burger.jpg',
    description: 'Buttermilk-fried spiced chicken fillet with pickled gherkins and chipotle mayo in brioche bun.',
  },

  // 8. Desserts
  {
    name: 'Gulab Jamun',
    categoryName: 'Desserts',
    price: 110,
    isVeg: true,
    prepTime: '6 min',
    spiceLevel: 'Sweet',
    isSignature: true,
    image: '/images/menu/gulab-jamun.jpg',
    description: 'Warm golden milk-solid dumplings soaked in cardamom-rose sugar syrup.',
  },
  {
    name: 'Double Ka Meetha',
    categoryName: 'Desserts',
    price: 150,
    isVeg: true,
    prepTime: '8 min',
    spiceLevel: 'Sweet',
    isSignature: true,
    image: '/images/menu/double-ka-meetha.jpg',
    description: 'Hyderabadi royal bread pudding simmered in saffron milk, khoya, and toasted pistachios.',
  },
  {
    name: 'Rasmalai',
    categoryName: 'Desserts',
    price: 140,
    isVeg: true,
    prepTime: '5 min',
    spiceLevel: 'Sweet',
    isSignature: false,
    image: '/images/menu/rasmalai.jpg',
    description: 'Delicate cottage cheese discs chilled in saffron-pistachio thickened milk.',
  },

  // 9. Beverages
  {
    name: 'Mango Lassi',
    categoryName: 'Beverages',
    price: 130,
    isVeg: true,
    prepTime: '5 min',
    spiceLevel: 'Cooling',
    isSignature: true,
    image: '/images/menu/mango-lassi.jpg',
    description: 'Thick churned yogurt blended with sweet Alphonso mango pulp and a hint of cardamom.',
  },
  {
    name: 'Fresh Lime Soda',
    categoryName: 'Beverages',
    price: 85,
    isVeg: true,
    prepTime: '4 min',
    spiceLevel: 'Cooling',
    isSignature: false,
    image: '/images/menu/fresh-lime-soda.jpg',
    description: 'Sparkling chilled lime refresher served sweet, salted, or mixed masala style.',
  },
  {
    name: 'Masala Chai',
    categoryName: 'Beverages',
    price: 65,
    isVeg: true,
    prepTime: '5 min',
    spiceLevel: 'Mild',
    isSignature: false,
    image: '/images/menu/masala-chai.jpg',
    description: 'Brewed Assam tea simmered with crushed ginger, green cardamom, cloves, and milk.',
  },

  // 10. Indian Breads
  {
    name: 'Butter Naan',
    categoryName: 'Indian Breads',
    price: 65,
    isVeg: true,
    prepTime: '6 min',
    spiceLevel: 'Mild',
    isSignature: true,
    isRecommended: true,
    image: '/images/menu/garlic-naan.jpg',
    description: 'Pillow-soft clay-oven leavened flatbread brushed generously with melted cultured butter.',
  },
  {
    name: 'Roasted Garlic Butter Naan',
    categoryName: 'Indian Breads',
    price: 85,
    isVeg: true,
    prepTime: '7 min',
    spiceLevel: 'Mild',
    isRecommended: true,
    image: '/images/menu/garlic-naan.jpg',
    description: 'Charcoal-blistered naan topped with golden roasted garlic, fresh coriander, and ghee.',
  },

  // 11. Main Course
  {
    name: 'Royal Butter Chicken Curry',
    categoryName: 'Main Course',
    price: 360,
    isVeg: false,
    prepTime: '18 min',
    spiceLevel: 'Mild',
    isSignature: true,
    isRecommended: true,
    isTodaySpecial: true,
    image: '/images/menu/butter-chicken.jpg',
    description: 'Char-grilled boneless chicken tikka simmered in silky tomato-butter fenugreek gravy.',
  },
  {
    name: 'Shahi Paneer Butter Masala',
    categoryName: 'Main Course',
    price: 310,
    isVeg: true,
    prepTime: '15 min',
    spiceLevel: 'Mild',
    isSignature: true,
    isRecommended: true,
    image: '/images/menu/paneer-butter-masala.jpg',
    description: 'Fresh malai paneer simmered in rich cashew-tomato makhani sauce finished with cream.',
  },

  // 12. Special Combos
  {
    name: 'Nizami Biryani & Chicken 65 Combo',
    categoryName: 'Special Combos',
    price: 499,
    isVeg: false,
    prepTime: '22 min',
    spiceLevel: 'Medium',
    isSignature: true,
    isRecommended: true,
    isTodaySpecial: true,
    image: '/images/menu/hyderabadi-chicken-biryani.jpg',
    description: 'Full Hyderabadi Chicken Dum Biryani paired with Chicken 65 starter, mirchi salan, raita, and Fresh Lime Soda.',
  },
  {
    name: 'Tandoori Feast & Butter Naan Combo',
    categoryName: 'Special Combos',
    price: 460,
    isVeg: false,
    prepTime: '20 min',
    spiceLevel: 'Medium',
    isSignature: true,
    isTodaySpecial: true,
    image: '/images/menu/tandoori-chicken.jpg',
    description: 'Half Tandoori Chicken served with 2 Butter Naans, Dal Makhani bowl, mint chutney, and Gulab Jamun.',
  },
  {
    name: 'Royal Veg Paneer & Naan Combo',
    categoryName: 'Special Combos',
    price: 420,
    isVeg: true,
    prepTime: '18 min',
    spiceLevel: 'Mild',
    isRecommended: true,
    isTodaySpecial: true,
    image: '/images/menu/paneer-tikka.jpg',
    description: 'Paneer Tikka platter with Paneer Butter Masala, 2 Garlic Naans, and chilled Mango Lassi.',
  },
];

const INVENTORY_SEED = [
  { itemName: 'Aged Basmati Rice', category: 'Grains', quantity: 85, unit: 'kg', reorderThreshold: 20, supplier: 'Deccan Grain Mills' },
  { itemName: 'Fresh Chicken Cuts', category: 'Meat', quantity: 42, unit: 'kg', reorderThreshold: 15, supplier: 'FarmFresh Poultry' },
  { itemName: 'Tender Goat Mutton', category: 'Meat', quantity: 18, unit: 'kg', reorderThreshold: 10, supplier: 'Royal Meat Co.' },
  { itemName: 'Kashmiri Saffron', category: 'Spices', quantity: 4, unit: 'kg', reorderThreshold: 5, supplier: 'Pampore Heritage Spices' },
  { itemName: 'Fresh Malai Paneer', category: 'Dairy', quantity: 24, unit: 'kg', reorderThreshold: 8, supplier: 'Vijaya Dairy' },
  { itemName: 'Pure Cow Ghee', category: 'Dairy', quantity: 16, unit: 'L', reorderThreshold: 6, supplier: 'Vijaya Dairy' },
  { itemName: 'Alphonso Mango Pulp', category: 'Beverages', quantity: 12, unit: 'L', reorderThreshold: 5, supplier: 'Konkan Orchards' },
];

export const seedDatabase = async () => {
  // 1. Seed Users (Owner, Waiter, Kitchen, Customer)
  const users = [
    { name: 'Vikram Singhania (Owner)', email: 'owner@dineflow.in', employeeId: 'ADMIN-01', password: 'Owner@123', role: 'admin', phone: '+91 98490 12345' },
    { name: 'Aarav Sharma', email: 'waiter@dineflow.in', employeeId: 'WAIT-01', password: 'Waiter@123', role: 'waiter', phone: '+91 98490 22222' },
    { name: 'Chef Karthik Rao', email: 'kitchen@dineflow.in', employeeId: 'KITCH-01', password: 'Kitchen@123', role: 'kitchen', phone: '+91 98490 33333' },
    { name: 'Ananya Reddy', email: 'guest@dineflow.in', password: 'Guest@123', role: 'customer', phone: '+91 98490 44444' },
  ];

  for (const u of users) {
    const existing = await User.findOne({ email: u.email });
    if (!existing) {
      await User.create(u);
    } else if (!/^\$2[aby]\$\d{2}\$/.test(existing.password || '')) {
      existing.password = u.password;
      existing.markModified('password');
      if (existing.role === 'owner') existing.role = 'admin';
      await existing.save();
    }
  }

  // 2. Seed Categories
  const categoryMap = {};
  for (const cat of CATEGORIES_SEED) {
    let doc = await Category.findOne({ slug: cat.slug });
    if (!doc) {
      doc = await Category.create(cat);
    }
    categoryMap[cat.name] = doc._id;
  }

  // 3. Seed Menu Items (and flag curated specials/recommendations)
  const todaySpecialNames = new Set([
    'Hyderabadi Chicken Dum Biryani',
    'Tandoori Chicken',
    'Chicken 65',
    'Paneer Tikka',
    'Nizami Biryani & Chicken 65 Combo',
    'Tandoori Feast & Butter Naan Combo',
    'Royal Butter Chicken Curry',
  ]);

  for (const item of MENU_SEED) {
    const existing = await MenuItem.findOne({ name: item.name });
    if (!existing) {
      await MenuItem.create({
        ...item,
        isRecommended: item.isRecommended ?? Boolean(item.isSignature),
        isTodaySpecial: item.isTodaySpecial ?? todaySpecialNames.has(item.name),
        category: categoryMap[item.categoryName],
      });
    } else if (!existing.isTodaySpecial && todaySpecialNames.has(item.name)) {
      existing.isTodaySpecial = true;
      existing.isRecommended = true;
      await existing.save();
    }
  }

  // 4. Seed 8 Tables with Unpredictable Unique QR Codes (and backfill legacy tables)
  const capacities = [2, 4, 4, 4, 6, 6, 8, 4];
  for (let i = 1; i <= 8; i += 1) {
    const existing = await Table.findOne({ tableNumber: i });
    if (!existing) {
      const uniqueTableId = createUniqueTableId(i);
      const qr = await generateTableQR(uniqueTableId, 1);
      await Table.create({
        tableNumber: i,
        label: `Table ${String(i).padStart(2, '0')}`,
        capacity: capacities[i - 1],
        status: 'Available',
        ...qr,
      });
    } else if (!existing.uniqueTableId || existing.qrTargetUrl?.endsWith(`table=${i}`)) {
      const uniqueTableId = existing.uniqueTableId || createUniqueTableId(i);
      const qr = await generateTableQR(uniqueTableId, existing.qrVersion || 1);
      existing.uniqueTableId = qr.uniqueTableId;
      existing.qrTargetUrl = qr.qrTargetUrl;
      existing.qrCodeDataUrl = qr.qrCodeDataUrl;
      existing.qrGeneratedAt = qr.qrGeneratedAt;
      await existing.save();
    }
  }

  // Backfill any other custom tables that lack uniqueTableId, and sync QR target URLs
  // to PUBLIC_CLIENT_URL / CLIENT_URL while preserving each table's existing uniqueTableId
  const publicBaseUrl = getPublicClientBaseUrl();
  const allTables = await Table.find();
  for (const tbl of allTables) {
    const needsUniqueId = !tbl.uniqueTableId;
    const uniqueTableId = tbl.uniqueTableId || createUniqueTableId(tbl.tableNumber);
    const expectedUrl = `${publicBaseUrl}/menu?table=${encodeURIComponent(uniqueTableId)}`;
    if (needsUniqueId || tbl.qrTargetUrl !== expectedUrl || !tbl.qrCodeDataUrl) {
      const qr = await generateTableQR(uniqueTableId, tbl.qrVersion || 1);
      tbl.uniqueTableId = qr.uniqueTableId;
      tbl.qrTargetUrl = qr.qrTargetUrl;
      tbl.qrCodeDataUrl = qr.qrCodeDataUrl;
      tbl.qrGeneratedAt = qr.qrGeneratedAt;
      await tbl.save();
    }
  }

  // 5. Seed Inventory
  for (const inv of INVENTORY_SEED) {
    const existing = await Inventory.findOne({ itemName: inv.itemName });
    if (!existing) {
      await Inventory.create(inv);
    }
  }

  console.log('DineFlow MongoDB seed completed.');
};

// Allow standalone CLI execution (`npm.cmd run seed`)
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
