import { Injectable, inject, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { App } from '@capacitor/app';
import { PushNotifications } from '@capacitor/push-notifications';
import { AuthService } from '../src/app/shared/services/auth.service';
import { NotificationService } from '../src/app/shared/services/notification.service';
import { nativeRuntime } from './runtime';
import { nativeConfig } from './config';
@Injectable({providedIn:'root'})
export class MobileService {
  private http=inject(HttpClient); private router=inject(Router); private auth=inject(AuthService); private inbox=inject(NotificationService);
  private registration?: Promise<void>;
  constructor() {
    if (!nativeRuntime.native) return;
    nativeRuntime.enablePush=()=>this.enablePush();
    nativeRuntime.disablePush=async()=>{ if(nativeConfig.firebaseConfigured) { await PushNotifications.unregister(); await PushNotifications.removeAllDeliveredNotifications(); } };
    void App.addListener('backButton', () => {
      const path=this.router.url;
      if(path==='/login' || path===this.auth.landing(true)) void App.minimizeApp();
      else if(path.startsWith('/mobile/others/')) void this.router.navigateByUrl('/mobile/others');
      else void this.router.navigateByUrl(this.auth.user() ? this.auth.landing(true) : '/login');
    });
    if (nativeConfig.firebaseConfigured) {
      void PushNotifications.createChannel({
        id: 'applications',
        name: 'Application updates',
        importance: 4,
        visibility: 0,
      }).catch(() => {});
      void PushNotifications.addListener('pushNotificationActionPerformed', () => {
        this.inbox.refresh();
        void this.router.navigate(['/mobile/others/notification']);
      });
      void PushNotifications.addListener('pushNotificationReceived', () => {
        if (this.auth.user()) {
          this.inbox.unread.update((n) => n + 1);
          this.inbox.notifyIncoming();
          this.inbox.refresh();
        }
      });
    }
    void App.addListener('appStateChange', ({ isActive }) => {
      if (isActive && this.auth.user()) this.inbox.refresh();
    });
    effect(() => {
      const user = this.auth.user();
      if (!user) return;
      this.inbox.refresh();
      if (nativeConfig.firebaseConfigured) {
        const ownerId = user.id;
        this.http.get<{ push: boolean }>('/api/notification-preferences').subscribe({
          next: (p) => {
            if (!p.push || this.auth.user()?.id !== ownerId) return;
            void this.enablePush().catch(() => {
              setTimeout(() => {
                if (this.auth.user()?.id === ownerId) {
                  void this.enablePush().catch(() => {});
                }
              }, 3000);
            });
          },
          error: () => {},
        });
      }
    });
  }
  private enablePush(): Promise<void> {
    if(this.registration) return this.registration;
    if(!nativeConfig.firebaseConfigured) return Promise.reject(new Error('Firebase is not configured in this APK yet. See the Android setup guide.'));
    this.registration=this.register().finally(()=>this.registration=undefined);
    return this.registration;
  }
  private async register() {
    let permission=await PushNotifications.checkPermissions();
    if(permission.receive==='prompt' || permission.receive==='prompt-with-rationale') permission=await PushNotifications.requestPermissions();
    if(permission.receive!=='granted') throw new Error('Notifications are disabled. Allow notifications in Android Settings, then try again.');
    await PushNotifications.createChannel({id:'applications',name:'Application updates',importance:4,visibility:0});
    const owner=this.auth.user()?.id;
    if(!owner) throw new Error('Sign in before enabling notifications.');
    await new Promise<void>(async(resolve,reject)=>{
      const handles: { remove:()=>Promise<void> }[]=[];
      const finish=(error?:unknown)=>{clearTimeout(timeout);handles.forEach(h=>void h.remove()); error ? reject(error) : resolve();};
      const timeout=setTimeout(()=>finish(new Error('Registration timed out. Check your connection and Firebase setup.')),20000);
      try {
        handles.push(await PushNotifications.addListener('registration', async token=>{
          try { if(this.auth.user()?.id!==owner) throw new Error('Your session changed. Sign in again.'); await firstValueFrom(this.http.post('/api/push-devices',{token:token.value}));finish(); } catch(e){finish(e);}
        }));
        handles.push(await PushNotifications.addListener('registrationError', ()=>finish(new Error('Could not register this phone. Check Firebase configuration.'))));
        await PushNotifications.register();
      } catch(e) { finish(e); }
    });
  }
}
