import { Component, OnInit, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { NgIf, CurrencyPipe, NgForOf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../Services/cart-service';
import { PaymentService } from '../../Services/payment-service';

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [NgIf, FormsModule, CurrencyPipe, NgForOf],
  templateUrl: './payment.html',
  styleUrls: ['./payment.css']
})
export class Payment implements OnInit, AfterViewInit, OnDestroy {
  paymentMethod: 'stripe' | 'cash' = 'cash';
  processing = false;
  error: string | null = null;
  cardElementInitialized = false;

  @ViewChild('cardElement') cardElementRef!: ElementRef;

  constructor(
    public cartService: CartService,
    public paymentService: PaymentService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // التحقق من وجود عناصر في العربة
    if (this.cartService.getCart().length === 0) {
      this.router.navigate(['/cart']);
      return;
    }

    this.paymentService.error$.subscribe(error => {
      this.error = error;
    });

    this.paymentService.loading$.subscribe(loading => {
      this.processing = loading;
    });
  }

  async ngAfterViewInit(): Promise<void> {
    // تأخير لضمان تحميل DOM
    setTimeout(async () => {
      if (this.paymentMethod === 'stripe' && this.cardElementRef) {
        await this.initCardElement();
      }
    }, 100);
  }

  ngOnDestroy(): void {
    this.paymentService.destroy();
  }

  async initCardElement(): Promise<void> {
    if (this.cardElementInitialized || !this.cardElementRef) {
      return;
    }

    try {
      await this.paymentService.createCardElement(this.cardElementRef.nativeElement);
      this.cardElementInitialized = true;
      this.error = null;
    } catch (error: any) {
      console.error('Card element initialization error:', error);
      this.error = 'Failed to initialize payment form';
    }
  }

  async onPaymentMethodChange(): Promise<void> {
    this.error = null;
    
    if (this.paymentMethod === 'stripe' && !this.cardElementInitialized) {
      // تأخير قصير للسماح للـ DOM بالتحديث
      setTimeout(async () => {
        if (this.cardElementRef) {
          await this.initCardElement();
        }
      }, 100);
    }
  }

  async processPayment(): Promise<void> {
    if (this.processing) {
      return;
    }

    try {
      this.processing = true;
      this.error = null;

      // التحقق من الطريقة المختارة
      if (this.paymentMethod === 'stripe' && !this.cardElementInitialized) {
        throw new Error('Payment form is not ready. Please try again.');
      }

      let orderId: string;

      if (this.paymentMethod === 'stripe') {
        orderId = await this.paymentService.processStripePayment();
      } else {
        orderId = await this.paymentService.createCashOrder();
      }

      // الانتقال لصفحة النجاح
      this.router.navigate(['/order-success'], { 
        state: { orderId, paymentMethod: this.paymentMethod } 
      });

    } catch (error: any) {
      console.error('Payment error:', error);
      this.error = this.getErrorMessage(error);
    } finally {
      this.processing = false;
    }
  }

  private getErrorMessage(error: any): string {
    if (error?.error?.message) {
      return error.error.message;
    }
    if (error?.message) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    return 'Payment processing failed. Please try again.';
  }

  // Helper methods for template
  hasCartItems(): boolean {
    return this.cartService.getCart().length > 0;
  }

  getTotalAmount(): number {
    return this.paymentService.getTotalWithTax();
  }
}