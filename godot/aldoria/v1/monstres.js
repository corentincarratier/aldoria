// Profils, observations et décisions. Le monde V1 conserve la simulation du combat.
const MonsterAI = (() => {
  const modules = {
    feint:'Feinte', rally:'Appel de renforts', shieldCounter:'Bouclier de riposte',
    defensive:'Défensif', timid:'Craintif', daring:'Courageux', impulsive:'Impulsif',
    tenacious:'Tenace', vengeful:'Vengeur', instinct:'Instinctif', tactical:'Tactique',
    unpredictable:'Imprévisible', solitary:'Solitaire', support:'Soutien à distance',
    follow:'Suivre le chef', avoidMud:'Éviter le sol meuble',
    assault:'Agressif · pression au contact', flank:'Contourner', spacing:'Garder ses distances',
    pack:'Chasser en meute', caution:'Repli quand blessé', counter:'Observer les répétitions',
    protector:'Protéger un allié blessé', ambush:'Embuscade en forêt',
    opportunist:'Exploiter une ouverture', patient:'Attendre une ouverture',
    versatile:'Alterner arc et mêlée', passive:'Riposter après une blessure',
    territory:'Défendre son territoire', cover:'Se mettre à couvert'
  };
  const profiles = {
    loup:{name:'Loup',extraMoves:{rake:.85},modules:['flank','pack','counter']},
    brute:{name:'Troll',extraMoves:{shove:1.1},modules:['assault','counter']},
    archere:{name:'Archer',extraMoves:{quickShot:1,aimedShot:1.2},modules:['spacing','cover','counter']}
  };
  const attacks={
    doubleThrust:{name:'Double estoc',shape:'line',rng:[65,205],reach:205,width:28,power:.8,tell:[.48,.60],
      cd:[5,5],recover:[.7,.7],repeatAfter:.3,lockAim:true},
    shove:{name:'Coup repoussant',shape:'cone',rng:[0,95],reach:95,half:.8,push:95,power:.7,tell:[.46,.62],cd:[3,5],recover:[.45,.65]},
    quickShot:{name:'Tir rapide',shape:'arrow',rng:[80,320],speed:480,power:.55,tell:[.25,.42],cd:[1.1,1.8],recover:[.25,.4]},
    aimedShot:{name:'Tir chargé',shape:'arrow',rng:[175,540],speed:670,power:1.5,tell:[.85,1.15],cd:[4,7],recover:[.6,.85]}
  };
  // Les quatre attaques configurables partagent la même géométrie au télégraphe et au contact.
  function attackGeometry(actor, action) {
    const attack = attacks[action.m];
    if (!attack) return null;
    const origin = attack.shape === 'line' && action.origin || actor;
    const range = (attack.reach ?? attack.rng[1]) * (actor.attackRules?.[action.m]?.reach ?? 1);
    const base = {k:attack.shape, x:origin.x, y:origin.y, a:action.ang};
    if (attack.shape === 'cone') return {...base, r:range, half:attack.half};
    return {...base, len:range, w:attack.width};
  }
  const moves = {thrust:'Estoc',lunge:'Fente',sweep:'Balayage',curve:'Tir courbe',mine:'Mine',bite:'Morsure',leap:'Bond',howl:'Hurlement',rake:'Griffades',heavy:'Coup lourd',
    slam:'Onde de choc',throw:'Rocher',charge:'Charge',shot:'Tir simple',fan:'Tir en éventail',
    snare:'Flèche ralentissante',hop:'Esquive',slash:'Entaille',guard:'Parade',combo:'Enchaînement'};
  for(const [id,attack] of Object.entries(attacks))moves[id]=attack.name;
  const actions = {in:'Approcher',out:'Reculer',flank:'Contourner',hold:'Attendre',strafe:'Se décaler'};
  function observe(actor,kind,time,source){
    const memory=actor.observations??=[];
    memory.push({kind,time,source});
    while(memory.length>12 || time-memory[0].time>8)memory.shift();
  }
  function committedOpening(actor,time,target){
    if(!actor.behaviors?.includes('opportunist')||!target||actor.blind>0||actor.lostSight>0||
      target.roll||target.parryUntil>time||target.inv>0||target.buffs?.inv||target.buffs?.counter||target.buffs?.shadow||target.buffs?.invis)return false;
    return !!actor.observations?.some(event=>event.source===target&&event.kind==='melee'&&time-event.time<=.30);
  }
  function habit(actor,time,source){
    const events=actor.observations||[];
    for(let i=events.length-1;i>=0;i--){
      const event=events[i];
      if(time-event.time>5)break;
      if(event.source!==source)continue;
      if(event.kind==='heal' && time-event.time<1.2)return event.kind;
      if(events.slice(0,i).some(old=>old.source===source&&old.kind===event.kind&&time-old.time<=5))return event.kind;
    }
    return '';
  }
  function decide(actor,context){
    const active=actor.behaviors, {distance,near,far,habit,packIndex,packSize}=context;
    const options=[];
    function propose(action,priority,reason){options.push({action,priority,reason})}
    if(active.includes('timid')&&actor.hp<actor.hpMax*.65)propose('out',10,'Se dégage dès la blessure');
    if(active.includes('vengeful')&&context.recentlyHit)propose('in',8,'Riposter après le coup reçu');
    if(active.includes('daring')&&actor.hp<actor.hpMax*.35)propose('in',7,'Maintenir le contact malgré la blessure');
    if(active.includes('defensive')&&distance<near)propose('out',7,'Rétablir une distance de garde');
    if(active.includes('instinct')&&context.opening)propose('in',7,'Bondir sur une cible étourdie');
    if(active.includes('tactical')&&context.blocked)propose('flank',6,'Chercher une ligne de vue');
    if(active.includes('unpredictable')&&context.surprise)propose('strafe',6,'Changer de côté');
    if(active.includes('caution')&&actor.hp<actor.hpMax*.35)propose('out',9,'Blessé, cherche à se dégager');
    if(active.includes('counter')&&habit){
      if(habit==='melee'){
        const move=active.includes('spacing')?'out':active.includes('flank')?'flank':'in';
        propose(move,7,'Frappes de mêlée répétées');
      }else if(habit==='shot')propose(active.includes('spacing')?'strafe':'in',7,'Tirs répétés observés');
      else if(habit==='retreat')propose('in',7,'Esquives répétées vers l’arrière');
      else if(habit==='heal')propose('in',8,'Soin visible');
      else if(habit.startsWith('spell/'))propose('strafe',7,'Même sort observé plusieurs fois');
    }
    if(active.includes('versatile')&&habit==='shot')propose('in',8,'Fermer la distance pour la mêlée');
    if(active.includes('versatile')&&habit==='melee')propose('out',8,'Prendre du recul pour tirer');
    if(active.includes('pack')&&packSize>1&&packIndex>0)propose('flank',6,'Un allié occupe le front');
    if(active.includes('flank')&&distance>near&&distance<far*2.5)propose('flank',3,'Atteindre le flanc');
    if(active.includes('patient')&&distance<=far&&!context.opening)propose('hold',4,'Attendre un engagement adverse');
    if(active.includes('opportunist')&&(context.opening||context.committed)){
      let move='in';
      if(active.includes('spacing')&&distance<=far)move=distance<near?'out':'hold';
      propose(move,8,context.committed?'Coup de mêlée engagé observé':'Cible déséquilibrée');
    }
    if(active.includes('spacing')&&distance<near)propose('out',5,'Cible trop proche pour tirer');
    if(active.includes('assault')&&distance>far)propose('in',4,'Entrer à portée de frappe');
    propose(actor.foot,1,'Distance et mobilité');
    return options.sort((a,b)=>b.priority-a.priority);
  }
  const arenas={
    court:{name:'Cour de Brune',zone:'cour-brune',x:680,y:670},
    rock:{name:'Rocher de la cour',zone:'cour-brune',x:120,y:325},
    forest:{name:'Forêt de la Plaine de la Brune',zone:'1,6',x:980,y:300},
    fire:{name:'Incendie de la Plaine de la Brune',zone:'1,6',x:950,y:300},
    bridge:{name:'Pont du Gué de la Brune',zone:'1,5',x:800,y:470},
    river:{name:'Berge de la Plaine de la Brune',zone:'1,6',x:460,y:750},
    marsh:{name:'Marais des Brumes',zone:'0,6',x:680,y:600},
    sand:{name:'Sable de la Plage des Naufrages',zone:'4,6',x:760,y:500},
    fog:{name:'Brume dans la cour',zone:'cour-brune',x:680,y:670}
  };
  function takeCover(actor,time,pattern){
    if(!actor.behaviors.includes('cover')||time<(actor.nextCoverAt||0))return;
    if(pattern!=='shot'&&!(actor.rangedHits>=2&&time-(actor.impact?.time??-Infinity)<1.5))return;
    actor.coverUntil=time+1.2;
    actor.nextCoverAt=time+6;
  }
  function phaseReady(actor,trigger,value,context){
    switch(trigger){
      case 'health':return actor.hp<=actor.hpMax*value/100;
      case 'time':return context.time>=value;
      case 'allies':return context.alliesLost>=value;
      case 'fire':return context.nearFire;
      default:return false;
    }
  }
  function phase(actor,context){
    const index=(actor.phase||1)-1;
    const stage=actor.stages?.[index];
    if(!stage||actor.act||!phaseReady(actor,stage.trigger,stage.value,context))return false;
    actor.phase=index+2;
    actor.d.mv={...actor.d.mv};
    for(const move of stage.moves){
      actor.d.mv[move]??=1;
      actor.cd[move]=Math.max(actor.cd[move]||0,.9);
    }
    return true;
  }
  return {modules,profiles,moves,attacks,attackGeometry,actions,arenas,observe,committedOpening,habit,decide,takeCover,phaseReady,phase};
})();
