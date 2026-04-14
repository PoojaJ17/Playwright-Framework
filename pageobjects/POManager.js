import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';

/**
 * POManager - Page Object Manager
 * 
 * Design Decision: Simplified to only initialize page objects.
 * Does NOT add unnecessary abstraction layers.
 * 
 * Good for: Large frameworks with 20+ pages where initialization is complex
 * Not needed for: Small frameworks (use page objects directly)
 * 
 * Current balance: Minimal but valuable for future scaling
 */

export class POManager {
  constructor(page) {
    this.page = page;
    this.loginPage = new LoginPage(page);
    this.inventoryPage = new InventoryPage(page);
  }

  getLoginPage() {
    return this.loginPage;
  }

  getInventoryPage() {
    return this.inventoryPage;
  }
}
