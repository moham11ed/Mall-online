import { CommonModule, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../Services/auth';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterLink, NgIf],
  standalone: true,
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  credentials = {
    email: '',
    password: ''
  };
  errorMessage = '';
  successMessage = '';
  isLoading = false;
  showPassword = false;
  rememberMe = false;

  constructor(private authService: AuthService, private router: Router) {}

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';
    
    this.authService.login(this.credentials).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.successMessage = 'Login successful! Redirecting...';
        
        // Store remember me preference if needed
        if (this.rememberMe) {
          localStorage.setItem('rememberMe', 'true');
        }
        
        setTimeout(() => {
          if (this.authService.isInRole('Admin')) {
            this.router.navigate(['/admin']);
          } else if (this.authService.isInRole('Vendor')) {
            this.router.navigate(['/vendor']);
          } else if (this.authService.isInRole('Customer')) {
            this.router.navigate(['/user']);
          } else {
            this.router.navigate(['/']);
          }
        }, 1500);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Login failed. Please check your credentials.';
      }
    });
  }
}

