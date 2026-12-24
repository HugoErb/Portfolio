import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { SeoService } from '../seo.service';

@Component({
    selector: 'app-legal-information',
    imports: [],
    templateUrl: './legal-information.component.html'
})
export class LegalInformationComponent implements OnInit {

    private readonly seoService = inject(SeoService);

    constructor(private readonly activatedRoute: ActivatedRoute) {}

    protected readonly personalDataOpened = this.activatedRoute.snapshot.fragment === 'personal-data';

    ngOnInit(): void {
        this.seoService.setPage({
            title: 'Mentions légales | Hugo Eribon',
            description: 'Mentions légales et informations relatives au traitement des données du portfolio de Hugo Eribon.',
            path: '/legal-information',
        });
    }
}
