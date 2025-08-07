import { CommonModule } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../Services/auth';

@Component({
  selector: 'app-register',
  imports: [CommonModule, FormsModule, RouterLink],
  standalone: true,
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register implements OnDestroy {
  userData = {
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Customer'
  };

  showPassword = false;
  showConfirmPassword = false;
  loading = false;
  errorMessage = '';
  successMessage = '';
  acceptTerms = false;
  private authSubscription?: Subscription;

  constructor(private authService: AuthService, private router: Router) {}

  togglePasswordVisibility(field: 'password' | 'confirmPassword'): void {
    if (field === 'password') {
      this.showPassword = !this.showPassword;
    } else {
      this.showConfirmPassword = !this.showConfirmPassword;
    }
  }

  selectRole(role: 'Customer' | 'Vendor'): void {
    this.userData.role = role;
  }

  getPasswordStrength(): string {
    const password = this.userData.password;
    if (!password) return '';
    
    let score = 0;
    
    // Length check
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    
    // Character variety checks
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    
    if (score <= 2) return 'weak';
    if (score <= 4) return 'medium';
    return 'strong';
  }

  getPasswordStrengthText(): string {
    const strength = this.getPasswordStrength();
    switch (strength) {
      case 'weak': return 'Weak';
      case 'medium': return 'Medium';
      case 'strong': return 'Strong';
      default: return '';
    }
  }

  validateForm(): boolean {
    // Reset messages
    this.errorMessage = '';

    // Check if passwords match
    if (this.userData.password !== this.userData.confirmPassword) {
      this.errorMessage = 'Passwords do not match';
      return false;
    }

    // Check password strength
    if (this.getPasswordStrength() === 'weak') {
      this.errorMessage = 'Please choose a stronger password';
      return false;
    }

    // Check terms acceptance
    if (!this.acceptTerms) {
      this.errorMessage = 'Please accept the terms and conditions';
      return false;
    }

    return true;
  }

  onSubmit(): void {
    if (!this.validateForm()) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authSubscription = this.authService.register({
      email: this.userData.email,
      password: this.userData.password,
      role: this.userData.role
    }).subscribe({
      next: () => {
        this.loading = false;
        this.successMessage = 'Account created successfully! Redirecting to login...';
        
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Registration failed. Please try again.';
        console.error('Registration error:', err);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
  }
}

