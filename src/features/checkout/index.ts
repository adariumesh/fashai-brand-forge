/**
 * Checkout Feature Module
 * 
 * This module contains all payment and checkout functionality:
 * - Payment processing
 * - Order management
 * - Address management
 * - Mobile payment optimization
 */

// Export checkout components
export { default as CheckoutPage } from './components/CheckoutPage';
export { default as GuestCheckout } from './components/GuestCheckout';
export { default as OrderConfirmation } from './components/OrderConfirmation';
export { StreamlinedPaymentPortal } from './components/StreamlinedPaymentPortal';
export { MobilePayment } from './components/MobilePayment';
export { AddressAutocomplete } from './components/AddressAutocomplete';

// Export checkout services
export * from './services/paymentService';
export * from './services/paypalProvider';

// Export checkout types
export type { PaymentOrder, PaymentResult, CheckoutState } from './types';