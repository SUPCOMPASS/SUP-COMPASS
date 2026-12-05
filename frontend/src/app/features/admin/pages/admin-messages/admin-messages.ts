import { DatePipe } from '@angular/common';
import { Component, afterNextRender, inject, signal } from '@angular/core';
import { MessageRecu } from '../../../../core/models/models';
import { ApiService } from '../../../../core/services/api.service';
import { LoadStatus } from '../../../../core/services/data.service';
import { AsyncState } from '../../../../shared/components/async-state/async-state';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';

type Message = MessageRecu;

/** Messages reçus par le formulaire de contact (lecture, marquer lu, suppression). */
@Component({
  selector: 'app-admin-messages',
  imports: [AsyncState, EmptyState, DatePipe],
  templateUrl: './admin-messages.html',
  styleUrl: './admin-messages.css',
})
export class AdminMessages {
  private readonly api = inject(ApiService);

  protected readonly messages = signal<Message[]>([]);
  protected readonly status = signal<LoadStatus>('loading');
  protected readonly error = signal('');
  protected readonly actionError = signal('');

  constructor() {
    afterNextRender(() => void this.charger());
  }

  protected async charger(): Promise<void> {
    this.status.set('loading');
    try {
      this.messages.set(await this.api.get<Message[]>('/admin/messages'));
      this.status.set('ready');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Impossible de charger les messages.');
      this.status.set('error');
    }
  }

  protected async basculerLu(m: Message): Promise<void> {
    await this.agir(async () => {
      const maj = await this.api.patch<Message>(`/admin/messages/${m.id}`, { lu: !m.lu });
      this.messages.update((list) => list.map((x) => (x.id === m.id ? maj : x)));
    });
  }

  protected async supprimer(m: Message): Promise<void> {
    await this.agir(async () => {
      await this.api.delete(`/admin/messages/${m.id}`);
      this.messages.update((list) => list.filter((x) => x.id !== m.id));
    });
  }

  private async agir(action: () => Promise<void>): Promise<void> {
    this.actionError.set('');
    try {
      await action();
    } catch (e) {
      this.actionError.set(e instanceof Error ? e.message : 'L’action a échoué.');
    }
  }
}
