'use strict';

const projects = [
  {
    id: 'focusflow', title: 'FocusFlow AI', meta: 'App 操作示範・28 秒',
    hook: '針對課程影片提問，從回答跳回老師講解的片段。',
    poster: 'assets/media/focusflow-promo-poster.jpg',
    src: 'assets/media/focusflow-promo-vertical.mp4'
  },
  {
    id: 'gesture-car', title: '手勢操控無人車', meta: '情境模擬動畫・15 秒',
    hook: '用鏡頭辨識手勢，控制 IoT 無人車前進、加速、轉彎與停車。',
    poster: 'assets/media/gesture-car-pitch-poster.jpg',
    src: 'assets/media/gesture-car-pitch.mp4'
  }
];

const panel = document.querySelector('#ml-shorts');
const $ = selector => document.querySelector(selector);
const prefix = '#teaching-video-';
const group = $('#group');
const topic = $('#topic');
const query = $('#query');
const dialog = $('#player');
const video = $('video');
const groups = new Map();
const topics = new Map();
let items = [];
let matches = [];
let current;

async function readML() {
  const response = await fetch('ml/index.html', { cache: 'no-cache' });
  if (!response.ok) throw Error(response.status);
  // Keep the course page inert. Only its text and media paths are used.
  const template = document.createElement('template');
  template.innerHTML = await response.text();
  const doc = template.content;
  for (const option of doc.querySelectorAll('#chapter option')) {
    const label = option.textContent.split(/[：（]/)[0].replace('　', ' · ');
    groups.set(option.value, 'ML ' + label);
  }
  for (const button of doc.querySelectorAll('.topics button:not([data-topic="all"])')) {
    topics.set(button.dataset.topic, button.textContent);
  }
  const cards = [...doc.querySelectorAll('#list li.card')];
  if (!cards.length) throw Error('找不到 ML 影片清單');
  return cards.map(card => {
    const src = new URL(card.querySelector('source').getAttribute('src'), response.url);
    return {
      id: src.pathname.split('/').pop().replace(/\.mp4$/, ''),
      src: src.href,
      poster: new URL(card.querySelector('video').getAttribute('poster'), response.url).href,
      group: card.dataset.ch, topic: card.dataset.topic,
      title: card.querySelector('h3').textContent,
      meta: card.querySelector('.meta').textContent,
      hook: card.querySelector('.hook').textContent
    };
  });
}

function updateTopics() {
  topic.length = 1;
  for (const [key, label] of topics) {
    if (items.some(item => item.topic === key && (!group.value || group.value === item.group))) {
      topic.add(new Option(label, key));
    }
  }
  topic.disabled = topic.length <= 2;
  if (topic.length === 2) topic.selectedIndex = 1;
  render();
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function render() {
  const words = query.value.trim().toLowerCase().split(/\s+/);
  matches = items.filter(item => {
    const text = [item.title, item.meta, item.hook, topics.get(item.topic),
      groups.get(item.group), item.id].join(' ').toLowerCase();
    return (!group.value || item.group === group.value) &&
      (!topic.value || item.topic === topic.value) && words.every(word => text.includes(word));
  });
  $('#count').textContent = matches.length + ' 支';
  $('#empty').hidden = matches.length > 0;
  const results = $('#results');
  results.replaceChildren();
  for (const [key, label] of groups) {
    const list = matches.filter(item => item.group === key);
    if (!list.length) continue;
    const grid = document.createElement('div');
    grid.className = 'grid';
    for (const item of list) {
      const link = document.createElement('a');
      link.href = prefix + item.id;
      const image = new Image();
      image.alt = '';
      image.loading = 'lazy';
      image.src = item.poster;
      const info = document.createElement('div');
      info.append(element('small', item.meta), element('h4', item.title), element('p', item.hook));
      link.append(image, info);
      grid.append(link);
    }
    const heading = element('h3', label);
    heading.append(element('small', list.length + ' 支'));
    results.append(heading, grid);
  }
}

function openVideo(item) {
  current = item;
  const index = matches.indexOf(item);
  dialog.dataset.section = item.group ? 'ml-shorts' : item.id === 'gesture-car' ? 'iot' : 'focusflow';
  $('#prev').hidden = $('#next').hidden = !item.group;
  $('#prev').disabled = index <= 0;
  $('#next').disabled = index < 0 || index === matches.length - 1;
  $('#title').textContent = item.title;
  $('#copy').textContent = '複製連結';
  $('#share').hidden = true;
  video.poster = item.poster;
  video.src = item.src;
  video.setAttribute('aria-label', item.title);
  if (!dialog.open) dialog.showModal();
  video.play().catch(() => {}); // Direct links may require a tap to start playback.
}

function route() {
  const hash = location.hash;
  if (hash === '#teaching-videos') {
    location.replace('#teaching');
    return;
  }
  if (!hash.startsWith(prefix)) {
    dialog.close();
    return;
  }
  const item = projects.find(entry => prefix + entry.id === hash)
    || items.find(entry => prefix + entry.id === hash);
  if (!item || item.group) panel.open = true;
  if (!dialog.open && document.activeElement.getAttribute('href') !== hash) {
    const target = item?.id === 'focusflow' ? $('#focusflow') : item?.id === 'gesture-car' ? $('#iot') : panel;
    target.scrollIntoView({ behavior: 'instant', block: 'center' });
  }
  if (item) openVideo(item);
  else $('#count').textContent = '這支影片目前未上架';
}

function step(delta) {
  const item = matches[matches.indexOf(current) + delta];
  if (item) {
    history.replaceState(null, '', prefix + item.id);
    openVideo(item);
  }
}

$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);
$('#close').onclick = () => dialog.close();
dialog.onclose = () => {
  video.pause();
  video.removeAttribute('src');
  video.load();
  if (location.hash.startsWith(prefix)) history.replaceState(null, '', '#' + dialog.dataset.section);
};
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $('#copy').textContent = '已複製';
  } catch {
    $('#share').hidden = false;
    $('#share').value = location.href;
    $('#share').select();
  }
};
group.onchange = updateTopics;
topic.onchange = query.oninput = render;
$('#reset').onclick = () => {
  group.value = query.value = '';
  updateTopics();
};

async function init() {
  try {
    items = await readML();
    $('#fallback').hidden = true;
  } catch (error) {
    $('#fallback').prepend('ML 清單載入失敗，請重新整理。');
  }
  for (const [key, label] of groups) {
    group.add(new Option(label, key));
  }
  updateTopics();
  window.addEventListener('hashchange', route);
  route();
}
init();
