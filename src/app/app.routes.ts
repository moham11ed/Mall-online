import { Routes } from '@angular/router';
import { Stores } from './Components/stores/stores';
import { Onestore } from './Components/onestore/onestore';
import { ProductDetail } from './Components/product-detail/product-detail';
import { Register } from './Components/register/register';
import { Login } from './Components/login/login';
import { About } from './Components/about/about';
import { Contact } from './Components/contact/contact';
import { Cart } from './Components/cart/cart';
import { VendorDashboard } from './Dashboards/vendor-dashboard/vendor-dashboard';
import { AdminDashboard } from './Dashboards/admin-dashboard/admin-dashboard';
import { CustomerDashboard } from './Dashboards/customer-dashboard/customer-dashboard';
import { Payment } from './Components/payment/payment';
import { OrderSuccess } from './Components/order-success/order-success';

export const routes: Routes = [

     { path: '', redirectTo: '/stores', pathMatch: 'full' },
  { path: 'stores', component: Stores },
    {
    path: 'store/:storeId',
    component: Onestore
  },
  
  
  { path: 'product/:productId', component: ProductDetail },
  { path: 'register', component: Register },
  { path: 'login', component: Login },
  { path: 'about', component: About },
  { path: 'contact', component: Contact },
  { path: 'cart', component: Cart },
  { path: 'vendor', component: VendorDashboard, title: 'profile' },
  { path: 'admin', component: AdminDashboard, title: 'profile' },
  { path: 'user', component: CustomerDashboard, title: 'profile' },
  { path: 'payment' , component: Payment},
  { path: 'order-success', component: OrderSuccess },
  
  
];
