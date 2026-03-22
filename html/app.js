
const root = document.getElementById('hud-root');
const carHud = document.getElementById('car-hud');
const bikeHud = document.getElementById('bike-hud');
const airHud = document.getElementById('air-hud');
const adminPanel = document.getElementById('admin-panel');

document.body.classList.add('transitions');

const carRpm = document.getElementById('car-rpm');
const bikeRpm = document.getElementById('bike-rpm');

const DEFAULT_SETTINGS = {
  globalScale: 0.5,
  globalX: 0,
  globalY: 0,
  globalOpacity: 1.0,
  carScale: 1.0,
  bikeScale: 1.0,
  airScale: 1.0,
  carColor: '#24b8ff',
  bikeColor: '#ff7a18',
  airColor: '#8bf3ff',
  glow: 1.0,
  bikeTiltEnabled: true,
  bikeLimiterFlashEnabled: true,
  bikeShiftPunchEnabled: true,
  bikeShakeEnabled: true,
  bikeTiltStrength: 0.55,
  bikeShakeStrength: 1.0,
  carStyle: 'digital',
  bikeStyle: 'esports',
  airStyle: 'glass'
};

let currentSettings = { ...DEFAULT_SETTINGS };
let lastBikeGear = null;
let bikePunchTimeout = null;

function $(id) {
  return document.getElementById(id);
}

function buildCarRPM(count = 14) {
  if (!carRpm) return;
  carRpm.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const seg = document.createElement('div');
    seg.className = 'rpm-segment';
    carRpm.appendChild(seg);
  }
}

function buildBikeRPM(count = 16) {
  if (!bikeRpm) return;
  bikeRpm.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const seg = document.createElement('div');
    seg.className = 'bike-rpm-segment';
    seg.style.height = `${34 + i * 4}px`;
    bikeRpm.appendChild(seg);
  }
}

function setVisible(target) {
  [carHud, bikeHud, airHud].forEach((hud) => hud.classList.add('hidden'));
  if (target) target.classList.remove('hidden');
  root.classList.remove('hidden');
}

function setHidden() {
  root.classList.add('hidden');
  [carHud, bikeHud, airHud].forEach((hud) => hud.classList.add('hidden'));
}

function updateCar(data) {
  const speed = Number(data.speed ?? 0);
  const speedInt = Math.round(speed);
  const kmh = Math.round(speed * 1.60934);
  const gearRaw = String(data.gear ?? 'N');
  const gear = /^\d+$/.test(gearRaw) ? `D${gearRaw}` : gearRaw;
  const rpmPercent = Math.max(0, Math.min(100, Number(data.rpm ?? 0)));
  const engine = data.engine ?? 0;
  const body = data.body ?? 0;
  const fuel = data.fuel ?? 0;
  const temp = Math.round(60 + rpmPercent * 0.35);

  // Digital style
  if ($('car-speed')) $('car-speed').textContent = speedInt;
  if ($('car-unit')) $('car-unit').textContent = data.unit ?? 'MPH';
  if ($('car-speed-kmh')) $('car-speed-kmh').textContent = kmh;
  if ($('car-fuel')) $('car-fuel').textContent = fuel;
  if ($('car-gear')) $('car-gear').textContent = gear;
  if ($('car-engine')) $('car-engine').textContent = engine;
  if ($('car-belt')) $('car-belt').textContent = data.belt ? 'ON' : 'OFF';
  if ($('car-digital-temp')) $('car-digital-temp').textContent = temp.toFixed(1);
  if ($('car-digital-time')) $('car-digital-time').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  const rpmAngle = -120 + (rpmPercent / 100) * 240;
  const powerAngle = -115 + (Math.min(100, speedInt / 1.6) / 100) * 230;
  if ($('car-rpm-needle')) $('car-rpm-needle').style.transform = `rotate(${rpmAngle}deg)`;
  if ($('car-power-needle')) $('car-power-needle').style.transform = `rotate(${powerAngle}deg)`;

  // Race style
  if ($('car-race-speed')) {
    $('car-race-speed').textContent = speedInt;
    $('car-race-unit').textContent = data.unit ?? 'MPH';
    $('car-race-fuel').textContent = `${fuel}%`;
    $('car-race-gear').textContent = gearRaw;
    $('car-race-gear-top').textContent = gear;
    $('car-race-engine').textContent = engine;
    $('car-race-body').textContent = body;
    $('car-race-belt').textContent = data.belt ? 'ON' : 'OFF';
    $('car-race-rpm').textContent = Math.round(rpmPercent * 90);
    $('car-race-temp').textContent = temp;
    $('car-race-abs').textContent = speedInt > 5 ? 'ON' : 'OFF';
    $('car-race-tc').textContent = Math.max(1, Math.min(8, Math.round((100 - rpmPercent) / 14)));
    $('car-race-fueluse').textContent = (Math.max(0.5, speedInt / 42)).toFixed(1);
  }

  // Classic style
  if ($('car-classic-speed')) {
    $('car-classic-speed').textContent = speedInt;
    $('car-classic-unit').textContent = data.unit ?? 'MPH';
    $('car-classic-gear').textContent = gear;
    $('car-classic-engine').textContent = engine;
    $('car-classic-body').textContent = body;
    $('car-classic-belt').textContent = data.belt ? 'ON' : 'OFF';

    const maxSpeed = (data.unit ?? 'MPH') === 'MPH' ? 180 : 260;
    const speedAngle = -120 + Math.min(1, speedInt / maxSpeed) * 240;
    const rpmClassicAngle = -115 + (rpmPercent / 100) * 230;
    const fuelAngle = -70 + (fuel / 100) * 140;
    const tempAngle = -70 + Math.min(1, temp / 120) * 140;

    if ($('car-classic-speed-needle')) $('car-classic-speed-needle').style.transform = `rotate(${speedAngle}deg)`;
    if ($('car-classic-rpm-needle')) $('car-classic-rpm-needle').style.transform = `rotate(${rpmClassicAngle}deg)`;
    if ($('car-classic-fuel-needle')) $('car-classic-fuel-needle').style.transform = `rotate(${fuelAngle}deg)`;
    if ($('car-classic-temp-needle')) $('car-classic-temp-needle').style.transform = `rotate(${tempAngle}deg)`;
  }
}

function updateBike(data) {
  const mph = Number(data.speed ?? 0);
  const kmh = Math.round(mph * 1.60934);
  const rpmPercent = Math.max(0, Math.min(100, data.rpm ?? 0));
  const rpmDeg = 18 + (rpmPercent / 100) * 205;
  const lean = Number(data.lean ?? 0);
  const gear = String(data.gear ?? 'N');

  if ($('bike-speed')) $('bike-speed').textContent = Math.round(mph);
  if ($('bike-speed-secondary')) $('bike-speed-secondary').textContent = kmh;
  if ($('bike-unit-primary')) $('bike-unit-primary').textContent = 'MPH';
  if ($('bike-unit-secondary')) $('bike-unit-secondary').textContent = 'KMH';
  if ($('bike-gear')) $('bike-gear').textContent = gear;
  if ($('bike-lean')) $('bike-lean').textContent = lean;
  if ($('bike-fuel')) $('bike-fuel').textContent = data.fuel ?? 0;
  if ($('bike-temp')) $('bike-temp').textContent = data.temp ?? 0;
  if ($('bike-body')) $('bike-body').textContent = data.body ?? 0;
  if ($('bike-abs')) $('bike-abs').textContent = mph > 5 ? 'ON' : 'OFF';
  if ($('bike-tc')) $('bike-tc').textContent = Math.max(1, Math.min(8, Math.round((100 - rpmPercent) / 14)));

  document.documentElement.style.setProperty('--bike-rpm-deg', `${rpmDeg}deg`);

  const shell = document.querySelector('.bike-dash-shell');
  const gearEl = $('bike-gear');
  const lights = [...document.querySelectorAll('.bike-shiftlights .sl')];
  const activeCount = Math.round((rpmPercent / 100) * lights.length);
  const limiter = rpmPercent >= 92;
  const highRpm = rpmPercent >= 75;

  lights.forEach((light, index) => {
    light.classList.remove('active', 'flash');
    if (index < activeCount) {
      light.classList.add('active');
      if (currentSettings.bikeLimiterFlashEnabled && limiter && index >= lights.length - 3) {
        light.classList.add('flash');
      }
    }
  });

  if (shell) {
    shell.classList.toggle('limiter', Boolean(currentSettings.bikeLimiterFlashEnabled && limiter));
    shell.classList.toggle('high-rpm', highRpm);

    const tilt = currentSettings.bikeTiltEnabled
      ? Math.max(-12, Math.min(12, -lean * Number(currentSettings.bikeTiltStrength ?? 0.55)))
      : 0;

    const baseShakeStrength = highRpm ? Math.min(3.5, (rpmPercent - 75) * 0.12) : 0;
    const shakeStrength = currentSettings.bikeShakeEnabled
      ? baseShakeStrength * Number(currentSettings.bikeShakeStrength ?? 1.0)
      : 0;

    const shakeX = (Math.sin(Date.now() / 22) * shakeStrength).toFixed(2);
    const shakeY = (Math.cos(Date.now() / 27) * shakeStrength * 0.55).toFixed(2);

    shell.style.setProperty('--bike-tilt', `${tilt}deg`);
    shell.style.setProperty('--bike-shake-x', `${shakeX}px`);
    shell.style.setProperty('--bike-shake-y', `${shakeY}px`);
  }

  if (currentSettings.bikeShiftPunchEnabled && lastBikeGear !== null && lastBikeGear !== gear && gearEl) {
    gearEl.classList.remove('shift-punch');
    void gearEl.offsetWidth;
    gearEl.classList.add('shift-punch');
    if (bikePunchTimeout) clearTimeout(bikePunchTimeout);
    bikePunchTimeout = setTimeout(() => gearEl.classList.remove('shift-punch'), 220);
  }
  lastBikeGear = gear;
}

function updateAir(data) {
  const speed = data.speed ?? 0;
  const unit = data.unit ?? 'KTS';
  const altitude = data.altitude ?? 0;
  const heading = data.heading ?? 0;
  const throttle = Math.max(0, Math.min(100, data.throttle ?? 0));
  const fuel = Math.max(0, Math.min(100, data.fuel ?? 0));
  const pitch = data.pitch ?? 0;
  const roll = data.roll ?? 0;
  const vs = data.vs ?? 0;
  const power = data.power ?? throttle;
  const rpm = data.rpm ?? throttle;
  const temp = data.temp ?? Math.round(60 + power * 0.3);
  const amps = data.amps ?? 13.1;
  const volts = data.volts ?? 12;

  $('air-top-speed').textContent = speed;
  $('air-top-unit').textContent = unit;
  $('air-top-heading').textContent = heading;
  $('air-top-altitude').textContent = altitude;
  $('air-speed-main').textContent = speed;
  $('air-speed-unit').textContent = unit;
  $('air-altitude-main').textContent = altitude;
  $('air-vs').textContent = `${vs >= 0 ? '+' : ''}${vs}`;
  $('air-power').textContent = power;
  $('air-rpm').textContent = rpm;
  $('air-heading-rose').textContent = heading;
  $('air-temp').textContent = temp;
  $('air-fuel-pod').textContent = fuel;
  $('air-amps').textContent = amps;
  $('air-volts').textContent = volts;

  const attitude = document.querySelector('.pitch-ladder');
  const horizonLine = document.querySelector('.horizon-line');
  const attitudeBox = document.querySelector('.attitude-box');
  const pitchOffset = pitch * 1.5;
  const rollAngle = -roll * 0.42;

  if (attitude) attitude.style.transform = `translateY(${pitchOffset}px) rotate(${rollAngle}deg)`;
  if (horizonLine) horizonLine.style.transform = `translateY(${pitchOffset}px) rotate(${rollAngle}deg)`;
  if (attitudeBox) {
    attitudeBox.style.setProperty('--pitch-offset', `${pitchOffset}px`);
    attitudeBox.style.setProperty('--roll-angle', `${rollAngle}deg`);
  }

  const powerRing = document.querySelector('.gauge-right .gauge-ring-green');
  const rpmRing = document.querySelector('.gauge-small .gauge-ring-small');
  if (powerRing) powerRing.style.setProperty('--power-angle', `${220 + (power / 100) * 260}deg`);
  if (rpmRing) rpmRing.style.setProperty('--rpm-angle', `${220 + (rpm / 100) * 260}deg`);

  const pods = document.querySelectorAll('.data-pod');
  pods.forEach((pod) => pod.classList.remove('live', 'warn', 'danger'));

  const tempPod = $('air-temp').closest('.data-pod');
  const fuelPod = $('air-fuel-pod').closest('.data-pod');
  const ampsPod = $('air-amps').closest('.data-pod');
  const voltsPod = $('air-volts').closest('.data-pod');

  [tempPod, fuelPod, ampsPod, voltsPod].forEach((pod) => pod && pod.classList.add('live'));
  if (temp >= 92) tempPod?.classList.add('warn');
  if (temp >= 108) tempPod?.classList.add('danger');
  if (fuel <= 35) fuelPod?.classList.add('warn');
  if (fuel <= 15) fuelPod?.classList.add('danger');
  if (volts < 11.5) voltsPod?.classList.add('warn');
  if (amps < 11.8) ampsPod?.classList.add('warn');
}

function applySettings(settings = {}) {
  currentSettings = { ...currentSettings, ...settings };
  const rootStyle = document.documentElement.style;

  rootStyle.setProperty('--global-scale', currentSettings.globalScale);
  rootStyle.setProperty('--global-x', `${currentSettings.globalX}px`);
  rootStyle.setProperty('--global-y', `${currentSettings.globalY}px`);
  rootStyle.setProperty('--global-opacity', currentSettings.globalOpacity);
  rootStyle.setProperty('--car-scale', currentSettings.carScale);
  rootStyle.setProperty('--bike-scale', currentSettings.bikeScale);
  rootStyle.setProperty('--air-scale', currentSettings.airScale);
  rootStyle.setProperty('--glow-multiplier', currentSettings.glow);
  rootStyle.setProperty('--car-color', currentSettings.carColor);
  rootStyle.setProperty('--bike-color', currentSettings.bikeColor);
  rootStyle.setProperty('--air-color', currentSettings.airColor);

  ['digital', 'classic', 'race'].forEach((style) => {
    const el = document.getElementById(`car-style-${style}`);
    if (el) el.classList.toggle('hidden', currentSettings.carStyle !== style);
  });

  syncAdminInputs();
}

function syncAdminInputs() {
  const ids = [
    'globalScale','globalX','globalY','globalOpacity',
    'carScale','bikeScale','airScale','glow',
    'carColor','bikeColor','airColor',
    'bikeTiltEnabled','bikeLimiterFlashEnabled','bikeShiftPunchEnabled','bikeShakeEnabled',
    'bikeTiltStrength','bikeShakeStrength',
    'carStyle','bikeStyle','airStyle'
  ];
  ids.forEach((id) => {
    const el = $(id);
    if (!el || currentSettings[id] === undefined) return;
    if (el.type === 'checkbox') el.checked = Boolean(currentSettings[id]);
    else el.value = currentSettings[id];
    const label = $(`${id}Value`);
    if (label) label.textContent = currentSettings[id];
  });
}

function collectAdminSettings() {
  return {
    globalScale: parseFloat($('globalScale').value),
    globalX: parseInt($('globalX').value, 10),
    globalY: parseInt($('globalY').value, 10),
    globalOpacity: parseFloat($('globalOpacity').value),
    carScale: parseFloat($('carScale').value),
    bikeScale: parseFloat($('bikeScale').value),
    airScale: parseFloat($('airScale').value),
    glow: parseFloat($('glow').value),
    carColor: $('carColor').value,
    bikeColor: $('bikeColor').value,
    airColor: $('airColor').value,
    bikeTiltEnabled: $('bikeTiltEnabled').checked,
    bikeLimiterFlashEnabled: $('bikeLimiterFlashEnabled').checked,
    bikeShiftPunchEnabled: $('bikeShiftPunchEnabled').checked,
    bikeShakeEnabled: $('bikeShakeEnabled').checked,
    bikeTiltStrength: parseFloat($('bikeTiltStrength').value),
    bikeShakeStrength: parseFloat($('bikeShakeStrength').value),
    carStyle: $('carStyle').value,
    bikeStyle: $('bikeStyle').value,
    airStyle: $('airStyle').value
  };
}

function isAdminOpen() {
  return !adminPanel.classList.contains('hidden');
}

function openAdmin(settings) {
  if (settings) applySettings(settings);
  adminPanel.classList.remove('hidden');
  syncAdminInputs();
}

function closeAdmin() {
  adminPanel.classList.add('hidden');
  fetch(`https://${GetParentResourceName()}/closeAdmin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  }).catch(() => {});
}

window.addEventListener('message', (event) => {
  const message = event.data;
  if (!message || !message.action) return;

  if (message.action === 'hide') {
    setHidden();
    return;
  }

  if (message.action === 'applySettings') {
    applySettings(message.settings || {});
    return;
  }

  if (message.action === 'toggleAdmin') {
    if (message.open) openAdmin(message.settings || currentSettings);
    else closeAdmin();
    return;
  }

  if (message.action === 'show') {
    if (message.settings && !isAdminOpen()) applySettings(message.settings);
    if (message.hudType === 'car') {
      setVisible(carHud);
      updateCar(message.data || {});
    } else if (message.hudType === 'bike') {
      setVisible(bikeHud);
      updateBike(message.data || {});
    } else if (message.hudType === 'air') {
      setVisible(airHud);
      updateAir(message.data || {});
    }
  }
});

[
  'globalScale','globalX','globalY','globalOpacity',
  'carScale','bikeScale','airScale','glow',
  'carColor','bikeColor','airColor',
  'bikeTiltEnabled','bikeLimiterFlashEnabled','bikeShiftPunchEnabled','bikeShakeEnabled',
  'bikeTiltStrength','bikeShakeStrength','carStyle','bikeStyle','airStyle'
].forEach((id) => {
  const el = $(id);
  if (!el) return;
  const ev = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
  el.addEventListener(ev, () => applySettings(collectAdminSettings()));
});

$('save-admin').addEventListener('click', () => {
  const settings = collectAdminSettings();
  applySettings(settings);
  fetch(`https://${GetParentResourceName()}/saveSettings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings)
  }).catch(() => {});
});

$('reset-admin').addEventListener('click', () => {
  applySettings(DEFAULT_SETTINGS);
  fetch(`https://${GetParentResourceName()}/resetSettings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  }).catch(() => {});
});

$('close-admin').addEventListener('click', closeAdmin);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !adminPanel.classList.contains('hidden')) closeAdmin();
});

buildCarRPM();
buildBikeRPM();
applySettings(DEFAULT_SETTINGS);
