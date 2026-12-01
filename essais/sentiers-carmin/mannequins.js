// Réutilise la cible passive et le comptage de dégâts du mode modérateur V1.
const spawnAvantSentiers = spawnE;
spawnE = function(type,x,y,options) {
  const target = spawnAvantSentiers(type,x,y,options);
  if (options?.mannequinSentier) {
    target.dummy = true;
    target.summoned = true;
    target.sleeping = false;
    target.d = {...target.d,n:'Mannequin',armor:0,parry:0};
    target.hp = target.hpMax = 99999;
  }
  return target;
};
