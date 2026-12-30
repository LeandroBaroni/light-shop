import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'LightShop — Vitrine',
    loadComponent: () => import('../pages/storefront/storefront.page').then(m => m.StorefrontPage)
  },
  {
    path: 'checkout',
    title: 'LightShop — Checkout',
    loadComponent: () => import('../pages/checkout/checkout.page').then(m => m.CheckoutPage)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
