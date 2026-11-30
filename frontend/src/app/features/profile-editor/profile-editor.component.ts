import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProfileService } from '../../core/services/profile.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-profile-editor',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './profile-editor.component.html',
  styleUrl: './profile-editor.component.css',
})
export class ProfileEditorComponent implements OnInit {
  private profileService = inject(ProfileService);
  public authService = inject(AuthService);

  showForm = false;

  editName = '';
  editProfession = '';
  editPhotoUrl = '';
  editWhoamI = '';
  editEmail = '';
  editLinkedinUrl = '';
  editWhatsappUrl = '';
  editCvUrl = '';
  technologies: { name: string; iconClass: string }[] = [];

  newTechName = '';
  newTechIconClass = '';

  ngOnInit() {
    this.profileService.getProfile().subscribe({
      next: (profile) => {
        if (!profile) return;
        this.editName = profile.name ?? '';
        this.editProfession = profile.profession ?? '';
        this.editPhotoUrl = profile.photoUrl ?? '';
        this.editWhoamI = profile.whoamI ?? '';
        this.editEmail = profile.email ?? '';
        this.editLinkedinUrl = profile.linkedinUrl ?? '';
        this.editWhatsappUrl = profile.whatsappUrl ?? '';
        this.editCvUrl = profile.cvUrl ?? '';
        this.technologies = (profile.technologies ?? []).map((t: any) => ({
          name: t.name,
          iconClass: t.iconClass,
        }));
      },
      error: (err) => {
        console.log('Could not fetch profile from database:', err);
      },
    });
  }

  addTechnology() {
    if (!this.newTechName.trim()) return;
    this.technologies.push({
      name: this.newTechName.trim(),
      iconClass: this.newTechIconClass.trim(),
    });
    this.newTechName = '';
    this.newTechIconClass = '';
  }

  removeTechnology(index: number) {
    this.technologies.splice(index, 1);
  }

  saveProfile() {
    const profile = {
      name: this.editName,
      profession: this.editProfession,
      photoUrl: this.editPhotoUrl,
      whoamI: this.editWhoamI,
      email: this.editEmail,
      linkedinUrl: this.editLinkedinUrl,
      whatsappUrl: this.editWhatsappUrl,
      cvUrl: this.editCvUrl,
      technologies: this.technologies,
    };

    this.profileService.updateProfile(profile).subscribe({
      next: () => {
        this.showForm = false;
        window.location.reload();
      },
      error: (_err: unknown) => alert('Could not update profile.'),
    });
  }
}
