import { Component, inject, OnInit } from '@angular/core';
import { ProfileService } from '../../core/services/profile.service';

@Component({
  selector: 'app-contact',
  standalone: true,
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css',
})
export class ContactComponent implements OnInit {
  private profileService = inject(ProfileService);

  contactInfo = {
    email: 'angel0ntialv21@gmail.com',
    linkedinUrl: 'https://www.linkedin.com/in/luis-angel-ontiveros-alvarez-568146345/',
    whatsappUrl: 'https://wa.me/526182945349',
    cvUrl: '/CV_Luis_Angel_Ontiveros_ENG.pdf',
  };

  ngOnInit() {
    this.profileService.getProfile().subscribe({
      next: (profile) => {
        if (!profile) return;
        this.contactInfo = {
          email: profile.email ?? this.contactInfo.email,
          linkedinUrl: profile.linkedinUrl ?? this.contactInfo.linkedinUrl,
          whatsappUrl: profile.whatsappUrl ?? this.contactInfo.whatsappUrl,
          cvUrl: profile.cvUrl ?? this.contactInfo.cvUrl,
        };
      },
      error: (err) => {
        console.log('Could not fetch profile from database:', err);
      },
    });
  }
}
