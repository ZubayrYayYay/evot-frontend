import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-modal',
  imports: [],
  templateUrl: './modal.html',
  styleUrl: './modal.css',
})
export class Modal {
  @Input() name: string = '';
  @Input() title: string = '';
  @Input() description: string = '';
  @Input() buttons: { text: string; action: () => void; class?: string }[] = [];
}
