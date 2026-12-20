import {createClient} from '@supabase/supabase-js';
import {clientOptions} from './savedReportsServer.mjs';

const table='capture_pilot_reservations';

export function capturePilotReservationStore(configuration, makeClient=createClient){
  const connect=()=>makeClient(configuration.url,configuration.writerKey,clientOptions());
  return {
    async ready(authorizationId){
      const {error}=await connect().from(table)
        .select('side',{head:true}).eq('authorization_id',authorizationId).limit(1);
      return error===null;
    },
    async reserve(authorizationId, side){
      const {error}=await connect().from(table).insert({authorization_id:authorizationId,side});
      if(error===null)return 'reserved';
      if(error?.code==='23505')return 'duplicate';
      throw Error('reservation_unavailable');
    },
  };
}
