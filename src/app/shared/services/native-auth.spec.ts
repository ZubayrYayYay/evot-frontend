import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting,HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { APP_RUNTIME } from './runtime';
describe('Native authentication',()=>{
 it('uses Bearer login without browser CSRF, passes remember persistence, and clears the token on logout',()=>{
 const setToken=vi.fn((token:string|null)=>{runtime.token=token;});
 const runtime={native:true,token:null as string|null,setToken,disablePush:vi.fn().mockResolvedValue(undefined)};
 TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting(),{provide:APP_RUNTIME,useValue:runtime}]});
 const auth=TestBed.inject(AuthService),http=TestBed.inject(HttpTestingController);
 auth.login({email:'test@example.test',password:'test',remember:true}).subscribe();http.expectNone('/sanctum/csrf-cookie');
 const req=http.expectOne('/api/auth/login');
 expect(req.request.body.remember).toBe(true);
 req.flush({access_token:'test-token',user:{id:1,status:'active',role:{name:'Super Admin'}}});
 expect(runtime.token).toBe('test-token');expect(setToken).toHaveBeenCalledWith('test-token',true);expect(auth.hasPermission('view_dashboard')).toBe(true);
 auth.logout().subscribe();http.expectOne('/api/auth/logout').flush(null);expect(runtime.token).toBeNull();expect(setToken).toHaveBeenCalledWith(null);expect(auth.user()).toBeNull();expect(runtime.disablePush).toHaveBeenCalled();

 auth.login({email:'test@example.test',password:'test',remember:false}).subscribe();
 const req2=http.expectOne('/api/auth/login');
 expect(req2.request.body.remember).toBe(false);
 req2.flush({access_token:'temp-token',user:{id:1,status:'active',role:{name:'Super Admin'}}});
 expect(setToken).toHaveBeenCalledWith('temp-token',false);
 http.verify();
 });
});
