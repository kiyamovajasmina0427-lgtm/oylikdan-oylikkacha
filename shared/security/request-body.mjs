// Bound actual UTF-8 bytes, not only the client-supplied Content-Length.
export async function readBoundedJson(req,limit=16384){
 const type=req.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
 if(type!=='application/json')return {ok:false,status:415};
 const len=req.headers.get('content-length');
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>limit))return {ok:false,status:413};
 if(!req.body)return {ok:false,status:400};
 const reader=req.body.getReader();let bytes=0;const chunks=[];
 try{
  while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>limit){void reader.cancel().catch(()=>{});return {ok:false,status:413}}chunks.push(value)}
  const joined=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){joined.set(chunk,offset);offset+=chunk.byteLength}
  const body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(joined));
  if(!body||typeof body!=='object'||Array.isArray(body))return {ok:false,status:400};
  return {ok:true,body};
 }catch{return {ok:false,status:400}}finally{reader.releaseLock()}
}
