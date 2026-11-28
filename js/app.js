/* Alumnos de Alba · web del curso
   Contenido: carpeta contenido/ (Markdown) y datos/sitio.json.
   Rutas: #inicio, #temario, #clase-N, #audiciones, #saber-mas, #ficha-<slug>, #glosario, #fechas */
{
const vista = document.getElementById('vista');
const cache = {};
let DATOS = null;

const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const COLORES = { lenguaje:'var(--c-lenguaje)', saxo:'var(--c-saxo)', examen:'var(--c-examen)', concierto:'var(--c-concierto)', actividad:'var(--c-actividad)', sinclase:'var(--c-sinclase)' };
const NOMBRE_TIPO = { examen:'Examen o prueba', concierto:'Concierto o audición en nuestra escuela', actividad:'Actividad de la escuela', sinclase:'Sin clase' };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sinMd = s => s.replace(/[*_]/g, '').trim();
const norm = s => sinMd(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[«»"]/g, '').trim();
const md = t => marked.parse(t, { mangle:false, headerIds:false });

async function texto(ruta){
  if (!cache[ruta]) cache[ruta] = fetch(ruta).then(r => { if (!r.ok) throw new Error(ruta); return r.text(); });
  return cache[ruta];
}

/* ---------- Fechas ---------- */
const F = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const clave = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const mismoDia = (a,b) => clave(a) === clave(b);
const fechaLarga = d => `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;

function senaladosDe(d){
  const k = clave(d);
  return DATOS.diasSenalados.filter(s => k >= s.desde && k <= (s.hasta || s.desde));
}
const sinClase = d => senaladosDe(d).some(s => s.tipo === 'sinclase');

function clasesDe(d){
  const k = clave(d);
  return DATOS.curso.clases.filter(c => d.getDay() === c.diaSemana && k >= c.desde && k <= c.hasta && !sinClase(d));
}

let numeroLenguaje = null;
function numerosLenguaje(){
  if (numeroLenguaje) return numeroLenguaje;
  numeroLenguaje = {};
  const c = DATOS.curso.clases.find(x => x.tipo === 'lenguaje');
  let d = F(c.desde), n = 0;
  while (clave(d) <= c.hasta){
    if (!sinClase(d)) numeroLenguaje[clave(d)] = ++n;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7);
  }
  return numeroLenguaje;
}

function proximaClase(ahora = new Date()){
  let d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const fin = F(DATOS.curso.fin);
  while (d <= fin){
    for (const c of clasesDe(d)){
      const [h,m] = c.horaFin.split(':').map(Number);
      const termina = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
      if (termina > ahora) return { dia:d, clase:c };
    }
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  }
  return null;
}

/* ---------- Temario y otros Markdown por secciones ---------- */
function secciones(t){
  return t.split(/^## /m).slice(1).map(s => {
    const i = s.indexOf('\n');
    return { titulo: s.slice(0, i).trim(), cuerpo: s.slice(i + 1).trim() };
  });
}
async function temario(){
  const t = await texto('contenido/temario.md');
  return secciones(t).map(s => {
    const m = s.titulo.match(/Clase (\d+)\s*·\s*(.+)/);
    const tarea = (s.cuerpo.match(/^- \*\*Tarea:\*\*\s*(.+)$/m) || [])[1] || '';
    return { n: m ? +m[1] : 0, fecha: m ? m[2] : '', titulo: s.titulo, cuerpo: s.cuerpo, tarea };
  });
}

/* ---------- Fichas: título y enlaces ---------- */
async function titulosFichas(){
  const out = {};
  await Promise.all(DATOS.fichas.map(async f => {
    const t = await texto(`contenido/para-saber-mas/${f.slug}.md`);
    f.titulo = sinMd((t.match(/^# (.+)$/m) || [,f.slug])[1]);
    out[norm(f.titulo)] = f.slug;
  }));
  return out;
}
function enlazarReferencias(html, mapa){
  const enlace = nombre => { const s = mapa[norm(nombre)]; return s ? `<a href="#ficha-${s}">${nombre}</a>` : nombre; };
  html = html.replace(/(<strong>Para saber más:<\/strong>\s*)([^<]+?)(\.?)(?=<\/li>)/g, (t, a, b, c) => a + enlace(b.trim()) + c);
  html = html.replace(/(Más en: )([^·<]+?)(?=\s*(?:·|<|$))/g, (t, a, b) => a + enlace(b.trim()));
  return html.replace(/\b([Cc]lases?) (\d+(?:(?:, | y | a )\d+)*)/g, (t, p, nums) => p + ' ' + nums.replace(/\d+/g, n => `<a href="#clase-${n}">${n}</a>`));
}

/* ---------- Iconos ---------- */
const ICON = {
  temario:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  audiciones:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/></svg>',
  'saber-mas':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
  glosario:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z"/><path d="M4 19a2 2 0 0 1 2-2h13v4H6a2 2 0 0 1-2-2zM9 7h6M9 11h4"/></svg>',
  fechas:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.5" fill="currentColor"/></svg>'
};

/* Pentagrama decorativo (hueco para la ilustración de Alba).
   Cuando esté lista: sustituir el contenido de .ilustracion por <img src="img/ilustracion.png" alt="…">. */
function pentagrama(){
  const lineas = [0,1,2,3,4].map(i => `<line x1="0" x2="400" y1="${110+i*18}" y2="${110+i*18}" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`).join('');
  const notas = [[70,182,0],[120,164,1],[170,146,0],[220,128,1],[270,155,0],[320,119,1],[360,137,0]]
    .map(([x,y,r]) => `<g transform="translate(${x} ${y})"><ellipse rx="11" ry="8" transform="rotate(-20)" fill="${r ? '#ff5a52' : '#fff'}"/><line x1="10" y1="-2" x2="10" y2="-52" stroke="${r ? '#ff5a52' : '#fff'}" stroke-width="3"/></g>`).join('');
  return `<svg viewBox="0 0 400 300" role="img" aria-label="Pentagrama con notas">
    ${lineas}
    <path d="M30 240c0-60 18-120 34-150 10-18 26-12 22 8-6 30-40 52-44 84-3 26 20 40 40 30 18-9 16-36-4-38-20-2-28 22-12 30" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" transform="translate(-6 -30)"/>
    ${notas}
    ${[0,1,2,3,4,5,6].map(i => `<path transform="translate(${250+(i%4)*30+(i>3?15:0)} ${40+(i>3?26:0)}) scale(.9)" d="M0-9l2.6 5.6 6.2.7-4.6 4.2 1.2 6.1L0 4.6-5.4 7.6l1.2-6.1-4.6-4.2 6.2-.7z" fill="#ff5a52"/>`).join('')}
  </svg>`;
}

/* ---------- Vistas ---------- */
async function vInicio(){
  const tem = await temario();
  const p = proximaClase();
  let tarjeta;
  if (!p){
    tarjeta = `<div class="tarjeta-proxima"><div><p class="tit">El curso ha terminado. ¡Buen verano!</p></div></div>`;
  } else {
    const { dia, clase } = p;
    const hoy = mismoDia(dia, new Date());
    const n = clase.tipo === 'lenguaje' ? numerosLenguaje()[clave(dia)] : null;
    const avisos = senaladosDe(dia).filter(s => s.tipo !== 'sinclase');
    const ultima = tem[0];
    tarjeta = `<div class="tarjeta-proxima">
      <div class="dia ${clase.tipo}"><span class="ds">${hoy ? 'hoy' : DIAS[dia.getDay()]}</span><span class="dn">${dia.getDate()}</span><span class="dm">${MESES[dia.getMonth()]}</span></div>
      <p class="et">${hoy ? 'Hoy hay clase' : 'Próxima clase'}</p>
      <p class="tit">${esc(clase.nombre)}${n ? ` · Clase ${n}` : ''} · ${clase.hora}–${clase.horaFin}</p>
      <div class="extra">
        ${avisos.map(a => `<p class="aviso-dia" style="color:${COLORES[a.tipo]}">${esc(a.titulo)}</p>`).join(' ')}
        <p class="falta">¿No puedes venir? <a href="${esc(DATOS.enlaces.faltas)}" target="_blank" rel="noopener">Justifica la falta en el formulario de la escuela</a></p>
        ${clase.tipo === 'lenguaje' && ultima?.tarea ? `<p style="margin:.4em 0 0">Tarea pendiente: ${esc(sinMd(ultima.tarea).replace(/^⭐\s*/, '').replace(/\.$/, ''))} · <a href="#clase-${ultima.n}">ver clase ${ultima.n}</a></p>` : ''}
      </div>
    </div>`;
  }
  const bloques = [
    ['temario','Temario semanal','Lo que hemos visto en cada clase de lenguaje musical, semana a semana.'],
    ['audiciones','Audiciones y canciones','Las obras que escuchamos en clase, en qué fijarse y dónde oírlas.'],
    ['saber-mas','Para saber más','Ampliaciones de los temas de clase y algunas curiosidades. Incluye el rincón del saxo.'],
    ['glosario','Glosario','Las palabras del curso explicadas en sencillo.'],
    ['fechas','Fechas y avisos','Calendario de clases, exámenes, festivos y actividades de la escuela.']
  ];
  return `<section class="portada">
      <div class="portada-in">
        <div>
          <h1>Martes de música en la MVM</h1>
          <p class="sub">Lenguaje musical · Escuela Municipal de Música Manuel Vázquez Montalbán · Curso 2026-2027</p>
          <p class="bienvenida">Saxos, clarinetes, flautas, acordeones y voces: somos un grupo de amantes de la música que comparte cada semana un rato para aprender juntos. Esta es nuestra libreta común, para repasar las clases y no perdernos ninguna fecha.</p>
        </div>
        <figure class="ilustracion"><picture><source srcset="img/portada.webp" type="image/webp"><img src="img/portada.jpg" width="1600" height="1132" alt="Balcón tocado, pintura de Diego Dedablio: un grupo de músicos con guitarra, piano, teclado, panderetas y una cantante"></picture><figcaption><i>Balcón tocado</i> (2024) · Diego Dedablio</figcaption></figure>
      </div>
    </section>
    <div class="proxima">${tarjeta}</div>
    <div class="contenedor">
      <h2>Qué hay en la web</h2>
      <div class="bloques">${bloques.map(([id,t,d]) => `<a class="bloque" href="#${id}">${ICON[id]}<strong>${t}</strong><span>${d}</span></a>`).join('')}</div>
      <h2>Novedades</h2>
      <ul class="novedades">${DATOS.novedades.map(n => `<li><time datetime="${esc(n.fecha)}">${F(n.fecha).getDate()} de ${MESES[F(n.fecha).getMonth()]}</time><span>${esc(n.texto)}${n.enlace && n.enlace !== 'inicio' ? ` <a href="#${esc(n.enlace)}">Ver</a>` : ''}</span></li>`).join('')}</ul>
    </div>`;
}

async function vTemario(n){
  const tem = await temario();
  const mapa = await titulosFichas();
  const sel = tem.find(c => c.n === n) || tem[0];
  const i = tem.indexOf(sel);
  const corto = f => f.replace(/^\w+ /, '').replace(/ de (\d{4})$/, '').replace(/ de /, ' ');
  return `<div class="contenedor">
    <h1>Temario semanal</h1>
    <p class="intro">Lo que hemos trabajado en cada clase de lenguaje musical. Fuente: los resúmenes semanales de Alba en Aula Virtual.</p>
    <nav class="semanas" aria-label="Clases">${tem.map(c => `<a class="semana" href="#clase-${c.n}" ${c === sel ? 'aria-current="true"' : ''}><b>Clase ${c.n}</b><small>${esc(corto(c.fecha))}</small></a>`).join('')}</nav>
    <article class="ficha md lectura">
      <h2>${esc(sel.titulo)}</h2>
      ${enlazarReferencias(md(sel.cuerpo), mapa)}
    </article>
    <div class="paso lectura">
      ${tem[i+1] ? `<a class="boton" href="#clase-${tem[i+1].n}">← Clase ${tem[i+1].n}</a>` : '<span></span>'}
      ${tem[i-1] ? `<a class="boton" href="#clase-${tem[i-1].n}">Clase ${tem[i-1].n} →</a>` : ''}
    </div>
  </div>`;
}

async function vAudiciones(){
  const t = await texto('contenido/audiciones.md');
  const mapa = await titulosFichas();
  return `<div class="contenedor">
    <h1>Audiciones y canciones</h1>
    <p class="intro">Las obras y canciones que hemos trabajado en clase: qué son, en qué fijarse al escucharlas y dónde oírlas.</p>
    <div class="rejilla">${secciones(t).map(s => `<article class="obra md"><h2>${md(s.titulo).replace(/<\/?p>/g, '')}</h2>${enlazarReferencias(md(s.cuerpo), mapa)}</article>`).join('')}</div>
  </div>`;
}

const AVISO_FICHAS = 'Estos apuntes son ampliaciones personales de Ignacio, no forman parte del temario oficial ni están revisados por Alba: la referencia del curso es siempre lo que se explica en clase. Si ves algún error, avísame.';

async function vSaberMas(){
  await titulosFichas();
  const temas = [...new Set(DATOS.fichas.filter(f => f.tema !== 'Rincón del saxo').map(f => f.tema))];
  const tarjeta = f => `<a class="tarjeta-ficha" href="#ficha-${f.slug}"><span class="etiqueta">${esc(f.origen)}</span><strong>${esc(f.titulo)}</strong><span>${esc(f.resumen)}</span></a>`;
  const saxo = DATOS.fichas.filter(f => f.tema === 'Rincón del saxo' || f.saxo);
  return `<div class="contenedor">
    <h1>Para saber más</h1>
    <p class="intro">Temas de clase contados con más calma y algunas curiosidades.</p>
    <p class="nota">${AVISO_FICHAS}</p>
    ${temas.map(t => `<section class="tema"><h2>${esc(t)}</h2><div class="rejilla">${DATOS.fichas.filter(f => f.tema === t).map(tarjeta).join('')}</div></section>`).join('')}
    <section class="rincon"><h2>Rincón del saxo</h2><p>Un guiño para los cuatro saxofonistas del grupo.</p><div class="rejilla">${saxo.map(tarjeta).join('')}</div></section>
  </div>`;
}

async function vFicha(slug){
  const f = DATOS.fichas.find(x => x.slug === slug);
  if (!f) return vNoEncontrada();
  const mapa = await titulosFichas();
  let t = await texto(`contenido/para-saber-mas/${slug}.md`);
  let html = md(t).replace(/src="img\//g, 'src="contenido/para-saber-mas/img/')
    .replace(/<table>/g, '<div class="tabla"><table>').replace(/<\/table>/g, '</table></div>');
  return `<div class="contenedor"><p><a class="boton" href="#saber-mas">← Para saber más</a></p><article class="md lectura">${enlazarReferencias(html, mapa)}</article><p><a class="boton" href="#saber-mas">← Volver a todas las fichas</a></p></div>`;
}

async function vGlosario(){
  const t = await texto('contenido/glosario.md');
  const mapa = await titulosFichas();
  const letras = secciones(t).filter(s => s.titulo.length === 1);
  const cuerpo = letras.map(s => {
    const items = s.cuerpo.split('\n').filter(l => l.startsWith('- ')).map(l => {
      const m = l.match(/^- \*\*(.+?)\*\*\s*(.*?)(?:\s\*([^*]*)\*\s*)?$/);
      if (!m) return '';
      const [, termino, def, ref] = m;
      const html = enlazarReferencias(md(def).replace(/<\/?p>/g, ''), mapa);
      const refHtml = ref ? enlazarReferencias(esc(ref.replace(/\.$/, '')), mapa) : '';
      return `<div class="termino" data-t="${esc(norm(termino + ' ' + def))}"><dt>${esc(termino.replace(/\.$/, ''))}</dt><dd>${html}${refHtml ? `<span class="ref">${refHtml}</span>` : ''}</dd></div>`;
    }).join('');
    return `<section data-letra="${s.titulo}"><h2 class="letra-tit" id="letra-${s.titulo}">${s.titulo}</h2><dl>${items}</dl></section>`;
  }).join('');
  return `<div class="contenedor lectura">
    <h1>Glosario</h1>
    <p class="intro">Las palabras que van saliendo en clase, explicadas en sencillo.</p>
    <p class="nota"><strong>¿Tienes dudas?</strong> Apúntalas y llévalas a la próxima clase: Alba las resuelve allí.</p>
    <label for="buscar" class="intro" style="display:block;margin-bottom:6px">Buscar una palabra</label>
    <input id="buscar" class="buscador" type="search" placeholder="Por ejemplo: síncopa" autocomplete="off">
    <nav class="letras" aria-label="Letras">${letras.map(s => `<a href="#glosario" data-ir="letra-${s.titulo}">${s.titulo}</a>`).join('')}</nav>
    <div id="terminos">${cuerpo}</div>
    <p class="vacia" id="sin-resultados" hidden>No hay ninguna palabra con ese texto.</p>
  </div>`;
}

let mesVisto = null;
function vFechas(){
  const hoy = new Date();
  const ini = F(DATOS.curso.inicio), fin = F(DATOS.curso.fin);
  if (!mesVisto){
    mesVisto = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    if (mesVisto < ini) mesVisto = new Date(ini.getFullYear(), ini.getMonth(), 1);
    if (mesVisto > fin) mesVisto = new Date(fin.getFullYear(), fin.getMonth(), 1);
  }
  return `<div class="contenedor">
    <h1>Fechas y avisos</h1>
    <div class="leyenda-tipos">
      <span><i class="punto" style="background:var(--c-lenguaje)"></i>Lenguaje musical · martes 19:30–21:30</span>
      <span><i class="punto" style="background:var(--c-saxo)"></i>Saxofón · jueves 20:30–21:30</span>
      ${['examen','concierto','actividad','sinclase'].map(t => `<span><i class="punto" style="background:${COLORES[t]}"></i>${NOMBRE_TIPO[t]}</span>`).join('')}
    </div>
    <div id="calendario"></div>
    <p class="nota">Las fechas oficiales son las de la escuela y Aula Virtual. Si algo no coincide, manda lo que diga la escuela.</p>
    <p><a id="agenda-escuelas" href="#">Agenda de conciertos de las Escuelas Municipales de Música</a></p>
  </div>`;
}

function pintarCalendario(){
  const caja = document.getElementById('calendario');
  if (!caja) return;
  const y = mesVisto.getFullYear(), m = mesVisto.getMonth();
  const ini = F(DATOS.curso.inicio), fin = F(DATOS.curso.fin);
  const primero = new Date(y, m, 1), ultimo = new Date(y, m + 1, 0);
  const hueco = (primero.getDay() + 6) % 7;
  const nums = numerosLenguaje();
  const temas = cache._temario || [];
  const hoy = new Date();
  let celdas = '';
  for (let i = 0; i < hueco; i++) celdas += '<div class="dia-cal fuera"></div>';
  for (let dd = 1; dd <= ultimo.getDate(); dd++){
    const d = new Date(y, m, dd);
    const sen = senaladosDe(d);
    const sc = sen.some(s => s.tipo === 'sinclase');
    const marca = sen.find(s => s.tipo !== 'sinclase');
    const cls = clasesDe(d);
    const n = nums[clave(d)];
    const conFicha = n && temas.some(t => t.n === n);
    const etiqueta = `${dd} de ${MESES[m]}${cls.map(c => ', ' + c.nombre).join('')}${sen.map(s => ', ' + s.titulo).join('')}`;
    const dentro = `<span class="num ${marca ? marca.tipo : ''}">${dd}</span>${cls.map(c => `<span class="chip ${c.tipo}">${c.tipo === 'lenguaje' ? 'Lenguaje' : 'Saxo'}</span>`).join('')}`;
    const clases = `dia-cal${sc ? ' sinclase' : ''}${mismoDia(d, hoy) ? ' hoy' : ''}`;
    celdas += conFicha
      ? `<a class="${clases}" href="#clase-${n}" aria-label="${esc(etiqueta)}, ver clase ${n}">${dentro}</a>`
      : `<div class="${clases}" aria-label="${esc(etiqueta)}">${dentro}</div>`;
  }
  const desdeMes = clave(primero), hastaMes = clave(ultimo);
  const delMes = DATOS.diasSenalados.filter(s => s.desde <= hastaMes && (s.hasta || s.desde) >= desdeMes);
  const rango = s => {
    const a = F(s.desde), b = s.hasta ? F(s.hasta) : null;
    if (!b) return fechaLarga(a).replace(/^\w/, c => c.toUpperCase());
    return a.getMonth() === b.getMonth() ? `Del ${a.getDate()} al ${b.getDate()} de ${MESES[b.getMonth()]}` : `Del ${a.getDate()} de ${MESES[a.getMonth()]} al ${b.getDate()} de ${MESES[b.getMonth()]}`;
  };
  const puedeAtras = new Date(y, m - 1, 1) >= new Date(ini.getFullYear(), ini.getMonth(), 1);
  const puedeAdelante = new Date(y, m + 1, 1) <= new Date(fin.getFullYear(), fin.getMonth(), 1);
  caja.innerHTML = `<div class="cal-cab">
      <button type="button" id="mes-ant" aria-label="Mes anterior" ${puedeAtras ? '' : 'disabled'}>‹</button>
      <h2>${MESES[m]} ${y}</h2>
      <button type="button" id="mes-sig" aria-label="Mes siguiente" ${puedeAdelante ? '' : 'disabled'}>›</button>
    </div>
    <div class="cal">${['L','M','X','J','V','S','D'].map(x => `<div class="ds">${x}</div>`).join('')}${celdas}</div>
    <h3>Este mes</h3>
    ${delMes.length ? `<ul class="leyenda">${delMes.map(s => `<li><i class="punto" style="background:${COLORES[s.tipo]}"></i><div><b>${rango(s)} · ${esc(s.titulo)}</b>${esc(s.detalle || '')}${s.enlace ? ` <a href="#${esc(s.enlace)}">Más información</a>` : ''}</div></li>`).join('')}</ul>` : '<p class="vacia">No hay días señalados este mes.</p>'}`;
  document.getElementById('mes-ant').onclick = () => { mesVisto = new Date(y, m - 1, 1); pintarCalendario(); };
  document.getElementById('mes-sig').onclick = () => { mesVisto = new Date(y, m + 1, 1); pintarCalendario(); };
}

function vNoEncontrada(){
  return `<div class="contenedor"><h1>Página no encontrada</h1><p><a class="boton" href="#inicio">Ir a la portada</a></p></div>`;
}

/* ---------- Router ---------- */
async function mostrar(){
  const h = (location.hash || '#inicio').slice(1);
  let html, sec = h;
  try {
    if (h === 'inicio' || h === '') { html = await vInicio(); sec = ''; }
    else if (h === 'temario') html = await vTemario();
    else if (/^clase-\d+$/.test(h)) { html = await vTemario(+h.slice(6)); sec = 'temario'; }
    else if (h === 'audiciones') html = await vAudiciones();
    else if (h === 'saber-mas') html = await vSaberMas();
    else if (h.startsWith('ficha-')) { html = await vFicha(h.slice(6)); sec = 'saber-mas'; }
    else if (h === 'glosario') html = await vGlosario();
    else if (h === 'fechas') { cache._temario = await temario(); html = vFechas(); }
    else html = vNoEncontrada();
  } catch (e) {
    html = `<div class="contenedor"><h1>No se ha podido cargar</h1><p>Prueba a recargar la página.</p></div>`;
    console.error(e);
  }
  vista.innerHTML = html;
  document.querySelectorAll('.menu a').forEach(a => { if (a.dataset.sec === sec) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  const activo = document.querySelector('.menu a[aria-current=page]');
  if (activo) { const m = activo.parentElement; m.scrollLeft = activo.offsetLeft - (m.clientWidth - activo.clientWidth) / 2; }
  const titulos = { '':'', temario:'Temario', audiciones:'Audiciones', 'saber-mas':'Para saber más', glosario:'Glosario', fechas:'Fechas' };
  document.title = (titulos[sec] ? titulos[sec] + ' · ' : '') + 'Alumnos de Alba';
  enlacesEscuelas();
  if (h === 'fechas') pintarCalendario();
  if (h === 'glosario') prepararGlosario();
  window.scrollTo(0, 0);
}

function enlacesEscuelas(){
  const f = document.getElementById('enlace-faltas'); if (f) { f.href = DATOS.enlaces.faltas; f.rel = 'noopener'; f.target = '_blank'; }
  for (const id of ['enlace-escuelas','agenda-escuelas']){
    const a = document.getElementById(id);
    if (a) { a.href = DATOS.enlaces.escuelas; a.rel = 'noopener'; a.target = '_blank'; }
  }
}

function prepararGlosario(){
  const input = document.getElementById('buscar');
  const vacio = document.getElementById('sin-resultados');
  input.addEventListener('input', () => {
    const q = norm(input.value);
    let total = 0;
    document.querySelectorAll('#terminos section').forEach(sec => {
      let vis = 0;
      sec.querySelectorAll('.termino').forEach(t => { const ok = !q || t.dataset.t.includes(q); t.hidden = !ok; vis += ok; });
      sec.hidden = !vis; total += vis;
    });
    vacio.hidden = total > 0;
  });
  document.querySelectorAll('.letras a').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    document.getElementById(a.dataset.ir)?.scrollIntoView({ behavior:'smooth' });
  }));
}

fetch('datos/sitio.json').then(r => r.json()).then(d => {
  DATOS = d;
  window.addEventListener('hashchange', mostrar);
  mostrar();
}).catch(e => {
  vista.innerHTML = '<div class="contenedor"><h1>No se ha podido cargar</h1><p>Prueba a recargar la página.</p></div>';
  console.error(e);
});
}
