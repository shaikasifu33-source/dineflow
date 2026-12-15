export const MENU_CATEGORIES = [
  'Biryani Specials',
  'Tandoori Specials',
  'South Indian Cuisine',
  'North Indian Cuisine',
  'Chinese & Indo-Chinese',
  'Starters',
  'Pizza & Burgers',
  'Desserts',
  'Beverages',
];

const CATEGORY_GRADIENTS = {
  'Biryani Specials': 'from-amber-900 via-burgundy-800 to-charcoal-950',
  'Tandoori Specials': 'from-saffron-700 via-burgundy-700 to-charcoal-950',
  'South Indian Cuisine': 'from-emerald-900 via-charcoal-800 to-burgundy-900',
  'North Indian Cuisine': 'from-burgundy-800 via-saffron-700/80 to-charcoal-950',
  'Chinese & Indo-Chinese': 'from-rose-900 via-charcoal-900 to-amber-900',
  Starters: 'from-saffron-600 via-burgundy-800 to-charcoal-950',
  'Pizza & Burgers': 'from-amber-800 via-burgundy-800 to-charcoal-950',
  Desserts: 'from-burgundy-900 via-amber-800/80 to-charcoal-950',
  Beverages: 'from-amber-700 via-emerald-900/80 to-charcoal-950',
};

const createDish = (
  id,
  name,
  category,
  price,
  isVeg,
  description,
  {
    prepTime = '15 min',
    spiceLevel = 'Medium',
    isSignature = false,
    customizations = ['Less Spicy', 'Extra Portion'],
  } = {}
) => ({
  id,
  name,
  category,
  price,
  isVeg,
  isAvailable: true,
  description,
  prepTime,
  spiceLevel,
  isSignature,
  customizations,
  tint: CATEGORY_GRADIENTS[category] || 'from-burgundy-800 to-charcoal-950',
});

export const INDIAN_MENU_ITEMS = [
  // A. BIRYANI SPECIALS
  createDish(
    'bir-1',
    'Hyderabadi Chicken Dum Biryani',
    'Biryani Specials',
    340,
    false,
    'Aged long-grain basmati rice layered with saffron-marinated chicken, caramelized onions, mint, and slow-cooked in a sealed clay handi.',
    { prepTime: '22 min', spiceLevel: 'Medium', isSignature: true, customizations: ['Extra Mirchi Ka Salan', 'Extra Raita', 'Double Masala'] }
  ),
  createDish(
    'bir-2',
    'Hyderabadi Mutton Dum Biryani',
    'Biryani Specials',
    440,
    false,
    'Tender bone-in goat cuts simmered in Royal Nizami spices and sealed under fragrant saffron basmati rice.',
    { prepTime: '26 min', spiceLevel: 'Medium', isSignature: true, customizations: ['Extra Raita', 'Double Masala', 'Nalli Piece Request'] }
  ),
  createDish(
    'bir-3',
    'Chicken Fry Piece Biryani',
    'Biryani Specials',
    350,
    false,
    'Aromatic spiced biryani rice topped with crispy golden-fried Andhra-style masala chicken pieces and curry leaves.',
    { prepTime: '20 min', spiceLevel: 'Spicy', isSignature: true }
  ),
  createDish(
    'bir-4',
    'Chicken 65 Biryani',
    'Biryani Specials',
    360,
    false,
    'Fragrant dum rice crowned with crispy, tangy curry-leaf Chicken 65 bites.',
    { prepTime: '20 min', spiceLevel: 'Spicy' }
  ),
  createDish(
    'bir-5',
    'Vijayawada Chicken Biryani',
    'Biryani Specials',
    370,
    false,
    'Coastal Andhra specialty with boneless spicy marinated chicken roasted in cashew-chilli masala and layered with spiced rice.',
    { prepTime: '22 min', spiceLevel: 'Extra Spicy', isSignature: true }
  ),
  createDish(
    'bir-6',
    'Andhra Spicy Chicken Biryani',
    'Biryani Specials',
    360,
    false,
    'Fiery Guntur red-chilli infused chicken biryani balanced with cooling mint raita.',
    { prepTime: '22 min', spiceLevel: 'Extra Spicy' }
  ),
  createDish(
    'bir-7',
    'Boneless Chicken Biryani',
    'Biryani Specials',
    365,
    false,
    'Succulent boneless chicken morsels folded into aromatic ghee-kissed biryani rice.',
    { prepTime: '20 min', spiceLevel: 'Medium' }
  ),
  createDish(
    'bir-8',
    'Mughlai Chicken Biryani',
    'Biryani Specials',
    380,
    false,
    'Rich saffron, cashew, and boiled-egg Mughlai preparation with tender roasted chicken.',
    { prepTime: '22 min', spiceLevel: 'Mild' }
  ),
  createDish(
    'bir-9',
    'Mutton Keema Biryani',
    'Biryani Specials',
    450,
    false,
    'Slow-spiced minced lamb keema folded seamlessly into fragrant basmati grains and toasted cashews.',
    { prepTime: '25 min', spiceLevel: 'Medium' }
  ),
  createDish(
    'bir-10',
    'Mutton Fry Biryani',
    'Biryani Specials',
    460,
    false,
    'Pepper-roasted mutton fry pieces layered atop aromatic ghee-spiced biryani rice.',
    { prepTime: '26 min', spiceLevel: 'Spicy' }
  ),
  createDish(
    'bir-11',
    'Egg Biryani',
    'Biryani Specials',
    260,
    false,
    'Masala-seared farm eggs nestled in fragrant saffron and caramelized onion dum rice.',
    { prepTime: '18 min', spiceLevel: 'Medium' }
  ),
  createDish(
    'bir-12',
    'Paneer Biryani',
    'Biryani Specials',
    300,
    true,
    'Charred cottage cheese cubes tossed in spiced yogurt gravy and layered with fragrant basmati.',
    { prepTime: '18 min', spiceLevel: 'Medium', isSignature: true }
  ),
  createDish(
    'bir-13',
    'Mushroom Biryani',
    'Biryani Specials',
    290,
    true,
    'Button mushrooms braised in whole spices, mint, and basmati rice cooked on dum.',
    { prepTime: '18 min', spiceLevel: 'Medium' }
  ),
  createDish(
    'bir-14',
    'Veg Dum Biryani',
    'Biryani Specials',
    260,
    true,
    'Garden vegetables, paneer, saffron milk, and rose water slow-cooked in classic Hyderabadi dum style.',
    { prepTime: '18 min', spiceLevel: 'Mild' }
  ),
  createDish(
    'bir-15',
    'Gongura Chicken Biryani',
    'Biryani Specials',
    380,
    false,
    'Tangy sorrel-leaf (gongura) infused chicken layered with aromatic Andhra spices and basmati.',
    { prepTime: '22 min', spiceLevel: 'Spicy' }
  ),
  createDish(
    'bir-16',
    'Prawn Biryani',
    'Biryani Specials',
    440,
    false,
    'Jumbo coastal prawns sautéed with garlic, curry leaves, and saffron basmati rice.',
    { prepTime: '22 min', spiceLevel: 'Spicy' }
  ),
  createDish(
    'bir-17',
    'Fish Biryani',
    'Biryani Specials',
    410,
    false,
    'Boneless spice-crusted coastal fish fillets steamed delicately with fragrant dum rice.',
    { prepTime: '22 min', spiceLevel: 'Medium' }
  ),
  createDish(
    'bir-18',
    'Special Family Pack Biryani',
    'Biryani Specials',
    980,
    false,
    'Generous celebratory handi serving 4–5 guests with Chicken Dum Biryani, Chicken 65, boiled eggs, salan, and raita.',
    { prepTime: '28 min', spiceLevel: 'Medium', isSignature: true, customizations: ['All Veg Option', 'Mutton Upgrade (+₹220)'] }
  ),

  // B. TANDOORI SPECIALS
  createDish(
    'tan-1',
    'Tandoori Chicken',
    'Tandoori Specials',
    360,
    false,
    'Classic clay-oven roasted half/full chicken marinated 24 hours in Kashmiri chilli, hung curd, and charred spices.',
    { prepTime: '22 min', spiceLevel: 'Medium', isSignature: true, customizations: ['Half (4 pcs)', 'Full (8 pcs)', 'Extra Mint Chutney'] }
  ),
  createDish(
    'tan-2',
    'Chicken Tikka',
    'Tandoori Specials',
    320,
    false,
    'Smoky boneless chicken thighs skewered with bell peppers and kissed by charcoal embers.',
    { prepTime: '18 min', spiceLevel: 'Medium', isSignature: true }
  ),
  createDish(
    'tan-3',
    'Malai Chicken Tikka',
    'Tandoori Specials',
    340,
    false,
    'Silky cream, cardamom, and aged cheddar marinated chicken morsels grilled until melt-in-mouth.',
    { prepTime: '18 min', spiceLevel: 'Mild' }
  ),
  createDish(
    'tan-4',
    'Chicken Tangdi Kebab',
    'Tandoori Specials',
    350,
    false,
    'Juicy spice-stuffed chicken drumsticks roasted in the tandoor and brushed with herb butter.',
    { prepTime: '20 min', spiceLevel: 'Medium' }
  ),
  createDish(
    'tan-5',
    'Tandoori Wings',
    'Tandoori Specials',
    290,
    false,
    'Crispy charred wings glazed in smoky tandoori marinade with pickled onions.',
    { prepTime: '16 min', spiceLevel: 'Spicy' }
  ),
  createDish(
    'tan-6',
    'Afghani Chicken',
    'Tandoori Specials',
    370,
    false,
    'Rich cashew-cream, white pepper, and saffron marinated chicken charred lightly over glowing coals.',
    { prepTime: '20 min', spiceLevel: 'Mild' }
  ),
  createDish(
    'tan-7',
    'Tandoori Prawns',
    'Tandoori Specials',
    450,
    false,
    'King prawns glazed in carom-seed, turmeric, and smoky paprika marinade roasted on skewers.',
    { prepTime: '18 min', spiceLevel: 'Medium', isSignature: true }
  ),
  createDish(
    'tan-8',
    'Paneer Tikka',
    'Tandoori Specials',
    290,
    true,
    'Artisan cottage cheese cubes, onion petals, and bell peppers charred in traditional tandoori masala.',
    { prepTime: '16 min', spiceLevel: 'Medium', isSignature: true }
  ),
  createDish(
    'tan-9',
    'Malai Paneer Tikka',
    'Tandoori Specials',
    310,
    true,
    'Velvety cashew-cream and saffron marinated paneer grilled gently in the clay oven.',
    { prepTime: '16 min', spiceLevel: 'Mild' }
  ),
  createDish(
    'tan-10',
    'Tandoori Mushroom',
    'Tandoori Specials',
    270,
    true,
    'Stuffed button mushrooms marinated in spiced yogurt and roasted over charcoal.',
    { prepTime: '15 min', spiceLevel: 'Medium' }
  ),
  createDish(
    'tan-11',
    'Garlic Naan',
    'Tandoori Specials',
    85,
    true,
    'Hand-stretched clay-oven flatbread topped with roasted garlic, coriander, and cultured butter.',
    { prepTime: '8 min', spiceLevel: 'Mild' }
  ),
  createDish(
    'tan-12',
    'Butter Naan',
    'Tandoori Specials',
    70,
    true,
    'Fluffy blistered tandoori naan brushed generously with warm melted butter.',
    { prepTime: '7 min', spiceLevel: 'Mild' }
  ),
  createDish(
    'tan-13',
    'Cheese Naan',
    'Tandoori Specials',
    110,
    true,
    'Golden tandoor-baked naan stuffed with molten mozzarella and spiced herbs.',
    { prepTime: '9 min', spiceLevel: 'Mild' }
  ),
  createDish(
    'tan-14',
    'Tandoori Roti',
    'Tandoori Specials',
    50,
    true,
    'Crisp whole-wheat flatbread baked fresh on the inner walls of our charcoal tandoor.',
    { prepTime: '6 min', spiceLevel: 'Mild' }
  ),

  // C. SOUTH INDIAN CUISINE
  createDish('sou-1', 'Masala Dosa', 'South Indian Cuisine', 140, true, 'Crisp golden fermented crepe filled with spiced potato-onion masala, served with coconut chutney & sambar.', { prepTime: '10 min', spiceLevel: 'Medium', isSignature: true }),
  createDish('sou-2', 'Plain Dosa', 'South Indian Cuisine', 110, true, 'Paper-crisp roasted rice-lentil dosa served with trio chutneys and piping-hot sambar.', { prepTime: '8 min', spiceLevel: 'Mild' }),
  createDish('sou-3', 'Mysore Masala Dosa', 'South Indian Cuisine', 160, true, 'Layered with fiery red garlic chutney inside and stuffed with buttery potato palya.', { prepTime: '12 min', spiceLevel: 'Spicy' }),
  createDish('sou-4', 'Onion Dosa', 'South Indian Cuisine', 145, true, 'Crispy dosa studded with caramelized red onions, green chillies, and fresh coriander.', { prepTime: '10 min', spiceLevel: 'Medium' }),
  createDish('sou-5', 'Idli', 'South Indian Cuisine', 90, true, 'Pillow-soft steamed rice cakes served with aromatic sambar and fresh coconut-ginger chutneys.', { prepTime: '7 min', spiceLevel: 'Mild' }),
  createDish('sou-6', 'Vada', 'South Indian Cuisine', 100, true, 'Crispy golden lentil doughnuts spiced with black pepper and curry leaves.', { prepTime: '8 min', spiceLevel: 'Mild' }),
  createDish('sou-7', 'Pesarattu', 'South Indian Cuisine', 150, true, 'Protein-rich Andhra green-moong crepe topped with ginger, cumin, and finely chopped onions.', { prepTime: '12 min', spiceLevel: 'Medium' }),
  createDish('sou-8', 'Upma', 'South Indian Cuisine', 95, true, 'Roasted semolina tempered with mustard seeds, cashews, curry leaves, and pure ghee.', { prepTime: '8 min', spiceLevel: 'Mild' }),
  createDish('sou-9', 'Pongal', 'South Indian Cuisine', 120, true, 'Comforting ghee-laden rice and moong dal porridge tempered with crushed black pepper and cashews.', { prepTime: '10 min', spiceLevel: 'Mild' }),
  createDish('sou-10', 'Andhra Meals', 'South Indian Cuisine', 260, true, 'Traditional banana-leaf style spread with steamed rice, pappu, sambar, rasam, pickle, papad, and sweet.', { prepTime: '15 min', spiceLevel: 'Medium', isSignature: true }),
  createDish('sou-11', 'South Indian Thali', 'South Indian Cuisine', 250, true, 'Wholesome regional platter featuring mini dosa, idli, vada, curries, curd rice, and payasam.', { prepTime: '15 min', spiceLevel: 'Medium' }),
  createDish('sou-12', 'Curd Rice', 'South Indian Cuisine', 120, true, 'Cool creamy yogurt rice tempered with mustard seeds, pomegranate pearls, and ginger.', { prepTime: '8 min', spiceLevel: 'Cooling' }),
  createDish('sou-13', 'Lemon Rice', 'South Indian Cuisine', 130, true, 'Zesty turmeric rice tossed with roasted peanuts, chana dal, and fragrant curry leaves.', { prepTime: '8 min', spiceLevel: 'Mild' }),
  createDish('sou-14', 'Tamarind Rice', 'South Indian Cuisine', 135, true, 'Temple-style puliyogare rice glazed in spiced tangy tamarind reduction and roasted sesame.', { prepTime: '10 min', spiceLevel: 'Medium' }),
  createDish('sou-15', 'Sambar Rice', 'South Indian Cuisine', 140, true, 'Velvety lentil-vegetable sambar simmered with rice and finished with ghee tadka.', { prepTime: '10 min', spiceLevel: 'Medium' }),
  createDish('sou-16', 'Andhra Chicken Fry', 'South Indian Cuisine', 310, false, 'Dry-roasted coastal chicken tossed in freshly ground pepper, curry leaves, and Guntur chilli.', { prepTime: '18 min', spiceLevel: 'Extra Spicy', isSignature: true }),
  createDish('sou-17', 'Gongura Mutton', 'South Indian Cuisine', 410, false, 'Slow-braised mutton cooked with tangy sorrel leaves and bold Andhra spices.', { prepTime: '24 min', spiceLevel: 'Spicy' }),
  createDish('sou-18', 'Royyala Iguru', 'South Indian Cuisine', 420, false, 'Coastal Andhra spicy prawn masala simmered with caramelized onions and crushed spices.', { prepTime: '18 min', spiceLevel: 'Spicy' }),

  // D. NORTH INDIAN CUISINE
  createDish('nor-1', 'Butter Chicken', 'North Indian Cuisine', 350, false, 'Charred tandoori chicken simmered in velvety San Marzano tomato, butter, and fenugreek makhani gravy.', { prepTime: '18 min', spiceLevel: 'Mild', isSignature: true }),
  createDish('nor-2', 'Chicken Tikka Masala', 'North Indian Cuisine', 360, false, 'Smoky chicken tikka folded into spiced onion-tomato masala with roasted bell peppers.', { prepTime: '18 min', spiceLevel: 'Medium' }),
  createDish('nor-3', 'Kadai Chicken', 'North Indian Cuisine', 340, false, 'Wok-tossed chicken with crushed coriander seeds, dried red chillies, and crisp capsicum.', { prepTime: '18 min', spiceLevel: 'Spicy' }),
  createDish('nor-4', 'Mutton Rogan Josh', 'North Indian Cuisine', 430, false, 'Kashmiri-style slow-braised lamb curry perfumed with fennel, saffron, and Kashmiri chilli.', { prepTime: '24 min', spiceLevel: 'Medium', isSignature: true }),
  createDish('nor-5', 'Dal Makhani', 'North Indian Cuisine', 250, true, '24-hour slow-simmered black urad lentils finished with cream, butter, and smoked charcoal aroma.', { prepTime: '15 min', spiceLevel: 'Mild', isSignature: true }),
  createDish('nor-6', 'Paneer Butter Masala', 'North Indian Cuisine', 290, true, 'Soft cottage cheese cubes bathed in rich butter-tomato cashew gravy.', { prepTime: '15 min', spiceLevel: 'Mild', isSignature: true }),
  createDish('nor-7', 'Shahi Paneer', 'North Indian Cuisine', 300, true, 'Royal saffron-cardamom cashew cream gravy with velvety paneer triangles.', { prepTime: '16 min', spiceLevel: 'Mild' }),
  createDish('nor-8', 'Palak Paneer', 'North Indian Cuisine', 280, true, 'Fresh blanched spinach puree tempered with roasted garlic and golden paneer cubes.', { prepTime: '15 min', spiceLevel: 'Mild' }),
  createDish('nor-9', 'Chole Bhature', 'North Indian Cuisine', 210, true, 'Spiced Punjabi chickpea curry paired with two puffed golden bhaturas and pickled onions.', { prepTime: '14 min', spiceLevel: 'Medium' }),
  createDish('nor-10', 'Rajma Chawal', 'North Indian Cuisine', 200, true, 'Home-style Kashmiri red kidney bean curry served over steamed basmati rice.', { prepTime: '12 min', spiceLevel: 'Mild' }),
  createDish('nor-11', 'North Indian Thali', 'North Indian Cuisine', 320, true, 'Royal feast featuring Paneer Butter Masala, Dal Makhani, jeera rice, 2 butter naans, raita, and gulab jamun.', { prepTime: '18 min', spiceLevel: 'Medium' }),

  // E. CHINESE AND INDO-CHINESE
  createDish('chi-1', 'Chicken Fried Rice', 'Chinese & Indo-Chinese', 240, false, 'Smoky wok-tossed basmati rice with tender chicken, spring onions, and soy-pepper seasoning.', { prepTime: '14 min', spiceLevel: 'Medium' }),
  createDish('chi-2', 'Veg Fried Rice', 'Chinese & Indo-Chinese', 200, true, 'Crisp seasonal vegetables tossed over high flame with fragrant rice and light soy.', { prepTime: '12 min', spiceLevel: 'Mild' }),
  createDish('chi-3', 'Schezwan Fried Rice', 'Chinese & Indo-Chinese', 230, true, 'Fiery house-made Schezwan chilli-garlic fried rice with crunchy cabbage and scallions.', { prepTime: '14 min', spiceLevel: 'Spicy' }),
  createDish('chi-4', 'Chicken Noodles', 'Chinese & Indo-Chinese', 245, false, 'Street-style wok-tossed noodles with shredded chicken, crisp veggies, and dark soy.', { prepTime: '14 min', spiceLevel: 'Medium' }),
  createDish('chi-5', 'Veg Hakka Noodles', 'Chinese & Indo-Chinese', 210, true, 'Silky Hakka noodles stir-fried with julienned bell peppers, carrots, and sesame oil.', { prepTime: '12 min', spiceLevel: 'Mild' }),
  createDish('chi-6', 'Chilli Chicken', 'Chinese & Indo-Chinese', 290, false, 'Crispy chicken tossed with green chillies, garlic, soy glaze, and crunchy capsicum.', { prepTime: '15 min', spiceLevel: 'Spicy', isSignature: true }),
  createDish('chi-7', 'Chicken Manchurian', 'Chinese & Indo-Chinese', 285, false, 'Savory ginger-garlic soy glazed chicken dumplings finished with spring onions.', { prepTime: '15 min', spiceLevel: 'Medium' }),
  createDish('chi-8', 'Gobi Manchurian', 'Chinese & Indo-Chinese', 230, true, 'Golden cauliflower florets coated in tangy garlic-soy Indo-Chinese glaze.', { prepTime: '14 min', spiceLevel: 'Medium' }),
  createDish('chi-9', 'Paneer Chilli', 'Chinese & Indo-Chinese', 265, true, 'Wok-seared cottage cheese cubes tossed with fiery chillies, onions, and bell peppers.', { prepTime: '14 min', spiceLevel: 'Spicy' }),
  createDish('chi-10', 'Crispy Corn', 'Chinese & Indo-Chinese', 210, true, 'Crunchy golden sweet corn kernels tossed in cracked pepper, chilli flakes, and spring onions.', { prepTime: '12 min', spiceLevel: 'Medium' }),
  createDish('chi-11', 'Chicken Lollipop', 'Chinese & Indo-Chinese', 300, false, 'Frenched chicken winglets fried crisp and glazed in spicy Schezwan-garlic reduction.', { prepTime: '16 min', spiceLevel: 'Spicy', isSignature: true }),

  // F. STARTERS
  createDish('sta-1', 'Chicken 65', 'Starters', 290, false, 'Hyderabadi favorite—crisp spiced chicken tempered with curry leaves, garlic, and green chillies.', { prepTime: '15 min', spiceLevel: 'Spicy', isSignature: true }),
  createDish('sta-2', 'Chicken Majestic', 'Starters', 310, false, 'Velvety strips of chicken tossed in spiced buttermilk reduction, cashews, and mint.', { prepTime: '16 min', spiceLevel: 'Medium' }),
  createDish('sta-3', 'Apollo Fish', 'Starters', 350, false, 'Crispy boneless fish strips coated in aromatic Hyderabadi curry-leaf chilli glaze.', { prepTime: '16 min', spiceLevel: 'Spicy', isSignature: true }),
  createDish('sta-4', 'Chilli Chicken (Dry)', 'Starters', 285, false, 'Crisp wok-tossed chicken starter with charred peppers and roasted garlic.', { prepTime: '15 min', spiceLevel: 'Spicy' }),
  createDish('sta-5', 'Chicken Manchurian (Dry)', 'Starters', 280, false, 'Bite-sized golden chicken morsels tossed in savory ginger-scallion glaze.', { prepTime: '15 min', spiceLevel: 'Medium' }),
  createDish('sta-6', 'Paneer 65', 'Starters', 250, true, 'Crisp spiced paneer cubes tempered with crackling mustard seeds and curry leaves.', { prepTime: '14 min', spiceLevel: 'Spicy' }),
  createDish('sta-7', 'Gobi 65', 'Starters', 220, true, 'Crunchy South Indian spiced cauliflower bites served with mint chutney.', { prepTime: '13 min', spiceLevel: 'Spicy' }),
  createDish('sta-8', 'Veg Manchurian (Dry)', 'Starters', 220, true, 'Crisp vegetable medallions glazed in garlic-soy Indo-Chinese sauce.', { prepTime: '14 min', spiceLevel: 'Medium' }),
  createDish('sta-9', 'Crispy Baby Corn', 'Starters', 230, true, 'Golden batter-fried baby corn tossed in toasted sesame and chilli-garlic seasoning.', { prepTime: '13 min', spiceLevel: 'Medium' }),
  createDish('sta-10', 'Onion Pakoda', 'Starters', 150, true, 'Crisp spiced gram-flour onion fritters served hot with tamarind and mint chutneys.', { prepTime: '10 min', spiceLevel: 'Mild' }),
  createDish('sta-11', 'Samosa', 'Starters', 120, true, 'Flaky golden pastry triangles filled with spiced potatoes, peas, and roasted cumin.', { prepTime: '8 min', spiceLevel: 'Mild' }),
  createDish('sta-12', 'Fish Fry', 'Starters', 340, false, 'Tawa-seared coastal fish fillets marinated in turmeric, red chilli, and lemon.', { prepTime: '16 min', spiceLevel: 'Spicy' }),

  // G. PIZZA AND BURGERS
  createDish('piz-1', 'Margherita Pizza', 'Pizza & Burgers', 280, true, 'Stone-baked artisanal crust topped with San Marzano tomato sauce, mozzarella, and fresh basil.', { prepTime: '14 min', spiceLevel: 'Mild' }),
  createDish('piz-2', 'Farmhouse Pizza', 'Pizza & Burgers', 330, true, 'Loaded with roasted bell peppers, sweet corn, mushrooms, olives, and melted mozzarella.', { prepTime: '15 min', spiceLevel: 'Mild' }),
  createDish('piz-3', 'Paneer Tikka Pizza', 'Pizza & Burgers', 360, true, 'Fusion favorite with smoky tandoori paneer tikka, red onions, and makhani drizzle.', { prepTime: '16 min', spiceLevel: 'Medium', isSignature: true }),
  createDish('piz-4', 'Chicken Tikka Pizza', 'Pizza & Burgers', 390, false, 'Wood-fired style pizza topped with charred chicken tikka, jalapenos, and mozzarella.', { prepTime: '16 min', spiceLevel: 'Medium' }),
  createDish('piz-5', 'BBQ Chicken Pizza', 'Pizza & Burgers', 395, false, 'Smoky barbecue-glazed chicken, caramelized onions, and cheddar-mozzarella blend.', { prepTime: '16 min', spiceLevel: 'Mild' }),
  createDish('piz-6', 'Classic Veg Burger', 'Pizza & Burgers', 190, true, 'Crispy herb-potato vegetable patty, melted cheddar, crunchy slaw, and toasted brioche bun.', { prepTime: '12 min', spiceLevel: 'Mild' }),
  createDish('piz-7', 'Crispy Chicken Burger', 'Pizza & Burgers', 240, false, 'Buttermilk-fried spiced chicken fillet with pickled gherkins and chipotle mayo.', { prepTime: '14 min', spiceLevel: 'Medium' }),
  createDish('piz-8', 'Double Cheese Burger', 'Pizza & Burgers', 270, false, 'Double seared patties layered with molten cheddar, caramelized onions, and house sauce.', { prepTime: '14 min', spiceLevel: 'Mild' }),

  // H. DESSERTS
  createDish('des-1', 'Gulab Jamun', 'Desserts', 110, true, 'Warm golden milk-solid dumplings soaked in cardamom-rose sugar syrup.', { prepTime: '6 min', spiceLevel: 'Sweet', isSignature: true }),
  createDish('des-2', 'Double Ka Meetha', 'Desserts', 150, true, 'Hyderabadi royal bread pudding simmered in saffron milk, khoya, and toasted pistachios.', { prepTime: '8 min', spiceLevel: 'Sweet', isSignature: true }),
  createDish('des-3', 'Qubani Ka Meetha', 'Desserts', 170, true, 'Slow-stewed Hunza apricots topped with fresh malai cream and slivered almonds.', { prepTime: '8 min', spiceLevel: 'Sweet' }),
  createDish('des-4', 'Rasmalai', 'Desserts', 140, true, 'Delicate cottage cheese discs chilled in saffron-pistachio thickened milk.', { prepTime: '5 min', spiceLevel: 'Sweet' }),
  createDish('des-5', 'Gajar Ka Halwa', 'Desserts', 160, true, 'Slow-roasted winter red carrots cooked with pure ghee, khoya, and cashews.', { prepTime: '8 min', spiceLevel: 'Sweet' }),
  createDish('des-6', 'Kulfi', 'Desserts', 120, true, 'Traditional dense malai-pistachio Indian ice cream served on a matka or stick.', { prepTime: '4 min', spiceLevel: 'Sweet' }),
  createDish('des-7', 'Ice Cream', 'Desserts', 110, true, 'Two artisan scoops—choose from Vanilla Bean, Belgian Chocolate, or Alphonso Mango.', { prepTime: '4 min', spiceLevel: 'Sweet' }),
  createDish('des-8', 'Brownie', 'Desserts', 175, true, 'Warm dark-chocolate fudge brownie drizzled with chocolate ganache.', { prepTime: '7 min', spiceLevel: 'Sweet' }),
  createDish('des-9', 'Cheesecake', 'Desserts', 220, true, 'Creamy baked cheesecake with toasted biscuit crust and berry compote.', { prepTime: '6 min', spiceLevel: 'Sweet' }),

  // I. BEVERAGES
  createDish('bev-1', 'Mango Lassi', 'Beverages', 130, true, 'Thick churned yogurt blended with sweet Alphonso mango pulp and a hint of cardamom.', { prepTime: '5 min', spiceLevel: 'Cooling', isSignature: true }),
  createDish('bev-2', 'Sweet Lassi', 'Beverages', 100, true, 'Classic Punjabi chilled whipped curd topped with malai and rose water.', { prepTime: '5 min', spiceLevel: 'Cooling' }),
  createDish('bev-3', 'Buttermilk', 'Beverages', 75, true, 'Refreshing spiced chaas infused with roasted cumin, ginger, mint, and black salt.', { prepTime: '4 min', spiceLevel: 'Cooling' }),
  createDish('bev-4', 'Fresh Lime Soda', 'Beverages', 85, true, 'Sparkling chilled lime refresher served sweet, salted, or mixed masala style.', { prepTime: '4 min', spiceLevel: 'Cooling' }),
  createDish('bev-5', 'Masala Chai', 'Beverages', 65, true, 'Brewed Assam tea simmered with crushed ginger, green cardamom, cloves, and milk.', { prepTime: '5 min', spiceLevel: 'Mild', isSignature: true }),
  createDish('bev-6', 'Filter Coffee', 'Beverages', 80, true, 'Authentic South Indian brass-davara frothy decoction coffee.', { prepTime: '5 min', spiceLevel: 'Mild' }),
  createDish('bev-7', 'Cold Coffee', 'Beverages', 135, true, 'Creamy whipped iced espresso shake topped with cocoa dust.', { prepTime: '5 min', spiceLevel: 'Cooling' }),
  createDish('bev-8', 'Fresh Juices', 'Beverages', 120, true, 'Seasonal cold-pressed pomegranate, watermelon, or sweet lime juice.', { prepTime: '5 min', spiceLevel: 'Cooling' }),
  createDish('bev-9', 'Soft Drinks', 'Beverages', 60, true, 'Chilled sparkling cola, lemon-lime, or orange soda served with ice and lime.', { prepTime: '2 min', spiceLevel: 'Cooling' }),
];
