import { initMenuSearch } from '../ui/menu-search.ts';
import { initProducts } from '../ui/products.ts';

// Home, menu and product pages: cards and product pages become interactive.
initProducts();
// Only the menu page has the search field; elsewhere this does nothing.
initMenuSearch();
