import {DatabaseSync} from 'node:sqlite';
export function createSqliteStorage(filename=':memory:'){
 const database=new DatabaseSync(filename);
 return {sql:{exec(query,...values){if(!values.length&&query.trim().split(';').filter(Boolean).length>1){database.exec(query);return {toArray:()=>[]}}const result=database.prepare(query).all(...values);return {toArray:()=>result}}},transactionSync(callback){database.exec('BEGIN IMMEDIATE');try{const result=callback();database.exec('COMMIT');return result}catch(error){database.exec('ROLLBACK');throw error}},close:()=>database.close()};
}
