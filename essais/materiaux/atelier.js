import {preparePieces} from '../../assets/heros-carmin/rendu.js';
import {makeVolumeRenderer} from '../../assets/heros-carmin/volume.js';
import {backgrounds} from '../heros-carmin/sequences.js';

const byId = id => document.getElementById(id);
const directory = new URL('../../assets/materiaux/', import.meta.url);
const referencesBase = new URL(document.querySelector('meta[name="aldoria-references"]')?.content || '../', import.meta.url);
const navigation = byId('navigation');
const studies = byId('etudes');
const background = byId('fond');
const zoom = byId('zoom');
const versionChoice = byId('version');
const heroToggle = byId('heros');
const repeatToggle = byId('repeat');

function element(tag, text, css) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (css) node.className = css;
  return node;
}

function link(text, href) {
  const anchor = element('a', text);
  anchor.href = href;
  return anchor;
}

function report(message) {
  byId('notice').textContent = message;
  byId('notice').hidden = !message;
}

async function read(url, type) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Ressource indisponible (${response.status})`);
  return response[type]();
}

const heroTexture = new URL('../../assets/heros-carmin/pieces.svg', import.meta.url);
let heroRenderer;

function drawHeroes() {
  for (const canvas of studies.querySelectorAll('canvas')) {
    canvas.hidden = !heroToggle.checked || !heroRenderer;
    if (canvas.hidden) continue;
    const scale = Number(canvas.dataset.scale);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const size = 76 * scale;
    canvas.style.width = canvas.style.height = `${size}px`;
    canvas.width = canvas.height = Math.round(size * dpr);
    const context = canvas.getContext('2d');
    heroRenderer.render(context, {
      x: canvas.width / 2, y: canvas.height / 2,
      scale: scale * dpr, face: Math.PI / 6, time: 0,
      refined: true, foldedCollar: true, centered: true
    });
  }
}

function preview(material, appearance, scale, mode, repeat) {
  const [width, height] = appearance.dimensions;
  const figure = element('figure', '', `preview ${mode} ${material.categorie}`);
  figure.style.setProperty('--width', width * scale);
  figure.style.setProperty('--height', height * scale);
  figure.style.setProperty('--zoom', scale);
  const label = mode === 'large' ? 'Gros plan' : scale === 1 && !appearance.echantillon ? '×1 · Jeu' : `×${scale}`;
  figure.append(element('figcaption', label));
  const field = element('div', '', 'field');
  const strip = element('div', '', 'strip');
  for (let index = 0; index < (repeat ? 3 : 1); index++) {
    const image = new Image(width * scale, height * scale);
    image.src = new URL(appearance.texture, directory);
    image.alt = index === 0 ? material.nom + (appearance.echantillon ? '' : ', vue verticale') : '';
    image.addEventListener('error', () => report(`L’aperçu « ${material.nom} » est indisponible.`));
    strip.append(image);
  }
  if (mode !== 'large' && !appearance.echantillon) {
    const canvas = element('canvas', '', material.categorie === 'architecture' ? 'beside' : '');
    canvas.hidden = true;
    canvas.dataset.scale = scale;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Aventurier carmin à la même échelle');
    strip.append(canvas);
  }
  field.append(strip);
  figure.append(field);
  if (mode === 'stage') figure.tabIndex = 0;
  return figure;
}

function card(material, version, catalogue, mode) {
  const {apparence: appearance, statut, numero, description, references} = version;
  const category = catalogue.categories.find(item => item.id === material.categorie);
  const article = element('article', '', 'sample');
  const header = element('header');
  const label = element('div');
  const title = element('h3');
  if (mode === 'board') title.append(link(material.nom, `?matiere=${material.id}`));
  else title.textContent = mode === 'versions' ? version.nom || `Version ${numero}` : material.nom;
  const identity = mode === 'versions' ? category.nom : `${category.nom} · V${numero}`;
  label.append(title, element('p', appearance.echantillon ? identity : `${identity} · ${appearance.dimensions.join(' × ')} u`, 'metadata'));
  header.append(label, element('span', statut, 'status'));
  article.append(header);
  if (mode === 'board') {
    article.append(preview(material, appearance, 2, 'large', false));
    if (!appearance.echantillon) article.append(preview(material, appearance, 1, 'game', false));
  } else {
    const stage = preview(material, appearance, Number(zoom.value), 'stage',
      Boolean(appearance.repetition && repeatToggle.checked));
    stage.setAttribute('aria-label', `${material.nom}, V${numero} · ${stage.querySelector('figcaption').textContent}`);
    article.append(stage);
  }
  const footer = element('footer');
  const sources = element('p', 'Références ', 'references');
  references.forEach((id, index) => {
    const ref = catalogue.references[id];
    if (index) sources.append(' · ');
    sources.append(link(ref.nom, new URL(ref.url, referencesBase)));
  });
  footer.append(element('p', description), sources);
  article.append(footer);
  return article;
}

function makeNavigation(catalogue, selected) {
  const overview = link('Planche comparative', './');
  if (!selected) overview.setAttribute('aria-current', 'page');
  navigation.append(overview);
  for (const category of catalogue.categories) {
    const items = element('ul');
    navigation.append(element('h3', category.nom), items);
    for (const material of catalogue.materiaux.filter(item => item.categorie === category.id)) {
      const choice = link(material.nom, `?matiere=${material.id}`);
      if (material === selected) choice.setAttribute('aria-current', 'page');
      const li = element('li');
      li.append(choice);
      items.append(li);
    }
  }
}

async function start() {
  const catalogue = await read(new URL('catalogue.json?v=brune-texturee', directory), 'json');
  const params = new URLSearchParams(location.search);
  const selection = catalogue.materiaux.find(item => item.id === params.get('matiere'));
  const overview = !selection;
  const availableBackdrops = backgrounds.filter(([name]) => ['Vert naturel', 'Gris clair', 'Anthracite', 'Beige', 'Bleu ardoise'].includes(name));
  for (const [name, color] of availableBackdrops) background.add(new Option(name, color));
  background.value = availableBackdrops.find(([name]) => name === 'Vert naturel')[1];
  background.onchange = () => studies.style.setProperty('--backdrop', background.value);
  background.onchange();
  makeNavigation(catalogue, selection);
  studies.classList.toggle('comparison', overview);
  if (selection) {
    if (selection.id === 'sentier-terre') {
      const play = link('Jouer sur les deux sentiers', '../sentiers-carmin/');
      const mud = link('Comparer la boue', '../sentiers-carmin/?boue=1');
      for (const action of [play, mud]) {
        action.className = 'play-link';
        action.target = '_top';
      }
      byId('titre-vue').after(play, mud);
    }
    const canCompare = selection.versions.length > 1;
    const requested = selection.versions.find(version => String(version.numero) === params.get('version'));
    const compareFirst = canCompare && !requested;
    const initialZoom = params.get('zoom');
    zoom.value = ['1', '2', '4'].includes(initialZoom) ? initialZoom : compareFirst ? '1' : '2';
    byId('titre-vue').textContent = selection.nom;
    byId('zoom-control').hidden = false;
    byId('version-control').hidden = !canCompare;
    if (canCompare) versionChoice.add(new Option('Côte à côte', 'compare'));
    for (const version of selection.versions) versionChoice.add(new Option(version.nom || `V${version.numero}`, version.numero));
    versionChoice.value = compareFirst ? 'compare' : (requested ?? selection.versions.at(-1)).numero;
  }
  function render() {
    const paired = versionChoice.value === 'compare';
    studies.classList.toggle('versions', paired);
    if (overview) {
      studies.replaceChildren(...catalogue.materiaux.map(material =>
        card(material, material.versions.at(-1), catalogue, 'board')));
    } else {
      const versions = paired ? selection.versions :
        selection.versions.filter(item => String(item.numero) === versionChoice.value);
      byId('repeat-control').hidden = !versions.some(version => version.apparence.repetition);
      studies.replaceChildren(...versions.map(version =>
        card(selection, version, catalogue, paired ? 'versions' : 'detail')));
    }
    studies.setAttribute('aria-busy', 'false');
    drawHeroes();
  }
  zoom.onchange = versionChoice.onchange = repeatToggle.onchange = render;
  heroToggle.onchange = drawHeroes;
  render();
  try {
    heroRenderer = makeVolumeRenderer(await preparePieces(await read(heroTexture, 'text')));
    drawHeroes();
  } catch {
    report('Le repère du héros carmin est indisponible.');
    heroToggle.disabled = true;
  }
}

start().catch(() => {
  studies.replaceChildren();
  studies.setAttribute('aria-busy', 'false');
  report('Le catalogue des matériaux est indisponible.');
});
