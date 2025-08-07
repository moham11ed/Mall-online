import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { BehaviorSubject, Observable } from 'rxjs';
import { loadStripe, Stripe, StripeElements, StripeCardElement } from '@stripe/stripe-js';
import { CartService } from './cart-service';

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private stripe: Stripe | null = null;
  private elements: StripeElements | null = null;
  private cardElement: StripeCardElement | null = null;
  
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new BehaviorSubject<string | null>(null);

  loading$: Observable<boolean> = this.loadingSubject.asObservable();
  error$: Observable<string | null> = this.errorSubject.asObservable();

  constructor(
    private http: HttpClient,
    private cartService: CartService
  ) {
    this.initializeStripe();
  }

  private async initializeStripe(): Promise<void> {
    try {
      this.stripe = await loadStripe(environment.stripePublishableKey);
    } catch (error) {
      console.error('Failed to initialize Stripe:', error);
      this.errorSubject.next('Failed to initialize payment system');
    }
  }

  async createCardElement(element: HTMLElement): Promise<void> {
    if (!this.stripe) {
      throw new Error('Stripe not initialized');
    }

    // إزالة العنصر السابق إذا كان موجوداً
    if (this.cardElement) {
      this.cardElement.unmount();
    }

    this.elements = this.stripe.elements();
    this.cardElement = this.elements.create('card', {
      style: {
        base: {
          fontSize: '16px',
          color: '#424770',
          '::placeholder': {
            color: '#aab7c4',
          },
        },
        invalid: {
          color: '#9e2146',
        },
      },
    });
    
    this.cardElement.mount(element);

    // إضافة مستمع للأخطاء
    this.cardElement.on('change', (event) => {
      if (event.error) {
        this.errorSubject.next(event.error.message);
      } else {
        this.errorSubject.next(null);
      }
    });
  }

  async processStripePayment(): Promise<string> {
    if (!this.stripe || !this.cardElement) {
      throw new Error('Payment system not ready');
    }

    this.loadingSubject.next(true);
    this.errorSubject.next(null);

    try {
      // 1. إنشاء الطلب أولاً
      const orderResponse: any = await this.createOrder();
      
      // 2. إنشاء Payment Intent للمبلغ الإجمالي
      const totalAmount = this.getTotalWithTax();
      const paymentResponse = await this.createPaymentIntent(totalAmount);

      // 3. تأكيد الدفع مع Stripe
      const { error, paymentIntent } = await this.stripe.confirmCardPayment(
        paymentResponse.clientSecret,
        {
          payment_method: {
            card: this.cardElement,
            billing_details: {
              name: 'Customer Name' // يمكن تحسينه لاحقاً
            }
          }
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      // 4. تأكيد الدفع مع الخادم
      if (paymentIntent && paymentIntent.status === 'succeeded') {
        await this.confirmPayment(paymentIntent.id);
        this.cartService.clearCart();
        return orderResponse.orderId;
      } else {
        throw new Error('Payment was not completed successfully');
      }

    } catch (error: any) {
      console.error('Payment error:', error);
      this.errorSubject.next(error.message || 'Payment failed');
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async createCashOrder(): Promise<string> {
    this.loadingSubject.next(true);
    try {
      const response = await this.createOrder();
      this.cartService.clearCart();
      return response.orderId;
    } catch (error: any) {
      this.errorSubject.next(error.message || 'Order creation failed');
      throw error;
    } finally {
      this.loadingSubject.next(false);
    }
  }

  private prepareOrderItems(): any[] {
    return this.cartService.getCart().flatMap(group =>
      group.products.map(item => ({
        ProductID: item.product.productID,
        Quantity: item.quantity
      }))
    );
  }

  private async createOrder(): Promise<any> {
    const orderItems = this.prepareOrderItems();
    return this.http.post(
      `${environment.apiUrl}/order/create`,
      orderItems
    ).toPromise();
  }

  private async createPaymentIntent(amount: number): Promise<any> {
    const productIds = this.cartService.getCart().flatMap(group =>
      group.products.map(item => item.product.productID)
    );

    return this.http.post(
      `${environment.apiUrl}/payment/create-payment-intent`,
      { 
        amount: amount,
        productIds: productIds
      }
    ).toPromise();
  }

  private async confirmPayment(paymentIntentId: string): Promise<any> {
    return this.http.post(
      `${environment.apiUrl}/payment/confirm-payment`,
      { 
        paymentIntentId: paymentIntentId,
        status: 'succeeded'
      }
    ).toPromise();
  }

  calculateGroupTotal(group: any): number {
    return this.cartService.calculateSubtotal(group);
  }

  getTotalWithTax(): number {
    return this.cartService.calculateTotal();
  }

  // تنظيف الموارد
  destroy(): void {
    if (this.cardElement) {
      this.cardElement.unmount();
      this.cardElement = null;
    }
    this.elements = null;
  }
}