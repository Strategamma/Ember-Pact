import qrcode from 'qrcode-generator';
import {inviteLink} from './game-night.js';

// Generate on the host device. The encoder receives only the public game URL.
export function qrImage(url){
  const qr=qrcode(0,'M');
  qr.addData(url);
  qr.make();
  return qr.createDataURL(6,24);
}
export function roomInvite(href,word){
  const link=inviteLink(href,word);
  if(!link||['localhost','127.0.0.1','[::1]'].includes(new URL(link).hostname))return null;
  try{return {link,image:qrImage(link)};}catch{return null;}
}
