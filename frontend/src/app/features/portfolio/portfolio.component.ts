import { Component, inject } from '@angular/core';
import { HeaderComponent } from '../header/header.component';
import { StrengthsComponent } from '../strengths/strengths.component';
import { TechnologiesComponent } from '../technologies/technologies.component';
import { ProjectsComponent } from '../projects/projects.component';
import { ContactComponent } from '../contact/contact.component';
import { AuthService } from '../../core/services/auth.service';
import { ProfileEditorComponent } from '../profile-editor/profile-editor.component';

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [
    HeaderComponent,
    ProfileEditorComponent,
    StrengthsComponent,
    TechnologiesComponent,
    ProjectsComponent,
    ContactComponent,
  ],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.css',
})
export class PortfolioComponent {
  public authService = inject(AuthService);

  // Footer year updates itself every January 1st
  currentYear = new Date().getFullYear();

  logout() {
    this.authService.logout();
    window.location.reload();
  }
}
