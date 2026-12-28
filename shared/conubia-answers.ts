import catalogue from '../public/conubia/playlist-base.json';

export type Song = {
 id?: string|number; title:string; artists:string[]; years:string[];
 titleAliases:string[]; artistAliases:string[]; spotify?:string;
 titleAliasBasis?:string; artistAliasBasis?:string; reviewedSignature?:string;
};
const text=(value:unknown,max=200)=>String(value??'').trim().slice(0,max);
const list=(value:unknown,max=20)=>Array.isArray(value)?[...new Set(value.slice(0,max).map(v=>text(v)).filter(Boolean))]:[];
export function normalizeAnswer(value:unknown){
 return text(value,500).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/ß/g,'ss').replace(/[^\p{L}\p{N}]/gu,'');
}
export const artistBasis=(artists:unknown)=>list(artists).map(normalizeAnswer).sort().join('|');
export const titleBasis=(song:Pick<Song,'title'|'artists'>)=>normalizeAnswer(song.title)+'|'+artistBasis(song.artists);
function knownVariants(song:Pick<Song,'title'|'artists'>){
 const exact=catalogue.find(s=>titleBasis(s)===titleBasis(song));
 const aliases=song.artists.flatMap(artist=>catalogue.filter(s=>s.artists.length===1&&normalizeAnswer(s.artists[0])===normalizeAnswer(artist)).flatMap(s=>s.artistAliases));
 return {titleAliases:list(exact?.titleAliases),artistAliases:list([...aliases,...(exact?.artistAliases||[])]),years:list(exact?.years,10)};
}
export function prepareSong(raw:any,index=0,previous?:Song):Song{
 const song:Song={id:text(raw.id||'legacy-'+(index+1),80),title:text(raw.title),artists:list(raw.artists),years:list(raw.years,10),titleAliases:list(raw.titleAliases),artistAliases:list(raw.artistAliases),spotify:text(raw.spotify,180)};
 const title=titleBasis(song),artists=artistBasis(song.artists),known=knownVariants(song);
 const titleChanged=!!previous&&titleBasis(previous)!==title;
 const artistsChanged=!!previous&&artistBasis(previous.artists)!==artists;
 if(raw.titleAliasBasis!==undefined?raw.titleAliasBasis!==title:titleChanged)song.titleAliases=known.titleAliases;
 if(raw.artistAliasBasis!==undefined?raw.artistAliasBasis!==artists:artistsChanged)song.artistAliases=known.artistAliases;
 // Legacy clients that change the work without rebinding its rules must not retain old dates or links.
 if(titleChanged&&(raw.titleAliasBasis!==title||raw.artistAliasBasis!==artists)){song.years=known.years;song.spotify=''}
 song.titleAliasBasis=title;song.artistAliasBasis=artists;
 if(raw.reviewedSignature===answerSignature(song))song.reviewedSignature=raw.reviewedSignature;
 return song;
}
export function preparePlaylist(songs:any[]):Song[]{return songs.map((s,i)=>prepareSong(s,i))}
export function editSong(raw:Song,field:string,value:any):Song{
 const old=prepareSong(raw),next={...old,[field]:value} as Song;
 if(['title','artists'].includes(field)&&titleBasis(old)!==titleBasis(next)){
  const known=knownVariants(next);Object.assign(next,known,{artistAliases:artistBasis(old.artists)===artistBasis(next.artists)?old.artistAliases:known.artistAliases,spotify:'',titleAliasBasis:titleBasis(next),artistAliasBasis:artistBasis(next.artists),reviewedSignature:undefined});
 }
 return prepareSong(next);
}
export function answerSignature(song:Song){return JSON.stringify([normalizeAnswer(song.title),artistBasis(song.artists),list(song.titleAliases).map(normalizeAnswer).sort(),list(song.artistAliases).map(normalizeAnswer).sort(),list(song.years,10).sort()])}
export function readyForGame(song:Song){return !!song.title&&song.artists.length>0&&song.years.length>0&&song.years.every(y=>/^\d{4}$/.test(y))&&song.reviewedSignature===answerSignature(song)}
export function reviewSong(song:Song){const clean=prepareSong(song);if(!clean.title||!clean.artists.length||!clean.years.length||clean.years.some(y=>!/^\d{4}$/.test(y)))throw Error('Complétez le titre, au moins un artiste et une année à quatre chiffres avant validation.');return {...clean,reviewedSignature:answerSignature(clean)}}
export const initialPlaylist=()=>catalogue.map((song,index)=>reviewSong(prepareSong(song,index)));

// Small, bounded spelling tolerance. Short names and numeric components remain strict.
export function editDistance(a:string,b:string){
 const x=Array.from(a),y=Array.from(b);let previousPrevious:number[]=[],previous=Array.from({length:y.length+1},(_,i)=>i);
 for(let i=1;i<=x.length;i++){const current=[i];for(let j=1;j<=y.length;j++){current[j]=Math.min(previous[j]+1,current[j-1]+1,previous[j-1]+(x[i-1]===y[j-1]?0:1));if(i>1&&j>1&&x[i-1]===y[j-2]&&x[i-2]===y[j-1])current[j]=Math.min(current[j],previousPrevious[j-2]+1)}previousPrevious=previous;previous=current}
 return previous[y.length];
}
export function matchAnswer(value:unknown,official:string[],aliases:string[]=[]){
 if(String(value??'').length>500)return {accepted:false,via:'wrong'};
 const answer=normalizeAnswer(value);if(!answer)return {accepted:false,via:'empty'};
 const canonical=list(official).map(normalizeAnswer),alternatives=list(aliases).map(normalizeAnswer);
 if(canonical.includes(answer))return {accepted:true,via:'exact'};
 if(alternatives.includes(answer))return {accepted:true,via:'alias'};
 if(Array.from(answer).length>200)return {accepted:false,via:'wrong'};
 for(const candidate of [...canonical,...alternatives]){
  const length=Array.from(candidate).length,limit=length>=12?2:length>=7?1:0;
  if(!limit||Math.abs(Array.from(answer).length-length)>limit)continue;
  if(JSON.stringify(answer.match(/\p{N}+/gu)||[])!==JSON.stringify(candidate.match(/\p{N}+/gu)||[]))continue;
  if(editDistance(answer,candidate)<=limit)return {accepted:true,via:'typo'};
 }
 return {accepted:false,via:'wrong'};
}
export function checkSongAnswer(song:Song,answer:{title?:unknown;artist?:unknown;year?:unknown}){
 const orders=song.artists.length===2?[song.artists,[...song.artists].reverse()]:[song.artists];
 const collaborations=song.artists.length>1?orders.flatMap(order=>[' ',' & ',' feat. ',' featuring ',' et ',' and '].map(separator=>order.join(separator))):[];
 return {title:matchAnswer(answer.title,[song.title],song.titleAliases),artist:matchAnswer(answer.artist,[...song.artists,...collaborations],song.artistAliases),year:{accepted:/^\d{4}$/.test(text(answer.year))&&song.years.includes(text(answer.year)),via:'exact-year'}};
}
export function spotifyPlaylistURL(value:unknown){const v=text(value,300);if(!v)return '';let url:URL;try{url=new URL(v)}catch{throw Error('Lien de playlist Spotify invalide.')}if(url.protocol!=='https:'||url.hostname!=='open.spotify.com'||url.username||url.password||url.port||!/^\/playlist\/[a-zA-Z0-9]{22}\/?$/.test(url.pathname))throw Error('Utilisez le lien https://open.spotify.com/playlist/… de votre playlist.');return 'https://open.spotify.com'+url.pathname.replace(/\/$/,'')}
