import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from "@angular/router";
import { Subscription } from 'rxjs';
import { CartService } from '../../Services/cart-service';
import { AuthService } from '../../Services/auth';

@Component({
  selector: 'app-nav-bar',
  imports: [RouterLink, RouterLinkActive ],
  templateUrl: './nav-bar.html',
  styleUrl: './nav-bar.css'
})
export class NavBar implements OnInit, OnDestroy {
  isCollapsed = true;
  dropdownOpen = false;
  cartItemCount = 0;
  private cartSubscription!: Subscription;
  

  constructor(private cartService: CartService, private authService: AuthService) {}

  ngOnInit(): void {
    this.updateCartCount();
    this.cartSubscription = this.cartService.cart$.subscribe(() => {
      this.updateCartCount();
    });
  }

  ngOnDestroy(): void {
    if (this.cartSubscription) {
      this.cartSubscription.unsubscribe();
    }
  }

  updateCartCount(): void {
    const cart = this.cartService.getCart();
    this.cartItemCount = cart.reduce((total, group) => {
      return total + group.products.reduce((sum, item) => sum + item.quantity, 0);
    }, 0);
  }

  toggleCollapse(): void {
    this.isCollapsed = !this.isCollapsed;
  }

  toggleDropdown(): void {
    this.dropdownOpen = !this.dropdownOpen;
  }

  getDashboardLink(): string {
    if (this.authService.isInRole('Admin')) {
            return '/admin';
          } else if (this.authService.isInRole('Vendor')) {
            return '/vendor';
          } else if (this.authService.isInRole('Customer')) {
            return '/user';
          } else {
            return '/login';
          }
  }
}