'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {encode,decode,message}=require('../src/rooms.js');
const offer={type:'offer',sdp:'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n'};
test('room invitation round trips and drops malformed or wrong-type codes',()=>{
 assert.deepEqual(decode(encode(offer),'offer'),offer);
 assert.throws(()=>decode(encode(offer),'answer'));
 assert.throws(()=>decode('EW1.invalid','offer'));
 assert.throws(()=>encode({...offer,sdp:offer.sdp+'m=audio 9 RTP/AVP 0\r\n'}));
});
test('shared content is limited to bounded notes and safe HTTP(S) URLs',()=>{
 assert.deepEqual(message({type:'note',text:' hello '}),{type:'note',text:'hello'});
 assert.equal(message({type:'note',text:'a'.repeat(3001)}),null);
 assert.equal(message({type:'tab',url:'javascript:alert(1)',title:'bad'}),null);
 assert.equal(message({type:'tab',url:'https://user:pass@example.com/',title:'bad'}),null);
 assert.equal(message({type:'tab',url:'https://example.com/',title:'Good',cookies:'secret'}).url,'https://example.com/');
 assert.equal(message({type:'tab',url:'https://example.com/',title:'Good',cookies:'secret'}).cookies,undefined);
});
