import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../seo.service';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  templateUrl: './not-found.component.html',
})
export class NotFoundComponent {
  constructor() {
    inject(SeoService).setPage({
      title: 'Page introuvable | Hugo Eribon',
      description: 'L’adresse demandée n’existe pas ou a été déplacée.',
    });
  }
}
