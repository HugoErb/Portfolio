import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';

export const routes: Routes = [
	{ path: '', component: HomeComponent, pathMatch: 'full' },
	{ path: 'home', redirectTo: '', pathMatch: 'full' },
	{
		path: 'legal-information',
		loadComponent: () => import('./legal-information/legal-information.component').then((module) => module.LegalInformationComponent),
	},
	{
		path: '**',
		loadComponent: () => import('./not-found/not-found.component').then((module) => module.NotFoundComponent),
	},
];
