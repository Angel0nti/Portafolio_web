import { Component, inject, OnInit } from '@angular/core';
import { ProfileService } from '../../core/services/profile.service';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent implements OnInit {
  private profileService = inject(ProfileService);

  name = 'Luis Angel Ontiveros Alvarez';
  profession = 'Full Stack Software Developer Jr.';
  photoUrl = '/Angel.png';
  githubUrl = 'https://github.com/Angel0nti';
  linkedinUrl = 'https://www.linkedin.com/in/luis-angel-ontiveros-alvarez-568146345/';
  cvUrl = '/CV_Luis_Angel_Ontiveros_ENG.pdf';
  whoamI =
    'Electronics Engineer and Junior Software Developer focused on full-stack web development with Node.js, Angular and MongoDB. I have built and deployed five complete applications with JWT authentication, REST APIs and an AI integration (Gemini API). AWS Certified Cloud Practitioner. Seeking a junior role where I can apply what I have learned and keep growing with an experienced team.';

  ngOnInit() {
    this.profileService.getProfile().subscribe({
      next: (profile) => {
        if (!profile) return;
        this.name = profile.name ?? this.name;
        this.profession = profile.profession ?? this.profession;
        this.photoUrl = profile.photoUrl ?? this.photoUrl;
        this.whoamI = profile.whoamI ?? this.whoamI;
        this.linkedinUrl = profile.linkedinUrl ?? this.linkedinUrl;
        this.cvUrl = profile.cvUrl ?? this.cvUrl;
      },
      error: (err) => {
        console.log('Could not fetch profile from database:', err);
      },
    });
  }
}
