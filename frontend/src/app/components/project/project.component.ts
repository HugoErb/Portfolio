import { Component, Input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

@Component({
    selector: 'app-project',
    imports: [NgTemplateOutlet],
    templateUrl: './project.component.html'
})
export class ProjectComponent {
    @Input() imgPath: string = '';
    @Input() srcSet: string = '';
    @Input() name: string = '';
    @Input() description: string = '';
    @Input() link: string = '';
}
