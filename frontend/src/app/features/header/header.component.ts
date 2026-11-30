import { Component } from '@angular/core';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  name = 'Luis Angel Ontiveros Alvarez';
  profession = 'Full Stack Software Developer Jr.';
  photoUrl = '/Angel.png';
  whoamI =
    'Electronics Engineer and Junior Software Developer focused on full-stack web development with Node.js, Angular and MongoDB. I have built and deployed four complete applications with JWT authentication, REST APIs and an AI integration (Gemini API). AWS Certified Cloud Practitioner. Seeking a junior role where I can apply what I have learned and keep growing with an experienced team.';
}
