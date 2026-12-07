import './add-place.css';
import { additions, catalogPlaces, placeLabel } from './places.js';
import { portable, reopenPortable } from './portable-map.js';
import { storeAdditions } from './map-state.js';

const focusKey = 'travel-map.focus-after-add';
const randomId = () => Math.random().toString(36).slice(2, 8).replace(/[^a-z0-9]/g, '') || 'x';

function element(tag, props = {}, text) {
  const node = Object.assign(document.createElement(tag), props);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountAddPlace({ container, homepage, locate, setPin }) {
  const button = element('button', { id: 'map-add', type: 'button' }, '＋ 添加地点');
  const bar = element('div', { className: 'ap-pickbar', hidden: true });
  const barText = element('span', {}, '转动地球，轻点要添加的位置。点淡色贴纸可以直接选它。');
  const barCancel = element('button', { type: 'button' }, '取消');
  bar.append(barText, barCancel);

  const dialog = element('dialog', { className: 'add-place' });
  dialog.setAttribute('aria-labelledby', 'ap-title');
  dialog.innerHTML = `<form novalidate>
    <h2 id="ap-title">添加去过的地点</h2>
    <div class="ap-kind" role="radiogroup" aria-label="地点类型">
      <label><input type="radio" name="kind" value="known" checked>地图上已有的</label>
      <label><input type="radio" name="kind" value="new">新地点</label>
    </div>
    <div class="ap-known">
      <select name="place" aria-label="选择地点"></select>
    </div>
    <div class="ap-new" hidden>
      <label>名称<input name="name" maxlength="40" placeholder="例如 大理古城" autocomplete="off"></label>
      <label>国家/地区<input name="region" maxlength="24" placeholder="例如 中国" autocomplete="off" list="ap-regions"></label>
      <datalist id="ap-regions"></datalist>
      <div class="ap-coords">
        <label>经度<input name="lon" type="number" step="any" min="-180" max="180" inputmode="decimal"></label>
        <label>纬度<input name="lat" type="number" step="any" min="-90" max="90" inputmode="decimal"></label>
      </div>
    </div>
    <button type="button" class="ap-pick">在地球上点选</button>
    <div class="ap-when">
      <label>年<input name="year" type="number" min="1900" max="2100" inputmode="numeric"></label>
      <label>月<select name="month"></select></label>
    </div>
    <label>同行的朋友<input name="friends" maxlength="200" placeholder="昵称，用逗号或空格分开；独自出行留空" autocomplete="off"></label>
    <p class="ap-note"></p>
    <output class="ap-error" role="alert"></output>
    <div class="ap-actions">
      <button type="button" class="ap-cancel">取消</button>
      <button type="submit" class="ap-primary">添加</button>
    </div>
    <section class="ap-added" hidden>
      <h3>在这里添加过的</h3>
      <ul></ul>
    </section>
  </form>`;
  container.parentElement.append(button, bar, dialog);

  const form = dialog.querySelector('form');
  const { place: placeSelect, month: monthSelect, year, name, region, lon, lat, friends } = form.elements;
  const error = form.querySelector('.ap-error');
  form.querySelector('.ap-note').textContent = portable
    ? '添加后地图会立刻刷新。记得点右下角「保存地图」，把新文件存下来再转发给朋友。'
    : '添加的地点先存在这台设备的浏览器里，别人暂时看不到。点右下角「保存地图」导出文件，就能发给朋友，也能用来更新网页。';

  // Existing places, grouped by region; lit ones can be visited again.
  const byRegion = new Map();
  for (const place of catalogPlaces) {
    if (!byRegion.has(place.region)) byRegion.set(place.region, []);
    byRegion.get(place.region).push(place);
  }
  placeSelect.append(element('option', { value: '' }, '选择一个地点…'));
  for (const [regionName, list] of [...byRegion].sort(([a], [b]) => a.localeCompare(b, 'zh'))) {
    const group = element('optgroup', { label: regionName });
    for (const place of list) {
      const sticker = place.items[0]?.name;
      group.append(element('option', { value: place.id }, place.name + (sticker && sticker !== place.name ? ' · ' + sticker : '')));
    }
    placeSelect.append(group);
  }
  const regions = form.querySelector('#ap-regions');
  for (const regionName of byRegion.keys()) regions.append(element('option', { value: regionName }));
  for (let m = 1; m <= 12; m++) monthSelect.append(element('option', { value: String(m) }, m + ' 月'));

  const kind = () => form.elements.kind.value;
  function setKind(value) {
    form.elements.kind.value = value;
    form.querySelector('.ap-known').hidden = value !== 'known';
    form.querySelector('.ap-new').hidden = value !== 'new';
    form.querySelector('.ap-pick').textContent = value === 'new' ? '在地球上点选位置' : '在地球上点选';
    showPin();
  }
  function showPin() {
    if (kind() === 'known') {
      setPin(catalogPlaces.find(place => place.id === placeSelect.value)?.coords ?? null);
    } else {
      const coords = [Number(lon.value), Number(lat.value)];
      setPin(lon.value && lat.value && coords.every(Number.isFinite) ? coords : null);
    }
  }
  for (const radio of form.elements.kind) radio.onchange = () => setKind(radio.value);
  placeSelect.onchange = lon.oninput = lat.oninput = showPin;

  function renderAdded() {
    const section = form.querySelector('.ap-added');
    const list = section.querySelector('ul');
    section.hidden = !additions.trips.length;
    list.replaceChildren(...[...additions.trips].reverse().map(trip => {
      const item = element('li');
      const names = trip.places.map(id => catalogPlaces.find(place => place.id === id)).filter(Boolean).map(placeLabel);
      const label = trip.year + ' 年 ' + trip.month + ' 月 · ' + names.join('、') + (trip.friends ? '（和 ' + trip.friends.join('、') + '）' : '');
      const remove = element('button', { type: 'button', className: 'ap-remove' }, '删除');
      remove.setAttribute('aria-label', '删除 ' + label);
      remove.onclick = () => {
        if (!confirm('删除「' + label + '」？这次旅行在这些地点的照片和留言也会一起删除。')) return;
        const trips = additions.trips.filter(entry => entry.id !== trip.id);
        // A new place stays only while some trip still goes there.
        const used = new Set(trips.flatMap(entry => entry.places));
        if (portable) for (const id of trip.places) delete portable.journal[trip.id + '--' + id];
        save({ destinations: additions.destinations.filter(place => used.has(place.id)), trips }, null);
      };
      item.append(element('span', {}, label), remove);
      return item;
    }));
  }

  function open() {
    error.textContent = '';
    if (!year.value) year.value = String(new Date().getFullYear());
    if (!form.dataset.touched) monthSelect.value = String(new Date().getMonth() + 1);
    form.dataset.touched = '1';
    renderAdded();
    dialog.showModal();
    showPin();
  }
  function close() {
    dialog.close();
    setPin(null);
  }
  button.onclick = open;
  form.querySelector('.ap-cancel').onclick = close;
  dialog.addEventListener('cancel', () => setPin(null));

  // Pick mode: the globe stays fully usable; a short tap chooses the spot.
  let picking = false, down = null, pressed = 0, wishChoice = null;
  function startPick() {
    picking = true;
    wishChoice = null;
    dialog.close();
    button.hidden = true;
    bar.hidden = false;
    barText.textContent = '转动地球，轻点要添加的位置。点淡色贴纸可以直接选它。';
    homepage.setWishPickHandler(wish => { wishChoice = wish; });
  }
  function endPick() {
    picking = false;
    down = null;
    bar.hidden = true;
    button.hidden = false;
    homepage.setWishPickHandler(null);
    dialog.showModal();
    showPin();
  }
  form.querySelector('.ap-pick').onclick = startPick;
  barCancel.onclick = endPick;
  container.addEventListener('pointerdown', event => {
    pressed++;
    down = picking && pressed === 1 ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
  }, true);
  const lift = event => {
    pressed = Math.max(0, pressed - 1);
    if (!picking || !down || event.pointerId !== down.id || event.type !== 'pointerup') return;
    const tap = Math.hypot(event.clientX - down.x, event.clientY - down.y) < 6;
    down = null;
    if (!tap) return;
    const spot = locate(event.clientX, event.clientY);
    // Let the map report a tapped sticker first.
    setTimeout(() => {
      if (!picking) return;
      if (wishChoice) {
        placeSelect.value = wishChoice.id;
        setKind('known');
      } else if (spot) {
        lon.value = spot[0].toFixed(2);
        lat.value = spot[1].toFixed(2);
        setKind('new');
        if (!name.value) setTimeout(() => name.focus(), 0);
      } else {
        barText.textContent = '要点在地球上哦。转动地球，再轻点一次。';
        return;
      }
      endPick();
    }, 0);
  };
  container.addEventListener('pointerup', lift, true);
  container.addEventListener('pointercancel', lift, true);

  form.onsubmit = event => {
    event.preventDefault();
    error.textContent = '';
    const fail = message => { error.textContent = message; };
    const next = { destinations: [...additions.destinations], trips: [...additions.trips] };
    let placeId;
    if (kind() === 'known') {
      placeId = placeSelect.value;
      if (!catalogPlaces.some(place => place.id === placeId)) return fail('请选择一个地点，或在地球上点选。');
    } else {
      const coords = [Number(lon.value), Number(lat.value)];
      if (!name.value.trim()) return fail('请填写地点名称。');
      if (!region.value.trim()) return fail('请填写国家或地区。');
      if (!lon.value || !lat.value || !coords.every(Number.isFinite) || Math.abs(coords[0]) > 180 || Math.abs(coords[1]) > 90)
        return fail('请在地球上点选位置，或填写经纬度。');
      placeId = 'my-' + randomId() + randomId();
      next.destinations.push({ id: placeId, name: name.value.trim(), region: region.value.trim(),
        coords: coords.map(n => +n.toFixed(2)), items: [] });
    }
    const y = Number(year.value), m = Number(monthSelect.value);
    if (!Number.isInteger(y) || y < 1900 || y > 2100) return fail('请填写正确的年份。');
    const people = [...new Set(friends.value.split(/[,，、;；\s]+/).map(s => s.trim()).filter(Boolean))];
    if (people.some(person => person.length > 24)) return fail('昵称太长了，每个不超过 24 个字。');
    next.trips.push({ id: 'trip-' + y + '-' + m + '-' + randomId(), year: y, month: m, places: [placeId],
      ...(people.length ? { friends: people } : {}) });
    save(next, placeId);
  };

  async function save(next, focus) {
    form.querySelector('.ap-primary').disabled = true;
    try {
      if (portable) await reopenPortable(next, focus);
      else {
        storeAdditions(next);
        try { if (focus) sessionStorage.setItem(focusKey, focus); } catch { /* Skip the fly-to. */ }
        location.reload();
      }
    } catch (failure) {
      form.querySelector('.ap-primary').disabled = false;
      error.textContent = '保存失败：' + failure.message;
    }
  }

  // After a reload, fly to the place that was just added.
  let focus = portable?.reopenFocus;
  if (portable) delete portable.reopenFocus;
  try {
    focus ??= sessionStorage.getItem(focusKey);
    sessionStorage.removeItem(focusKey);
  } catch { /* Not available for this page. */ }
  if (focus) setTimeout(() => homepage.focusPlace(focus), 300);
}
