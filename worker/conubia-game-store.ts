import {checkSongAnswer,readyForGame,type Song} from '../shared/conubia-answers';

type Actor={accountId:string;role:'owner'|'coorganizer'|'dj'|'guest'};
type Storage={sql:{exec:(query:string,...bindings:any[])=>{toArray:()=>any[]}};transactionSync:<T>(callback:()=>T)=>T};
type Game={id:string;mode:'individual'|'table';phase:'prepared'|'active'|'paused'|'finishing'|'finished';songs:Song[];revision:number;createdAt:number;endedAt?:number};
type Profile={id:string;accountId:string;firstName:string;lastName:string;entryId:string;tableId:string|null;joinedAt:number};
type Round={id:string;index:number;song:Song;openedAt:number;startedAt:number|null;closesAt:number|null;closedAt:number|null;firstBy:string|null};
class GameError extends Error{constructor(public status:number,message:string){super(message)}}
function fail(status:number,message:string):never{throw new GameError(status,message)}
const name=(value:unknown)=>String(value??'').normalize('NFC').replace(/[\u0000-\u001f]/g,'').trim().slice(0,60);
const identity=(value:string)=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ');
const host=(actor:Actor)=>['owner','coorganizer','dj'].includes(actor.role);
const manager=(actor:Actor)=>['owner','coorganizer'].includes(actor.role);
export const ROUND_WINDOW_MS=180000;

// Every operation is synchronous inside one SQLite transaction. No browser timestamp is trusted.
export class ConubiaGameService{
 constructor(private storage:Storage,private clock:()=>number=Date.now){
  storage.sql.exec(`CREATE TABLE IF NOT EXISTS cg_games(id TEXT PRIMARY KEY,data TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS cg_current(singleton INTEGER PRIMARY KEY CHECK(singleton=1),game_id TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS cg_profiles(game_id TEXT NOT NULL,id TEXT NOT NULL,account_id TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(game_id,id));
   CREATE INDEX IF NOT EXISTS cg_profile_account ON cg_profiles(game_id,account_id);
   CREATE TABLE IF NOT EXISTS cg_teams(game_id TEXT NOT NULL,id TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(game_id,id));
   CREATE TABLE IF NOT EXISTS cg_rounds(game_id TEXT NOT NULL,id TEXT NOT NULL,position INTEGER NOT NULL,closed INTEGER NOT NULL DEFAULT 0,closes_at INTEGER,data TEXT NOT NULL,PRIMARY KEY(game_id,id));
   CREATE INDEX IF NOT EXISTS cg_deadline ON cg_rounds(game_id,closed,closes_at);
   CREATE TABLE IF NOT EXISTS cg_answers(game_id TEXT NOT NULL,round_id TEXT NOT NULL,entry_id TEXT NOT NULL,points INTEGER NOT NULL DEFAULT 0,scored INTEGER NOT NULL DEFAULT 0,data TEXT NOT NULL,PRIMARY KEY(game_id,round_id,entry_id));
   CREATE INDEX IF NOT EXISTS cg_score ON cg_answers(game_id,scored,entry_id);`);
 }
 private rows(query:string,...values:any[]){return this.storage.sql.exec(query,...values).toArray()}
 private game():Game|null{const row=this.rows('SELECT g.data FROM cg_current c JOIN cg_games g ON g.id=c.game_id WHERE c.singleton=1')[0];return row?JSON.parse(row.data):null}
 private saveGame(game:Game){this.storage.sql.exec('INSERT INTO cg_games(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',game.id,JSON.stringify(game))}
 private rounds(game:Game):Round[]{return this.rows('SELECT data FROM cg_rounds WHERE game_id=? ORDER BY position',game.id).map(r=>JSON.parse(r.data))}
 private saveRound(game:Game,round:Round){this.storage.sql.exec('INSERT INTO cg_rounds(game_id,id,position,closed,closes_at,data) VALUES(?,?,?,?,?,?) ON CONFLICT(game_id,id) DO UPDATE SET closed=excluded.closed,closes_at=excluded.closes_at,data=excluded.data',game.id,round.id,round.index,round.closedAt===null?0:1,round.closesAt,JSON.stringify(round))}
 private profiles(game:Game):Profile[]{return this.rows('SELECT data FROM cg_profiles WHERE game_id=?',game.id).map(p=>JSON.parse(p.data))}
 private teams(game:Game){return this.rows('SELECT data FROM cg_teams WHERE game_id=?',game.id).map(t=>JSON.parse(t.data))}
 private profile(game:Game,actor:Actor,id:unknown):Profile|null{const row=this.rows('SELECT data,account_id FROM cg_profiles WHERE game_id=? AND id=?',game.id,String(id||''))[0];if(!row)return null;if(row.account_id!==actor.accountId)fail(403,'Ce participant ne vous appartient pas.');return JSON.parse(row.data)}
 private close(game:Game,round:Round,at:number){
  if(round.closedAt!==null)return;
  const rows=this.rows('SELECT entry_id,data FROM cg_answers WHERE game_id=? AND round_id=?',game.id,round.id);
  for(const row of rows){const answer=JSON.parse(row.data),results=checkSongAnswer(round.song,answer);const perfect=results.title.accepted&&results.artist.accepted&&results.year.accepted;const points=Number(results.title.accepted)+Number(results.artist.accepted)+2*Number(results.year.accepted)+Number(perfect);
   this.storage.sql.exec('UPDATE cg_answers SET points=?,scored=1,data=? WHERE game_id=? AND round_id=? AND entry_id=?',points,JSON.stringify({...answer,results,points}),game.id,round.id,row.entry_id);
  }
  round.closedAt=at;this.saveRound(game,round);
 }
 private expire(game:Game,now:number){
  for(const row of this.rows('SELECT data FROM cg_rounds WHERE game_id=? AND closed=0 AND closes_at<=?',game.id,now)){const round=JSON.parse(row.data);this.close(game,round,round.closesAt)}
  if(game.phase==='finishing'&&!this.rows('SELECT id FROM cg_rounds WHERE game_id=? AND closed=0 LIMIT 1',game.id).length){game.phase='finished';game.endedAt=now;game.revision++;this.saveGame(game)}
 }
 private view(game:Game|null,actor:Actor,participantId:unknown,now:number){
  if(!game)return {game:null,serverNow:now,role:actor.role,configurable:manager(actor),profiles:[],ranking:[],rounds:[]};
  const profiles=this.profiles(game),ownProfiles=profiles.filter(p=>p.accountId===actor.accountId),profile=participantId?this.profile(game,actor,participantId):null,rounds=this.rounds(game),teams=this.teams(game);
  const scores=new Map(this.rows('SELECT entry_id,SUM(points) AS total FROM cg_answers WHERE game_id=? AND scored=1 GROUP BY entry_id',game.id).map(r=>[r.entry_id,Number(r.total)]));
  const entries=game.mode==='table'?teams.map(t=>({id:t.id,name:t.name,members:profiles.filter(p=>p.tableId===t.id).length})):profiles.map(p=>({id:p.entryId,name:p.firstName+' '+p.lastName,members:1}));
  const ranking=entries.map(e=>({...e,points:scores.get(e.id)||0})).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name,'fr'));let rank=0,last:number|undefined;
  ranking.forEach((row:any,index)=>{if(row.points!==last)rank=index+1;row.rank=rank;last=row.points});
  const ownAnswers=new Map(profile?this.rows('SELECT round_id,data,scored FROM cg_answers WHERE game_id=? AND entry_id=?',game.id,profile.entryId).map(r=>[r.round_id,{...JSON.parse(r.data),scored:!!r.scored}]):[]);
  const publicProfile=(p:Profile)=>({id:p.id,firstName:p.firstName,lastName:p.lastName,tableId:p.tableId,entryId:p.entryId});
  return {serverNow:now,role:actor.role,configurable:manager(actor)&&game.phase==='finished',game:{id:game.id,mode:game.mode,phase:game.phase,revision:game.revision,totalSongs:game.songs.length,launched:rounds.length,closed:rounds.filter(r=>r.closedAt!==null).length,potentialMax:rounds.length*5,validatedMax:rounds.filter(r=>r.closedAt!==null).length*5,currentRoundId:rounds.at(-1)?.id||null},profiles:ownProfiles.map(publicProfile),profile:profile?publicProfile(profile):null,ranking,
   rounds:rounds.map(r=>({id:r.id,index:r.index,openedAt:r.openedAt,...(host(actor)?{songId:r.song.id}:{}),startedAt:r.startedAt,closesAt:r.closesAt,closed:r.closedAt!==null,...(r.closedAt!==null?{correct:{title:r.song.title,artists:r.song.artists,years:r.song.years}}:{}),answer:ownAnswers.get(r.id)||null})),
   ...(host(actor)?{songs:game.songs.map((s,i)=>({id:s.id,title:s.title,artists:s.artists,years:s.years,index:i})),teams:teams.map(t=>({id:t.id,name:t.name,code:t.code})),participants:profiles.map(publicProfile)}:{})};
 }
 handle(input:{actor:Actor;action:string;data?:any}){
  return this.storage.transactionSync(()=>{
   const now=this.clock(),{actor,action}=input,data=input.data||{};let game=this.game();if(game)this.expire(game,now);
   try{
    if(action==='state')return {status:200,body:this.view(game,actor,data.participantId,now)};
    if(action==='setup'){
     if(!manager(actor))fail(403,'Les mariés choisissent le mode de jeu.');
     if(game&&game.phase!=='finished')fail(409,'Une partie est déjà préparée ou en cours.');
     if(!['individual','table'].includes(data.mode))fail(400,'Choisissez le mode individuel ou par table.');
     const songs:Song[]=data.songs;if(!Array.isArray(songs)||!songs.length||songs.length>100||songs.some(s=>!readyForGame(s)))fail(400,'Sélectionnez de 1 à 100 morceaux dont les réponses sont validées.');
     const tableNames=Array.isArray(data.tables)?data.tables.map(name).filter(Boolean):[];
     if(data.mode==='table'&&(!tableNames.length||tableNames.length>50||new Set(tableNames.map(identity)).size!==tableNames.length))fail(400,'Indiquez de 1 à 50 tables avec des noms distincts.');
     game={id:crypto.randomUUID(),mode:data.mode,phase:'prepared',songs,revision:0,createdAt:now};this.saveGame(game);this.storage.sql.exec('INSERT INTO cg_current(singleton,game_id) VALUES(1,?) ON CONFLICT(singleton) DO UPDATE SET game_id=excluded.game_id',game.id);
     if(game.mode==='table')for(const tableName of tableNames){const team={id:crypto.randomUUID(),name:tableName,code:crypto.randomUUID().replace(/-/g,'').slice(0,12).toUpperCase()};this.storage.sql.exec('INSERT INTO cg_teams(game_id,id,data) VALUES(?,?,?)',game.id,team.id,JSON.stringify(team))}
     return {status:201,body:this.view(game,actor,null,now)};
    }
    if(!game)fail(409,'Les mariés n’ont pas encore préparé le jeu.');
    const activeGame=game as Game;if(data.gameId!==activeGame.id)fail(409,'La partie a changé. Actualisez cet écran.');
    if(action==='join'){
     if(host(actor))fail(403,'Cet accès sert à l’animation. Les invités participent depuis leur propre accès.');
     if(['finishing','finished'].includes(activeGame.phase))fail(409,'Les inscriptions à cette partie sont terminées.');
     const firstName=name(data.firstName),lastName=name(data.lastName);if(!firstName||!lastName)fail(400,'Votre prénom et votre nom sont obligatoires.');
     const all=this.profiles(activeGame),same=all.find(p=>p.accountId===actor.accountId&&identity(p.firstName+' '+p.lastName)===identity(firstName+' '+lastName));
     if(same)return {status:200,body:this.view(activeGame,actor,same.id,now)};
     if(all.length>=1000||all.filter(p=>p.accountId===actor.accountId).length>=30)fail(429,'Limite de participants atteinte. Contactez les mariés.');
     let tableId:string|null=null;if(activeGame.mode==='table'){const code=String(data.tableCode||'').replace(/[\s-]/g,'').toUpperCase(),team=this.teams(activeGame).find(t=>t.code===code);if(!team)fail(403,'Code de table incorrect. Demandez celui de votre table au DJ.');tableId=team.id}
     const id=crypto.randomUUID(),profile:Profile={id,accountId:actor.accountId,firstName,lastName,tableId,entryId:tableId||id,joinedAt:now};
     this.storage.sql.exec('INSERT INTO cg_profiles(game_id,id,account_id,data) VALUES(?,?,?,?)',activeGame.id,id,actor.accountId,JSON.stringify(profile));return {status:201,body:this.view(activeGame,actor,id,now)};
    }
    if(action==='answer'){
     if(host(actor))fail(403,'Cet accès sert à l’animation et ne peut pas envoyer de réponse de participant.');
     if(['prepared','finished'].includes(activeGame.phase))fail(409,'Aucune réponse ne peut être envoyée maintenant.');
     const profile=this.profile(activeGame,actor,data.participantId);if(!profile)fail(403,'Renseignez votre prénom et votre nom avant de participer.');
     const row=this.rows('SELECT data FROM cg_rounds WHERE game_id=? AND id=?',activeGame.id,String(data.roundId||''))[0];if(!row)fail(404,'Cette musique n’a pas été lancée.');const round:Round=JSON.parse(row.data);
     if(round.closedAt!==null||round.closesAt!==null&&now>=round.closesAt)fail(409,'Les trois minutes sont écoulées. Cette réponse est verrouillée.');
     const title=String(data.title??'').trim(),artist=String(data.artist??'').trim(),year=String(data.year??'').trim();if(!title&&!artist&&!year)fail(400,'Renseignez au moins le titre, un artiste ou une année.');
     if(title.length>200||artist.length>200||year.length>4)fail(400,'Réponse trop longue. L’année comporte au maximum quatre chiffres.');
     const old=this.rows('SELECT data FROM cg_answers WHERE game_id=? AND round_id=? AND entry_id=?',activeGame.id,round.id,profile!.entryId)[0],previous=old?JSON.parse(old.data):null;
     if(Number(data.answerRevision)!==(previous?.revision||0))fail(409,'Cette réponse a changé sur un autre appareil. Rechargez la réponse partagée avant de modifier.');
     if(previous&&now-previous.savedAt<250)fail(429,'Attendez un instant avant de renvoyer votre réponse.');
     if(round.startedAt===null){round.startedAt=now;round.closesAt=now+ROUND_WINDOW_MS;round.firstBy=profile!.id;this.saveRound(activeGame,round)}
     const answer={title,artist,year,revision:(previous?.revision||0)+1,savedAt:now,savedBy:profile!.firstName+' '+profile!.lastName};
     this.storage.sql.exec('INSERT INTO cg_answers(game_id,round_id,entry_id,data) VALUES(?,?,?,?) ON CONFLICT(game_id,round_id,entry_id) DO UPDATE SET data=excluded.data',activeGame.id,round.id,profile!.entryId,JSON.stringify(answer));
     return {status:200,body:this.view(activeGame,actor,profile!.id,now)};
    }
    if(!host(actor))fail(403,'Cette commande est réservée au DJ autorisé.');
    if(Number(data.controlRevision)!==activeGame.revision)fail(409,'Une autre commande vient d’être appliquée. Actualisez avant de recommencer.');
    if(action==='next'){
     if(!['prepared','active'].includes(activeGame.phase))fail(409,'Reprenez la partie avant de lancer une musique.');
     const opened=this.rounds(activeGame),position=opened.length,remaining=activeGame.songs.filter(song=>!opened.some(round=>String(round.song.id)===String(song.id)));if(!remaining.length)fail(409,'Tous les morceaux ont été lancés. Terminez la partie pour finaliser le classement.');
     const selected=data.songId?remaining.find(song=>String(song.id)===String(data.songId)):remaining[0];if(!selected)fail(409,'Ce morceau a déjà été lancé ou ne fait pas partie de cette sélection.');
     const round:Round={id:crypto.randomUUID(),index:position,song:selected,openedAt:now,startedAt:null,closesAt:null,closedAt:null,firstBy:null};this.saveRound(activeGame,round);activeGame.phase='active';
    }else if(action==='pause'){
     if(activeGame.phase!=='active')fail(409,'La partie n’est pas en cours.');activeGame.phase='paused';
    }else if(action==='resume'){
     if(activeGame.phase!=='paused')fail(409,'La partie n’est pas en pause.');activeGame.phase='active';
    }else if(action==='finish'){
     if(!['prepared','active','paused'].includes(activeGame.phase))fail(409,'La fin de partie est déjà demandée.');activeGame.phase='finishing';
     for(const round of this.rounds(activeGame))if(round.closedAt===null&&round.startedAt===null)this.close(activeGame,round,now);
    }else fail(404,'Commande inconnue.');
    activeGame.revision++;this.saveGame(activeGame);this.expire(activeGame,now);return {status:200,body:this.view(activeGame,actor,data.participantId,now)};
   }catch(error){if(error instanceof GameError)return {status:error.status,body:{error:error.message}};throw error}
  });
 }
 tick(){return this.storage.transactionSync(()=>{const game=this.game();if(game)this.expire(game,this.clock())})}
 nextAlarm(){const game=this.game();if(!game)return null;return this.rows('SELECT MIN(closes_at) AS deadline FROM cg_rounds WHERE game_id=? AND closed=0',game.id)[0]?.deadline??null}
}
