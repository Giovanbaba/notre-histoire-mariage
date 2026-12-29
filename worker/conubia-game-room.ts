import {DurableObject} from 'cloudflare:workers';
import {ConubiaGameService} from './conubia-game-store';

export class ConubiaGameRoom extends DurableObject{
 private service:ConubiaGameService;
 constructor(ctx:DurableObjectState,env:any){super(ctx,env);this.service=new ConubiaGameService(ctx.storage)}
 private async schedule(){const deadline=this.service.nextAlarm();if(deadline===null)await this.ctx.storage.deleteAlarm();else await this.ctx.storage.setAlarm(deadline)}
 async fetch(request:Request){try{const input=await request.json<any>();const result=this.service.handle(input);await this.schedule();return Response.json(result.body,{status:result.status,headers:{'Cache-Control':'no-store'}})}catch{return Response.json({error:'Le jeu est momentanément indisponible. Réessayez sans fermer votre page.'},{status:503,headers:{'Cache-Control':'no-store'}})}}
 async alarm(){this.service.tick();await this.schedule()}
}
