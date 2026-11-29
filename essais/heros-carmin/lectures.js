// Chaque comparaison sait quelle prise était réellement disponible dans le studio précédent.
import {durations,studyDuration} from '../../assets/heros-carmin/locomotion.js';
import {weaponClips,restPorts} from '../../assets/heros-carmin/gestes-armes.js';
import {studyClips} from '../../assets/heros-carmin/etudes-gestes.js';
import {clips} from './sequences.js';

const previousWeapons=new Set(['sword','sword-walk','heavy','bow','strafe']);
const locomotion=new Set(['idle','walk','run','turn']);
const olderClips={daggers:'dagger','daggers-walk':'dagger',staff:'staff','staff-walk':'staff'};

export function previousTake(id) {
  if(studyClips[id])return studyClips[id].group==='spell'?'cast':'hurt';
  return olderClips[id]||id;
}

export function readTake(settings,refined) {
  const chosen=settings.id, id=refined?chosen:previousTake(chosen);
  const equipped=refined?(weaponClips[id]||studyClips[id]):previousWeapons.has(id)?weaponClips[id]:null;
  const desc=equipped||restPorts[id];
  const weapon=desc?.weapon||settings.main;
  const accepted=refined?['sword','bow','dagger','staff']:['sword','bow'];
  const volume=!settings.off&&(desc || (Object.hasOwn(durations,id) &&
    (weapon==='none'||id==='cape-study'||(locomotion.has(id)&&accepted.includes(weapon)))));
  const duration=volume?(desc?.duration??studyDuration(id,{refined,pace:settings.pace})):clips[id].duration;
  return {id,weapon,volume:Boolean(volume),duration};
}

export function previousLabel(id) {
  const previous=previousTake(id);
  if(studyClips[id])return previous==='cast'?'Avant · lancer générique':'Avant · impact générique';
  if(previous==='dagger'||previous==='staff')return 'Avant · étude à plat';
  return 'Avant';
}
