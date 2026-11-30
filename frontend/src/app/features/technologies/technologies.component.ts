import { Component, inject, OnInit } from '@angular/core';
import { ProfileService } from '../../core/services/profile.service';

@Component({
  selector: 'app-technologies',
  standalone: true,
  templateUrl: './technologies.component.html',
  styleUrl: './technologies.component.css',
})
export class TechnologiesComponent implements OnInit {
  private profileService = inject(ProfileService);

  technologies = [
    { name: 'HTML5', iconClass: 'devicon-html5-plain colored' },
    { name: 'CSS3', iconClass: 'devicon-css3-plain colored' },
    { name: 'JavaScript', iconClass: 'devicon-javascript-plain colored' },
    { name: 'TypeScript', iconClass: 'devicon-typescript-plain colored' },
    { name: 'Angular', iconClass: 'devicon-angularjs-plain colored' },
    { name: 'Node.js', iconClass: 'devicon-nodejs-plain colored' },
    { name: 'Express', iconClass: 'devicon-express-original colored' },
    { name: 'MongoDB', iconClass: 'devicon-mongodb-plain colored' },
    { name: 'AWS', iconClass: 'devicon-amazonwebservices-plain-wordmark colored' },
    { name: 'Java', iconClass: 'devicon-java-plain colored' },
    { name: 'Spring Boot', iconClass: 'devicon-spring-plain colored' },
  ];

  ngOnInit() {
    this.profileService.getProfile().subscribe({
      next: (profile) => {
        if (profile?.technologies?.length) {
          this.technologies = profile.technologies;
        }
      },
      error: (err) => {
        console.log('Could not fetch profile from database:', err);
      },
    });
  }
}
