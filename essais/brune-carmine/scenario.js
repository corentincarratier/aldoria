// L'initialisation de Brune garde ses obstacles, ses gardes et son accès au Hameau.
{
  const nouvellePartieBrune = window.aldoriaEssai.nouvellePartie;
  window.aldoriaEssai.nouvellePartie = (s, route) => {
    nouvellePartieBrune(s, route);
    s.owned.add('C1');
    s.slots = ['TE8', 'AI8', 'R2', 'GL6'];
    s.weapon = 'C';
  };
}
