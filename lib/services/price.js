// Local Price Comparison Engine - Public service
// Users search for products and compare prices across local stores.

// Sample product database for Bangladesh market (for demonstration)
const PRODUCT_DATABASE = [
  {
    id: 'p1',
    name: 'Rice BR-28 (5 kg)',
    category: 'groceries',
    stores: [
      { name: 'Shwapno', price: 260, deliveryFee: 30, available: true, location: 'Dhaka', rating: 4.2 },
      { name: 'Meena Bazar', price: 275, deliveryFee: 40, available: true, location: 'Dhaka', rating: 4.1 },
      { name: 'Local Market', price: 245, deliveryFee: 0, available: true, location: 'Dhaka', rating: 3.8 },
    ],
  },
  {
    id: 'p2',
    name: 'Onion (1 kg)',
    category: 'groceries',
    stores: [
      { name: 'Shwapno', price: 45, deliveryFee: 30, available: true, location: 'Dhaka', rating: 4.2 },
      { name: 'Meena Bazar', price: 50, deliveryFee: 40, available: true, location: 'Dhaka', rating: 4.1 },
      { name: 'Local Market', price: 40, deliveryFee: 0, available: true, location: 'Dhaka', rating: 3.8 },
    ],
  },
  {
    id: 'p3',
    name: 'Samsung Galaxy A14',
    category: 'electronics',
    stores: [
      { name: 'Startech', price: 28500, deliveryFee: 100, available: true, location: 'Dhaka', rating: 4.4 },
      { name: 'Pickaboo', price: 29000, deliveryFee: 0, available: true, location: 'Dhaka', rating: 4.3 },
      { name: 'Raja Computers', price: 28000, deliveryFee: 50, available: true, location: 'Dhaka', rating: 4.0 },
    ],
  },
  {
    id: 'p4',
    name: 'iPhone 15',
    category: 'electronics',
    stores: [
      { name: 'Startech', price: 155000, deliveryFee: 200, available: true, location: 'Dhaka', rating: 4.4 },
      { name: 'Apple Bangladesh (authorized)', price: 158000, deliveryFee: 0, available: true, location: 'Dhaka', rating: 4.8 },
      { name: 'Pickaboo', price: 157000, deliveryFee: 100, available: true, location: 'Dhaka', rating: 4.3 },
    ],
  },
  {
    id: 'p5',
    name: 'Cooking Oil Soybean (5 liter)',
    category: 'groceries',
    stores: [
      { name: 'Shwapno', price: 650, deliveryFee: 30, available: true, location: 'Dhaka', rating: 4.2 },
      { name: 'Meena Bazar', price: 670, deliveryFee: 40, available: true, location: 'Dhaka', rating: 4.1 },
      { name: 'Local Market', price: 620, deliveryFee: 0, available: true, location: 'Dhaka', rating: 3.8 },
    ],
  },
  {
    id: 'p6',
    name: 'Detergent Powder (5 kg)',
    category: 'groceries',
    stores: [
      { name: 'Shwapno', price: 480, deliveryFee: 30, available: true, location: 'Dhaka', rating: 4.2 },
      { name: 'Meena Bazar', price: 495, deliveryFee: 40, available: true, location: 'Dhaka', rating: 4.1 },
      { name: 'Local Market', price: 460, deliveryFee: 0, available: true, location: 'Dhaka', rating: 3.8 },
    ],
  },
];

const CATEGORIES = [
  'groceries', 'electronics', 'clothing', 'pharmacy', 'furniture', 'other',
];

export function searchProducts(query, category) {
  const q = query.toLowerCase().trim();
  let results = PRODUCT_DATABASE;

  if (q) {
    results = results.filter((p) =>
      p.name.toLowerCase().includes(q) ||
      p.category.includes(q)
    );
  }

  if (category && CATEGORIES.includes(category)) {
    results = results.filter((p) => p.category === category);
  }

  return results.map((p) => {
    const sortedStores = [...p.stores].sort((a, b) => {
      const aTotal = a.price + a.deliveryFee;
      const bTotal = b.price + b.deliveryFee;
      return aTotal - bTotal;
    });
    const best = sortedStores[0];
    return {
      ...p,
      stores: sortedStores,
      bestPrice: best.price,
      bestStore: best.name,
      bestTotal: best.price + best.deliveryFee,
    };
  });
}

export function getProduct(id) {
  return PRODUCT_DATABASE.find((p) => p.id === id);
}

export function getCategories() {
  return CATEGORIES;
}
