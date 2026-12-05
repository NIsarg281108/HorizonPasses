// Category-tailored food, beverage, and hospitality add-on menus
// shared across Checkout (Step 1) and My Tickets (FoodOrderModal).
import { isStandingConcert } from "../Utils/seats";

export const CATEGORY_MENUS = {
  Movies: {
    key: "Movies",
    heading: "Cinema Concessions",
    subtitle:
      "Fresh snacks & cold beverages ready for express lobby pickup or seat delivery.",
    items: [
      { id: "mov-1", name: "Caramel Popcorn (Large Tub)", price: 9, category: "Snacks" },
      { id: "mov-2", name: "Nachos & Salsa with Warm Cheese", price: 8, category: "Snacks" },
      { id: "mov-3", name: "Iced Cold Coffee", price: 6, category: "Beverages" },
      { id: "mov-4", name: "Chilled Soft Drinks (Large)", price: 5, category: "Beverages" },
      { id: "mov-5", name: "Cinema Combo Meal (Popcorn + Drink + Nachos)", price: 16, category: "Combos" },
      { id: "mov-6", name: "Artisan Dark Chocolate Bites", price: 6, category: "Sweets" },
    ],
  },
  Plays: {
    key: "Plays",
    heading: "Theatre Intermission Lounge",
    subtitle:
      "Pre-order small plates and drinks waiting at the foyer bar during intermission.",
    items: [
      { id: "ply-1", name: "Artisanal Cheese & Cracker Board", price: 14, category: "Small Plates" },
      { id: "ply-2", name: "Sparkling Elderflower Spritz", price: 7, category: "Beverages" },
      { id: "ply-3", name: "Belgian Dark Chocolate Tart", price: 8, category: "Desserts" },
      { id: "ply-4", name: "Cold Coffee or Double Espresso", price: 6, category: "Coffee & Tea" },
      { id: "ply-5", name: "Truffle Mushroom Brioche Sliders", price: 12, category: "Small Plates" },
      { id: "ply-6", name: "Soft Drinks & Sparkling Water", price: 5, category: "Beverages" },
    ],
  },
  Concerts: {
    key: "Concerts",
    heading: "Concert & Festival Refreshments",
    subtitle:
      "Fast-track arena counter pickup and VIP drink tokens with zero queue wait.",
    items: [
      { id: "con-1", name: "Chilled Energy Drinks (2-Pack)", price: 9, category: "Beverages" },
      { id: "con-2", name: "Loaded Street Food Platter", price: 14, category: "Hot Bites" },
      { id: "con-3", name: "Water Bottle Pack (4 × 500ml)", price: 8, category: "Hydration" },
      { id: "con-4", name: "VIP Lounge Drink Token", price: 15, category: "VIP Pass" },
      { id: "con-5", name: "Crispy Peri-Peri Festival Fries", price: 8, category: "Snacks" },
      { id: "con-6", name: "Citrus Cooler & Electrolytes", price: 6, category: "Beverages" },
    ],
  },
  Shows: {
    key: "Shows",
    heading: "Live Show Snacks & Beverages",
    subtitle:
      "Cinema & club favorites delivered straight to your table or express bar pickup.",
    items: [
      { id: "shw-1", name: "Caramel Popcorn Tub", price: 8, category: "Snacks" },
      { id: "shw-2", name: "Nachos & Salsa Platter", price: 9, category: "Snacks" },
      { id: "shw-3", name: "Iced Cold Coffee", price: 6, category: "Beverages" },
      { id: "shw-4", name: "Chilled Soft Drinks", price: 5, category: "Beverages" },
      { id: "shw-5", name: "Showtime Combo Meal (Fries + Drink + Bites)", price: 15, category: "Combos" },
      { id: "shw-6", name: "Citrus Berry Mocktail Pitcher", price: 12, category: "Beverages" },
    ],
  },
  Activities: {
    key: "Activities",
    heading: "Activity Refreshment Packs",
    subtitle:
      "Light bites and hydration packed fresh for your guided experience.",
    items: [
      { id: "act-1", name: "Artisan Sourdough Sandwich Box", price: 11, category: "Light Meals" },
      { id: "act-2", name: "Roasted Nut & Trail Mix Pack", price: 6, category: "Snacks" },
      { id: "act-3", name: "Fresh-Pressed Orange & Ginger Juice", price: 6, category: "Beverages" },
      { id: "act-4", name: "Iced Cold Coffee", price: 5, category: "Beverages" },
      { id: "act-5", name: "Water Bottle Pack (2 × 500ml)", price: 5, category: "Hydration" },
    ],
  },
  "Resorts & Hotels": {
    key: "Resorts & Hotels",
    heading: "Hospitality & Stay Add-Ons",
    subtitle:
      "Curated dining, wellness, and transfer upgrades billed directly to your stay.",
    items: [
      { id: "res-1", name: "Sunrise Breakfast Buffet", price: 24, category: "Dining" },
      { id: "res-2", name: "Poolside Mocktails (Flight of 2)", price: 16, category: "Beverages" },
      { id: "res-3", name: "Private Candlelight Dinner for Two", price: 68, category: "Dining" },
      { id: "res-4", name: "Thermal Spa & Sauna Access", price: 45, category: "Wellness" },
      { id: "res-5", name: "Chauffeur Airport Transfer", price: 35, category: "Transport" },
      { id: "res-6", name: "Late Checkout (2:00 PM) & Turndown", price: 30, category: "Concierge" },
    ],
  },
};

export function getMenuForBooking(bookingOrEvent) {
  if (!bookingOrEvent) return CATEGORY_MENUS.Movies;

  if (isStandingConcert(bookingOrEvent)) {
    return CATEGORY_MENUS.Concerts;
  }

  const category = bookingOrEvent.category;
  if (category && CATEGORY_MENUS[category]) {
    return CATEGORY_MENUS[category];
  }
  return CATEGORY_MENUS.Movies;
}

export function getAddOnButtonLabel(bookingOrEvent) {
  if (!bookingOrEvent) return "Order Snacks";
  if (bookingOrEvent.category === "Resorts & Hotels") {
    return "Stay Add-Ons";
  }
  if (isStandingConcert(bookingOrEvent)) {
    return "Event Refreshments";
  }
  return "Order Snacks";
}

// Backward-compatible flat list
export const mockFoodMenu = [
  ...CATEGORY_MENUS.Movies.items,
  ...CATEGORY_MENUS["Resorts & Hotels"].items,
];