import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = 'https://portafolio-web-nu-one.vercel.app/api/profile';

  private getAuthHeaders() {
    return new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`,
    });
  }

  getProfile() {
    return this.http.get<any>(this.apiUrl);
  }

  updateProfile(profile: any) {
    return this.http.patch(this.apiUrl, profile, {
      headers: this.getAuthHeaders(),
    });
  }
}
