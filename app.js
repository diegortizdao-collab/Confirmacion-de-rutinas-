(function(){
  const root = document.getElementById('rcApp');
  const LOGO_SRC = 'assets/logo.png';
  const SPE_LOGO_SRC = 'assets/spe-logo.png';

  // ── Configuración del backend (Cloudflare Worker + Neon) ───────────────
  // Reemplazá esta URL por la de TU Worker, la que copiaste desde el
  // dashboard de Cloudflare (Overview → URL del Worker).
  const API_URL = 'https://confirmacion-de-rutinas-api.diegortizdao.workers.dev';
  const TABLE = 'confirmaciones';

  // ── Configuración de las 8 rutinas ─────────────────────────────────────
  // tipo: 'checklist' (Sí/No por ítem) | 'puntaje' (0..max por ítem)
  // ⚠ ASAKAI: la planilla original mezcla encabezado Sí/No con categorías y
  // un "Puntaje 20" — no se pudieron leer los máximos por ítem del archivo.
  // Quedó armada como checklist (interina). Para pasarla a puntaje, solo
  // hay que cambiar tipo:'puntaje' y agregar max a cada ítem de este objeto.
  const RUTINAS = {
    CDP: {
      codigo: 'FR-MCO-008', rev: '01', nombre: 'Confirmación de Procesos (CDP)', tipo: 'checklist',
      color: { bg: '#DCEEFB', ink: '#1B5A8A' },
      rolEvaluador: 'Líder', rolEvaluado: 'Operador', pideOperacion: true, pideTurno: true,
      categorias: [
        { nombre: 'Documento', items: [
          'Tiene HTE - Hoja de Trabajo Estándar',
        ]},
        { nombre: 'En el Puesto de Trabajo', items: [
          'Utiliza los EPP - Elementos de Protección Personal',
          'Realiza los pasos en el orden que indica la HTE',
          'Realiza los pasos sin interferencias o retrasos',
          'Los tiempos documentados coinciden con el proceso',
          'El trabajo se realiza sin mudas (reproceso o retrabajo, desplazamiento, sobre stock, esperas, etc)',
          'Cumple con los puntos claves de seguridad',
          'El trabajo se realiza sin movimientos bruscos o apuros',
          'Los caminos están libres y son del ancho adecuado',
          'Está demarcada la posición del operador en el piso',
          'El trabajo se realiza sin posibilidad de golpes, tropiezos y caídas',
          'El trabajo se realiza sin levantar pesos inadecuados y sin estirar los brazos con peso excesivo',
          'Las maquinarias están en condiciones',
          'Las protecciones de máquinas están en condiciones',
          'El estado general del puesto y las 5S se encuentra óptimo para realizar el trabajo',
        ]},
        { nombre: 'Calidad', items: [
          'Efectúa los chequeos de calidad correspondientes',
          'El proceso favorece la no generación de daños de la pieza',
          'Se respetan los puntos clave de calidad',
          'Es óptimo el estado de dispositivos y herramientas',
          'Las herramientas se controlan periódicamente',
        ]},
      ],
    },
    CDR_CDP: {
      codigo: 'FR-MCO-009', rev: '00', nombre: 'CDR de CDP', tipo: 'puntaje',
      color: { bg: '#DFF5EC', ink: '#1B7A5C' },
      rolEvaluador: 'Observador', rolEvaluado: 'Líder',
      categorias: [
        { nombre: 'Diseño', items: [
          { t: 'Utiliza la planilla estándar correspondiente de la CDR', max: 1 },
          { t: 'Tiene planificada la frecuencia para realizar la CDR', max: 1 },
        ]},
        { nombre: 'Calidad de la ejecución', items: [
          { t: 'El líder se prepara para la CDP entendiendo la tarea, seguridad y controles', max: 1 },
          { t: 'El líder destaca los puntos clave del proceso', max: 2 },
          { t: 'El líder da importancia a las 5S', max: 2 },
          { t: 'Realiza la CDR sin interrumpir o comentar durante la ejecución', max: 2 },
          { t: 'El líder comunica los comportamientos positivos observados', max: 1 },
          { t: 'Para el feedback utiliza el modelo SICA (Situación - Impacto - Causa - Acción)', max: 2 },
          { t: 'El líder utiliza la CDP de acuerdo a las necesidades del sector', max: 1 },
          { t: 'Se acuerdan las acciones de mejora con el equipo', max: 1 },
        ]},
        { nombre: 'Efectividad', items: [
          { t: 'El líder vincula las oportunidades para el desarrollo de la persona o mejorar un KPI', max: 1 },
          { t: 'El líder se compromete de manera positiva y constructiva', max: 1 },
          { t: 'Se registran las acciones', max: 2 },
          { t: 'Hay evidencia de mejoras', max: 2 },
        ]},
      ],
    },
    CDR_5MIN: {
      codigo: 'FR-MCO-011', rev: '00', nombre: "CDR de Reunión de 5'", tipo: 'puntaje',
      color: { bg: '#FDF2D8', ink: '#9A6B0C' },
      rolEvaluador: 'Observador', rolEvaluado: 'Líder',
      categorias: [
        { nombre: 'Diseño', items: [
          { t: 'Los KPIs y acciones están actualizadas', max: 1 },
          { t: 'El tablero explica los desvíos de los KPIs y acciones correctivas', max: 1 },
          { t: 'Las acciones registradas están bien definidas (acción, responsable y fechas de entrega)', max: 1 },
          { t: 'Se utilizan los KPIs como guía en la conversación', max: 1 },
          { t: 'El líder está presente al menos cinco minutos antes para prepararse', max: 1 },
          { t: 'Se conversa sobre los recursos necesarios para lograr los objetivos del día', max: 1 },
        ]},
        { nombre: 'Calidad de la ejecución', items: [
          { t: 'Los KPIs se presentan correctamente siguiendo los pilares seguridad, calidad, productividad y RRHH', max: 2 },
          { t: 'Se discute acerca de las brechas y se acuerdan acciones', max: 2 },
          { t: 'Se revisan todas las acciones y comprueba que están dentro de los plazos establecidos', max: 1 },
          { t: 'Las acciones atrasadas se manejan de manera efectiva y oportuna', max: 1 },
          { t: 'Se entrega reconocimiento positivo en relación a los logros en desempeño y compromiso del Equipo', max: 1 },
        ]},
        { nombre: 'Efectividad', items: [
          { t: 'En la reunión se destacan los problemas claves e importantes', max: 2 },
          { t: 'Se escalan al tablero del coordinador los problemas que necesitan ser tratados a otro nivel', max: 1 },
          { t: 'Es notorio el alto nivel de aportes por parte del equipo', max: 2 },
          { t: 'La reunión promueve la observación en genba del líder para evaluar cualquier desviación', max: 1 },
          { t: 'El líder demuestra tener una buena influencia de liderazgo', max: 1 },
        ]},
      ],
    },
    CDR_RDP: {
      codigo: 'FR-MCO-012', rev: '01', nombre: 'CDR de RDP (Resolución de Problemas)', tipo: 'puntaje',
      color: { bg: '#EDE3FB', ink: '#6B3FA0' },
      rolEvaluador: 'Observador', rolEvaluado: 'Líder',
      categorias: [
        { nombre: 'Diseño', items: [
          { t: 'Están presentes todos los participantes convocados y relevantes, o bien sus reemplazantes', max: 1 },
          { t: 'La sesión de RdP está en las agendas de los participantes y se envió una invitación/notificación al menos 24hrs antes', max: 1 },
          { t: 'Las personas conocen la herramienta y están predispuestas para resolver el problema', max: 1 },
        ]},
        { nombre: 'Calidad de la ejecución', items: [
          { t: 'El RDP aborda una desviación importante (ej., KPI rojo, problema repetitivo, no se conoce la causa raíz, etc)', max: 1 },
          { t: 'Está claramente definido el problema y todos los miembros llegan preparados (algunos hasta llevan datos, fotos, hechos, etc)', max: 1 },
          { t: 'El equipo está profundizando en causas observables y no quedándose en lo superficial, ¿se validan las hipótesis?', max: 2 },
          { t: 'Las conclusiones que se mencionan tienen evidencia que las respalde', max: 1 },
          { t: 'La discusión mantiene foco y no se buscan culpables', max: 1 },
          { t: 'Hay reconocimiento durante el RDP', max: 1 },
          { t: 'Se utiliza correctamente el orden metodológico (no se saltean pasos, no se apuran, no toman decisiones rápidas, etc)', max: 2 },
        ]},
        { nombre: 'Comportamientos', items: [
          { t: 'Se percibe seguridad psicológica en la sala (las personas hablan sin miedo)', max: 2 },
          { t: 'Todos los participantes aportaron desde su lugar y con respeto', max: 1 },
          { t: 'Existe equilibrio en la participación (no domina una sola persona)', max: 1 },
          { t: 'El facilitador o líder interviene cuando se pierde el foco metodológico', max: 1 },
          { t: 'El comportamiento de las personas en la práctica es el esperado', max: 1 },
          { t: '¿Se fueron con buenas sensaciones?', max: 2 },
        ]},
      ],
    },
    CDR_5S: {
      codigo: 'FR-MCO-013', rev: '00', nombre: 'CDR de 5S', tipo: 'puntaje',
      color: { bg: '#E3F7DD', ink: '#3C7A2E' },
      rolEvaluador: 'Observador', rolEvaluado: 'Líder',
      categorias: [
        { nombre: 'Diseño', items: [
          { t: 'Todos los miembros del equipo que se requieren asisten y participan en la reunión programada de 5S', max: 1 },
          { t: 'El tablero 5S se encuentra actualizado', max: 2 },
          { t: 'Algún participante del equipo se anima a presentar una iniciativa de mejora durante la reunión 5S', max: 2 },
          { t: 'Hay un indicador de seguimiento de 5S', max: 1 },
        ]},
        { nombre: 'Calidad de la ejecución', items: [
          { t: 'Se comprueba que se han realizado las auditorías en el tiempo establecido', max: 2 },
          { t: 'Se están registrando las oportunidades de mejoras apropiadamente (fotos y descripción)', max: 2 },
          { t: 'El equipo comprende para qué realiza las 5S en su sector', max: 2 },
        ]},
        { nombre: 'Efectividad', items: [
          { t: 'Las brechas identificadas en las auditorías previas de 5S se han cerrado en tiempo y forma', max: 2 },
          { t: 'La gerencia y jefatura realiza seguimiento continuo de los avances', max: 2 },
          { t: 'Las brechas detectadas son nuevas y no reaparecen las cerradas en los últimos meses', max: 2 },
          { t: 'Los KPIs de 5S están alcanzando sus objetivos', max: 2 },
        ]},
      ],
    },
    CDR_ASAKAI: {
      codigo: 'FR-MCO-014', rev: '00', nombre: 'CDR de ASAKAI', tipo: 'checklist', // ⚠ ver nota arriba — pendiente de confirmar
      color: { bg: '#FCE1EC', ink: '#A32E5C' },
      rolEvaluador: 'Evaluador', rolEvaluado: 'Líder',
      categorias: [
        { nombre: 'Diseño', items: [
          'El tablero contiene agenda, asistencia y hora de la reunión',
          'Se entienden fácilmente los KPIs en el tablero. Se aplica la regla 1-3-10',
          'El líder está presente al menos cinco minutos antes para prepararse',
        ]},
        { nombre: 'Calidad de la ejecución', items: [
          'Todo el personal requerido y relevante están presentes según lo confirma la hoja de asistencia',
          'La reunión cumple con la agenda e inicia y termina a tiempo según lo programado',
          'Los KPIs se presentan correctamente siguiendo los pilares seguridad, calidad, productividad y RRHH',
          'El líder registra las nuevas acciones durante la reunión si existieran desviaciones importantes del objetivo',
          'Se han revisado las acciones pendientes a tiempo y gestionado los retrasos de manera efectiva',
          'Las acciones registradas están bien definidas (problema, acción, responsable y fechas de entrega)',
          'El equipo se proyecta y conversa sobre los desafíos de desempeño de la semana',
          'El líder realiza observaciones en genba cuando las causas raíz no estén claras',
          'El líder entrega reconocimiento positivo',
          'El líder formula preguntas abiertas para lograr la participación y compromiso',
        ]},
        { nombre: 'Efectividad', items: [
          'Las brechas que lo requieran derivan en análisis de causa raíz y obtienen resultado positivo',
          'Se escalan las acciones que necesitan ser tratadas a otro nivel',
          'La mayoría de participantes aportaron de manera activa durante la reunión',
        ]},
      ],
    },
    CDR_CDR: {
      codigo: 'FR-MCO-015', rev: '00', nombre: 'CDR de CDR (confirmación al confirmador)', tipo: 'puntaje',
      color: { bg: '#E1E7FB', ink: '#3A4FA0' },
      rolEvaluador: 'Observador', rolEvaluado: 'Líder', extra: true,
      categorias: [
        { nombre: 'Diseño', items: [
          { t: 'Utiliza la planilla estándar correspondiente de la CDR', max: 1 },
          { t: 'Hace feedback después de la CDR', max: 2 },
          { t: 'Tiene planificada la frecuencia para realizar la CDR', max: 1 },
        ]},
        { nombre: 'Calidad de la ejecución', items: [
          { t: 'Para el feedback utiliza el modelo SICA (Situación - Impacto - Causa - Acción)', max: 2 },
          { t: 'Utiliza la CDR anterior como base para evaluar el progreso', max: 2 },
          { t: 'El feedback del líder se enfoca en las oportunidades de la actividad que está observando', max: 2 },
          { t: 'Realiza la CDR sin interrumpir o comentar durante la ejecución', max: 2 },
        ]},
        { nombre: 'Efectividad', items: [
          { t: 'El líder observa y reconoce las mejoras en comparación con la CDR anterior', max: 2 },
          { t: 'El líder en el feedback relaciona la forma en que se hace la práctica con su importancia para la empresa', max: 2 },
          { t: 'El líder demuestra con el ejemplo los comportamientos esperados durante la CDR (observar sin interrumpir, reconocer buenos comportamientos observados, etc.)', max: 1 },
          { t: 'El líder comenta oportunidades, sugerencias y ayuda a encontrar mejoras', max: 1 },
          { t: 'Observa los comportamientos que tiene el líder durante la ejecución', max: 2 },
        ]},
      ],
    },
    CDR_TJI: {
      codigo: 'FR-MCO-017', rev: '00', nombre: 'CDR de Entrenamiento TJI', tipo: 'checklist',
      color: { bg: '#FDE7D6', ink: '#B4590E' },
      rolEvaluador: 'Instructor', rolEvaluado: 'Operador', pideOperacion: true, pideTurno: true,
      preguntaFinal: 'Personal capacitado para realizar solo la operación',
      categorias: [
        { nombre: 'Antes de Instruir', items: [
          'Tiene todo preparado',
          'Tiene el área de trabajo ordenada',
        ]},
        { nombre: 'Preparación del Colaborador', items: [
          'Lo hace sentir cómodo',
          'Se asegura que tenga todos los EPP necesarios y en condiciones',
          'Enuncia la operación',
          'Investiga que el colaborador conoce la tarea',
          'Hace que se sienta interesado en aprender el trabajo',
          'Ubica al colaborador en la posición correcta',
        ]},
        { nombre: 'Presentación de la Operación', items: [
          'Explica, muestra e ilustra cada paso principal (de a uno)',
          'Remarca los puntos clave y sus razones (¿para qué?)',
        ]},
        { nombre: 'Comprobación de Comprensión', items: [
          'Hace que el operario complete la operación y corrija errores',
          'Hace que explique los Pasos Principales al realizar la operación',
          'Hace que explique los Puntos clave y Razones realizando la tarea',
          'Continúa la operación hasta asegurarse que la conozca',
        ]},
        { nombre: 'Seguimiento', items: [
          'Le permite realizar la operación por su cuenta',
          'Llega al tiempo establecido según norma',
          'Cumple con los controles de seguridad, calidad',
          'Designa a quién y dónde recurrir en caso de necesitar ayuda',
          'Hace chequeos frecuentemente',
          'Brinda ayuda adicional mientras disminuye el seguimiento',
        ]},
      ],
    },
  };

  let state = {
    view: 'inicio', // inicio | elegir_rutina | formulario | dashboard | evolucion | detalle
    rutinaKey: null,
    form: null,
    registros: [],
    nombresConocidos: [],
    detailId: null,
    detalleEditando: false,
    filtroPersona: null,
    filtroTipo: null,
    dashTab: 'todas', // todas | evolucion | indicadores
    indFiltros: { persona: null, rutina: null, sector: null, periodo: null },
    loadError: null,
  };

  function uid(){ return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
  function todayISO(){ return new Date().toISOString().slice(0,10); }
  function fmtDate(iso){
    if(!iso) return '';
    const soloFecha = String(iso).slice(0, 10); // corta cualquier hora/zona horaria (ej: "...T00:00:00.000Z")
    const [y,m,d] = soloFecha.split('-');
    return `${d}/${m}/${y}`;
  }
  function esc(s){ const d=document.createElement('div'); d.textContent = s==null?'':s; return d.innerHTML; }

  function newForm(tipo, rutinaKey){
    return {
      id: uid(),
      tipo, // 'feedback' | 'rutina'
      rutinaKey: rutinaKey || null,
      fecha: todayISO(),
      sector: '', evaluador: '', evaluado: '', operacion: '', turno: '',
      itemValores: {}, // key `${catIdx}_${itemIdx}` -> valor (bool o número)
      itemObs: {},
      obsAbiertas: {},
      verificacionFinal: null,
      sica: { s:'', i:'', c:'', a:'' },
      reconocimiento: '',
      extra: { resumen:'', aprendizajes:'', oportunidades:'' },
      acciones: [],
    };
  }

  async function loadRegistros(){
    try{
      const res = await fetch(`${API_URL}/confirmaciones`);
      if(!res.ok){
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Error ${res.status}`);
      }
      const data = await res.json();
      state.registros = data || []; state.loadError = null;
      const nombres = new Set();
      state.registros.forEach(r => { if(r.evaluado) nombres.add(r.evaluado); });
      state.nombresConocidos = Array.from(nombres).sort();
    }catch(err){
      state.registros = []; state.loadError = err.message;
    }
    render();
  }

  async function guardarRegistro(row){
    try{
      const res = await fetch(`${API_URL}/confirmaciones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(row),
      });
      if(!res.ok){
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Error ${res.status}`);
      }
      return true;
    }catch(err){
      alert('No se pudo guardar: ' + err.message);
      return false;
    }
  }
  async function actualizarRegistro(id, patch){
    try{
      const res = await fetch(`${API_URL}/confirmaciones/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if(!res.ok){
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Error ${res.status}`);
      }
      return true;
    }catch(err){
      alert('No se pudo actualizar: ' + err.message);
      return false;
    }
  }
  async function borrarRegistro(id){
    try{
      const res = await fetch(`${API_URL}/confirmaciones/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if(!res.ok){
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Error ${res.status}`);
      }
      return true;
    }catch(err){
      alert('No se pudo eliminar: ' + err.message);
      return false;
    }
  }

  const BANNER_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="5" y="3" width="14" height="18" rx="2"/>
    <path d="M9 3h6v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V3z" fill="#fff" stroke="none"/>
    <path d="M8.5 11.5l1.5 1.5 3-3"/>
    <path d="M8.5 16.5l1.5 1.5 3-3"/>
  </svg>`;

  function bannerHTML(accentColor){
    const accentStyle = accentColor ? ` style="--dte-accent:${accentColor}"` : '';
    return `
      <div class="dte-banner"${accentStyle}>
        <div class="rc-banner-inner">
          <div class="rc-banner-icon-wrap">
            <div class="rc-banner-bar"></div>
            <div class="rc-banner-icon">${BANNER_ICON_SVG}</div>
          </div>
          <div class="rc-banner-text">
            <div class="rc-banner-eyebrow"><span class="brand">Escorial</span><span class="sep">|</span><span class="sub">Mejora Continua</span></div>
            <h1 class="rc-banner-title">Confirmación de Rutinas</h1>
            <p class="rc-banner-sub">Registro y seguimiento de cumplimiento de rutinas operativas</p>
          </div>
          <div class="rc-banner-logos">
            <img class="rc-banner-escorial-logo" src="${LOGO_SRC}" alt="Escorial"/>
            <div class="rc-banner-logo-divider"></div>
            <div class="rc-banner-spe">
              <img src="${SPE_LOGO_SRC}" alt="SPE"/>
              <div class="rc-banner-spe-text">Sistema de<br/>Producción<br/>Escorial</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function contextoHTML(texto, color){
    if(!texto) return '';
    const style = color ? ` style="color:${color};"` : '';
    return `<p class="dte-sub" style="margin:-10px 0 18px;color:var(--ink-soft);">${esc(texto)}</p>`;
  }

  function render(){
    if(state.view === 'inicio') renderInicio();
    else if(state.view === 'elegir_rutina') renderElegirRutina();
    else if(state.view === 'formulario') renderFormulario();
    else if(state.view === 'dashboard') renderDashboard();
    else if(state.view === 'detalle') renderDetalle();
    root.insertAdjacentHTML('beforeend', `<p class="rc-credito">Desarrollo: Diego Ortiz · Coordinador de Mejora Continua</p>`);
  }

  // ── Inicio ──────────────────────────────────────────────────────────
  function renderInicio(){
    root.innerHTML = `
      ${bannerHTML()}
      ${contextoHTML('¿Qué querés registrar?')}
      <div class="rc-choice-cards">
        <button class="rc-big-choice" id="btnFeedback">
          <h3>Solo un feedback</h3>
          <p>Una devolución puntual y aislada. Se resuelve con el modelo SICA (Situación · Impacto · Causa · Acción) y listo.</p>
        </button>
        <button class="rc-big-choice" id="btnRutina">
          <h3>Confirmación de rutina</h3>
          <p>Elegís cuál de las 8 rutinas confirmás, completás el formulario específico y cierra igual con feedback SICA.</p>
        </button>
      </div>
      <button class="dte-btn dte-btn-ghost dte-btn-block" id="btnVerDashboard" style="margin-top:18px">Ver registros guardados</button>
    `;
    document.getElementById('btnFeedback').onclick = () => { state.form = newForm('feedback'); state.view='formulario'; render(); };
    document.getElementById('btnRutina').onclick = () => { state.view='elegir_rutina'; render(); };
    document.getElementById('btnVerDashboard').onclick = () => { state.view='dashboard'; render(); };
  }

  // ── Elegir rutina ───────────────────────────────────────────────────
  function renderElegirRutina(){
    const cards = Object.keys(RUTINAS).map(key => {
      const r = RUTINAS[key];
      return `
        <button class="rc-routine-card" data-key="${key}" style="border-left-color:${r.color.ink};background:${r.color.bg};">
          <div class="rc-routine-code" style="color:${r.color.ink};opacity:0.75;">${r.codigo}</div>
          <div class="rc-routine-name" style="color:${r.color.ink};">${esc(r.nombre)}</div>
          <div class="rc-routine-tipo" style="color:${r.color.ink};opacity:0.75;">${r.tipo === 'checklist' ? 'Checklist Sí/No' : 'Puntaje por ítem'}</div>
        </button>
      `;
    }).join('');
    root.innerHTML = `
      ${bannerHTML()}
      ${contextoHTML('Elegí cuál de las 8 rutinas vas a confirmar')}
      <div class="rc-routine-grid">${cards}</div>
      <div class="dte-nav" style="margin-top:18px">
        <button class="dte-btn dte-btn-ghost" id="btnBack">← Volver</button>
      </div>
    `;
    document.getElementById('btnBack').onclick = () => { state.view='inicio'; render(); };
    root.querySelectorAll('.rc-routine-card').forEach(el => {
      el.onclick = () => {
        const key = el.dataset.key;
        state.rutinaKey = key;
        state.form = newForm('rutina', key);
        state.view = 'formulario';
        render();
      };
    });
  }

  // ── Autocompletado de nombres ──────────────────────────────────────
  function autocompleteInput(id, value, placeholder){
    return `
      <div class="rc-autocomplete-wrap">
        <input class="dte-input" id="${id}" value="${esc(value)}" placeholder="${placeholder}" autocomplete="off"/>
        <div class="rc-autocomplete-list" id="${id}_list" style="display:none"></div>
      </div>
    `;
  }
  function wireAutocomplete(id, onPick){
    const input = document.getElementById(id);
    const list = document.getElementById(id + '_list');
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      onPick.setter(input.value);
      if(!q){ list.style.display = 'none'; return; }
      const matches = state.nombresConocidos.filter(n => n.toLowerCase().includes(q)).slice(0,6);
      if(matches.length === 0){ list.style.display = 'none'; return; }
      list.innerHTML = matches.map(n => `<div class="rc-autocomplete-opt">${esc(n)}</div>`).join('');
      list.style.display = 'block';
      list.querySelectorAll('.rc-autocomplete-opt').forEach((opt, i) => {
        opt.onclick = () => { input.value = matches[i]; onPick.setter(matches[i]); list.style.display='none'; };
      });
    });
    input.addEventListener('blur', () => setTimeout(() => { list.style.display = 'none'; }, 150));
  }

  function accionesPendientesPrevias(evaluado, rutinaCodigo){
    if(!evaluado || !rutinaCodigo) return [];
    const previas = state.registros
      .filter(r => r.evaluado === evaluado && r.rutina_codigo === rutinaCodigo && r.id !== (state.form && state.form.id))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const pendientes = [];
    previas.forEach(r => {
      (r.acciones || []).forEach(a => {
        if(a.estado !== 'cerrada') pendientes.push({ ...a, origenFecha: r.fecha });
      });
    });
    return pendientes;
  }

  function pendientesHTML(f, rutina){
    if(!rutina) return '';
    const pendientes = accionesPendientesPrevias(f.evaluado, rutina.codigo);
    if(pendientes.length === 0) return '';
    return `
      <div class="dte-alert" style="background:#FFF6E0;border-color:#F0D69A;color:#7A4E10;">
        ⚠ ${esc(f.evaluado)} tiene ${pendientes.length} acción(es) pendiente(s) de una confirmación anterior de ${esc(rutina.nombre)}:
        <ul style="margin:6px 0 0;padding-left:18px;">
          ${pendientes.map(a => `<li>${esc(a.texto)} <span class="rc-estado-pill ${a.estado}">${a.estado==='abierta'?'Abierta':'En proceso'}</span> <span style="color:var(--ink-faint);font-size:11px;">— ${fmtDate(a.origenFecha)}</span></li>`).join('')}
        </ul>
      </div>
    `;
  }

  // ── Formulario ──────────────────────────────────────────────────────
  function renderFormulario(){
    const f = state.form;
    const rutina = f.rutinaKey ? RUTINAS[f.rutinaKey] : null;

    let headerFields = `
      <div class="dte-row2">
        <div class="dte-field">
          <label class="dte-label">${rutina ? rutina.rolEvaluador : 'Evaluador / quien da el feedback'}</label>
          ${autocompleteInput('fEvaluador', f.evaluador, 'Nombre')}
        </div>
        <div class="dte-field">
          <label class="dte-label">${rutina ? rutina.rolEvaluado : 'Evaluado'}</label>
          ${autocompleteInput('fEvaluado', f.evaluado, 'Nombre')}
        </div>
      </div>
      <div class="dte-row2">
        <div class="dte-field">
          <label class="dte-label">Sector</label>
          <input class="dte-input" id="fSector" value="${esc(f.sector)}" placeholder="Ej: Armado Camisa"/>
        </div>
        <div class="dte-field">
          <label class="dte-label">Fecha</label>
          <input class="dte-input" type="date" id="fFecha" value="${f.fecha}"/>
        </div>
      </div>
      <div id="pendientesPanel">${pendientesHTML(f, rutina)}</div>
    `;
    if(rutina && rutina.pideOperacion){
      headerFields += `
        <div class="dte-row2">
          <div class="dte-field">
            <label class="dte-label">Operación</label>
            <input class="dte-input" id="fOperacion" value="${esc(f.operacion)}" placeholder="Operación / máquina"/>
          </div>
          <div class="dte-field">            <label class="dte-label">Turno</label>
            <input class="dte-input" id="fTurno" value="${esc(f.turno)}" placeholder="Ej: Mañana"/>
          </div>
        </div>
      `;
    }

    let categoriasHTML = '';
    if(rutina){
      categoriasHTML = rutina.categorias.map((cat, ci) => {
        const itemsHTML = cat.items.map((item, ii) => {
          const key = `${ci}_${ii}`;
          const texto = rutina.tipo === 'checklist' ? item : item.t;
          const max = rutina.tipo === 'puntaje' ? item.max : null;
          const val = f.itemValores[key];
          const obsOpen = f.obsAbiertas[key];
          let control = '';
          if(rutina.tipo === 'checklist'){
            control = `
              <div class="rc-sino-group" data-key="${key}">
                <button type="button" class="rc-sino-btn si ${val===true?'active':''}" data-v="si">Sí</button>
                <button type="button" class="rc-sino-btn no ${val===false?'active':''}" data-v="no">No</button>
              </div>
            `;
          }else{
            const btns = [];
            for(let v=0; v<=max; v++){
              btns.push(`<button type="button" class="rc-score-btn ${val===v?'active':''}" data-v="${v}">${v}</button>`);
            }
            control = `<div class="rc-score-group" data-key="${key}">${btns.join('')}</div>`;
          }
          return `
            <div class="rc-item-row">
              <span class="rc-item-text">${esc(texto)}<span class="rc-obs-toggle" data-key="${key}">${obsOpen ? 'ocultar nota' : '+ nota'}</span>
                ${obsOpen ? `<textarea class="dte-textarea rc-obs-input" data-obs-key="${key}" placeholder="Observación (opcional)">${esc(f.itemObs[key]||'')}</textarea>` : ''}
              </span>
              ${control}
            </div>
          `;
        }).join('');
        return `<div class="rc-cat-block"><div class="rc-cat-title pastel" style="background:${rutina.color.bg};color:${rutina.color.ink};">${esc(cat.nombre)}</div>${itemsHTML}</div>`;
      }).join('');

      if(rutina.preguntaFinal){
        categoriasHTML += `
          <div class="rc-final-q">
            <label class="dte-label">${esc(rutina.preguntaFinal)}</label>
            <div class="rc-sino-group" data-key="final" style="margin-top:8px">
              <button type="button" class="rc-sino-btn si ${f.verificacionFinal==='si'?'active':''}" data-v="si">Sí</button>
              <button type="button" class="rc-sino-btn no ${f.verificacionFinal==='no'?'active':''}" data-v="no">No</button>
            </div>
          </div>
        `;
      }
    }

    const reconocimientoHTML = `
      <div class="dte-panel" style="border-color:var(--green-soft-ink);background:linear-gradient(180deg,var(--green-soft-bg) 0%, #fff 60%);">
        <label class="dte-label" style="color:var(--green-soft-ink);">★ Reconocimiento positivo — antes de dar el feedback</label>
        <p style="font-size:12px;color:var(--ink-soft);margin:2px 0 8px;">Resaltá algo bueno que viste antes de pasar a la situación observada. Va primero a propósito.</p>
        <textarea class="dte-textarea" id="fReconocimiento" placeholder="¿Qué hizo bien?">${esc(f.reconocimiento)}</textarea>
      </div>
    `;

    const sicaHTML = `
      <div class="dte-panel">
        <div class="rc-cat-title" style="border:none;padding:0;margin-bottom:14px;">Feedback SICA</div>
        <div class="rc-sica-grid">
          <div><label class="dte-label"><span class="rc-sica-label">S</span>Situación — oportunidad de mejora</label>
            <textarea class="dte-textarea" id="fSicaS">${esc(f.sica.s)}</textarea></div>
          <div><label class="dte-label"><span class="rc-sica-label">I</span>Impacto de la situación observada</label>
            <textarea class="dte-textarea" id="fSicaI">${esc(f.sica.i)}</textarea></div>
          <div><label class="dte-label"><span class="rc-sica-label">C</span>Causa — motivos que originan lo observado</label>
            <textarea class="dte-textarea" id="fSicaC">${esc(f.sica.c)}</textarea></div>
          <div><label class="dte-label"><span class="rc-sica-label">A</span>Acciones para mejorar la situación</label>
            <textarea class="dte-textarea" id="fSicaA">${esc(f.sica.a)}</textarea></div>
        </div>
      </div>
    `;

    let extraHTML = '';
    if(rutina && rutina.extra){
      extraHTML = `
        <div class="dte-panel">
          <div class="dte-field">
            <label class="dte-label">Resumen de feedback — retroalimentación sobre la ejecución</label>
            <textarea class="dte-textarea" id="fExtraResumen">${esc(f.extra.resumen)}</textarea>
          </div>
          <div class="dte-field">
            <label class="dte-label">Aprendizajes para la siguiente sesión</label>
            <textarea class="dte-textarea" id="fExtraAprendizajes">${esc(f.extra.aprendizajes)}</textarea>
          </div>
          <div class="dte-field">
            <label class="dte-label">Oportunidades de mejora</label>
            <textarea class="dte-textarea" id="fExtraOportunidades">${esc(f.extra.oportunidades)}</textarea>
          </div>
        </div>
      `;
    }

    const accionesHTML = `
      <div class="dte-panel">
        <div class="rc-cat-title" style="border:none;padding:0;margin-bottom:12px;">Acciones registradas</div>
        <div id="accionesList">${renderAccionesEdit(f.acciones)}</div>
        <button type="button" class="dte-btn dte-btn-ghost" id="btnAddAccion">+ Agregar acción</button>
      </div>
    `;

    root.innerHTML = `
      ${bannerHTML(rutina ? rutina.color.ink : null)}
      ${contextoHTML(rutina ? `${rutina.codigo} · ${rutina.nombre}` : 'Feedback aislado (SICA)', rutina ? rutina.color.ink : null)}
      <div class="dte-panel">${headerFields}</div>
      ${categoriasHTML ? `<div class="dte-panel">${categoriasHTML}</div>` : ''}
      ${reconocimientoHTML}
      ${sicaHTML}
      ${extraHTML}
      ${accionesHTML}
      <div class="dte-nav">
        <button class="dte-btn dte-btn-ghost" id="btnCancel">Cancelar</button>
        <button class="dte-btn dte-btn-primary" id="btnGuardar">Guardar</button>
      </div>
    `;

    wireAutocomplete('fEvaluador', { setter: (v) => f.evaluador = v });
    wireAutocomplete('fEvaluado', { setter: (v) => {
      f.evaluado = v;
      const panel = document.getElementById('pendientesPanel');
      if(panel) panel.innerHTML = pendientesHTML(f, rutina);
    }});
    document.getElementById('fSector').oninput = (e) => f.sector = e.target.value;
    document.getElementById('fFecha').onchange = (e) => f.fecha = e.target.value;
    if(document.getElementById('fOperacion')) document.getElementById('fOperacion').oninput = (e) => f.operacion = e.target.value;
    if(document.getElementById('fTurno')) document.getElementById('fTurno').oninput = (e) => f.turno = e.target.value;
    document.getElementById('fReconocimiento').oninput = (e) => f.reconocimiento = e.target.value;
    document.getElementById('fSicaS').oninput = (e) => f.sica.s = e.target.value;
    document.getElementById('fSicaI').oninput = (e) => f.sica.i = e.target.value;
    document.getElementById('fSicaC').oninput = (e) => f.sica.c = e.target.value;
    document.getElementById('fSicaA').oninput = (e) => f.sica.a = e.target.value;
    if(document.getElementById('fExtraResumen')){
      document.getElementById('fExtraResumen').oninput = (e) => f.extra.resumen = e.target.value;
      document.getElementById('fExtraAprendizajes').oninput = (e) => f.extra.aprendizajes = e.target.value;
      document.getElementById('fExtraOportunidades').oninput = (e) => f.extra.oportunidades = e.target.value;
    }

    root.querySelectorAll('.rc-sino-group').forEach(grp => {
      grp.querySelectorAll('button').forEach(btn => {
        btn.onclick = () => {
          const key = grp.dataset.key;
          const v = btn.dataset.v === 'si';
          if(key === 'final'){ f.verificacionFinal = btn.dataset.v; }
          else { f.itemValores[key] = v; }
          render();
        };
      });
    });
    root.querySelectorAll('.rc-score-group').forEach(grp => {
      grp.querySelectorAll('button').forEach(btn => {
        btn.onclick = () => { f.itemValores[grp.dataset.key] = parseInt(btn.dataset.v,10); render(); };
      });
    });
    root.querySelectorAll('.rc-obs-toggle').forEach(t => {
      t.onclick = () => { const k = t.dataset.key; f.obsAbiertas[k] = !f.obsAbiertas[k]; render(); };
    });
    root.querySelectorAll('[data-obs-key]').forEach(ta => {
      ta.oninput = (e) => { f.itemObs[ta.dataset.obsKey] = e.target.value; };
    });

    wireAcciones(f);

    document.getElementById('btnCancel').onclick = () => {
      if(confirm('¿Descartar este registro?')){ state.view = f.tipo==='rutina' ? 'elegir_rutina' : 'inicio'; render(); }
    };
    document.getElementById('btnGuardar').onclick = () => guardar(f, rutina);
  }

  function renderAccionesEdit(acciones){
    if(acciones.length === 0) return `<p style="font-size:12.5px;color:var(--ink-soft);margin:0 0 10px;">Sin acciones cargadas todavía.</p>`;
    return acciones.map((a, i) => `
      <div class="rc-accion-row" data-i="${i}">
        <input class="dte-input rc-accion-texto" data-accion-texto="${i}" value="${esc(a.texto)}" placeholder="Descripción de la acción"/>
        <select class="rc-accion-estado estado-${a.estado}" data-accion-estado="${i}">
          <option value="abierta" ${a.estado==='abierta'?'selected':''}>Abierta</option>
          <option value="en_proceso" ${a.estado==='en_proceso'?'selected':''}>En proceso</option>
          <option value="cerrada" ${a.estado==='cerrada'?'selected':''}>Cerrada</option>
        </select>
        <button type="button" class="rc-accion-del" data-accion-del="${i}">✕</button>
      </div>
    `).join('');
  }

  function wireAcciones(f){
    document.getElementById('btnAddAccion').onclick = () => {
      f.acciones.push({ id: uid(), texto: '', estado: 'abierta' });
      render();
    };
    root.querySelectorAll('[data-accion-texto]').forEach(inp => {
      inp.oninput = (e) => { f.acciones[parseInt(inp.dataset.accionTexto,10)].texto = e.target.value; };
    });
    root.querySelectorAll('[data-accion-estado]').forEach(sel => {
      sel.onchange = (e) => {
        const i = parseInt(sel.dataset.accionEstado,10);
        const nuevoEstado = e.target.value;
        f.acciones[i].estado = nuevoEstado;
        f.acciones[i].cerrada_en = nuevoEstado === 'cerrada' ? todayISO() : null;
        sel.className = 'rc-accion-estado estado-' + nuevoEstado;
      };
    });
    root.querySelectorAll('[data-accion-del]').forEach(btn => {
      btn.onclick = () => { f.acciones.splice(parseInt(btn.dataset.accionDel,10),1); render(); };
    });
  }

  function calcularPuntaje(f, rutina){
    if(!rutina) return { obtenido: null, maximo: null };
    let obtenido = 0, maximo = 0;
    rutina.categorias.forEach((cat, ci) => {
      cat.items.forEach((item, ii) => {
        const key = `${ci}_${ii}`;
        if(rutina.tipo === 'checklist'){
          maximo += 1;
          if(f.itemValores[key] === true) obtenido += 1;
        }else{
          maximo += item.max;
          obtenido += (f.itemValores[key] || 0);
        }
      });
    });
    return { obtenido, maximo };
  }

  async function guardar(f, rutina){
    if(!f.evaluado){ alert('Ingresá quién es la persona evaluada.'); return; }
    const { obtenido, maximo } = calcularPuntaje(f, rutina);
    const items = [];
    if(rutina){
      rutina.categorias.forEach((cat, ci) => {
        cat.items.forEach((item, ii) => {
          const key = `${ci}_${ii}`;
          items.push({
            categoria: cat.nombre,
            item: rutina.tipo==='checklist' ? item : item.t,
            valor: f.itemValores[key] ?? null,
            max: rutina.tipo==='puntaje' ? item.max : 1,
            observacion: f.itemObs[key] || '',
          });
        });
      });
    }
    const row = {
      id: f.id,
      tipo: f.tipo,
      rutina_codigo: rutina ? rutina.codigo : null,
      rutina_nombre: rutina ? rutina.nombre : null,
      fecha: f.fecha,
      sector: f.sector || null,
      evaluador: f.evaluador || null,
      evaluado: f.evaluado,
      operacion: f.operacion || null,
      turno: f.turno || null,
      items: items,
      puntaje_obtenido: obtenido,
      puntaje_maximo: maximo,
      verificacion_final: f.verificacionFinal,
      reconocimiento_positivo: f.reconocimiento || null,
      sica_situacion: f.sica.s || null,
      sica_impacto: f.sica.i || null,
      sica_causa: f.sica.c || null,
      sica_accion: f.sica.a || null,
      resumen_feedback: f.extra.resumen || null,
      aprendizajes: f.extra.aprendizajes || null,
      oportunidades_mejora: f.extra.oportunidades || null,
      acciones: f.acciones,
    };
    const ok = await guardarRegistro(row);
    if(!ok) return;
    state.view = 'dashboard';
    state.form = null;
    await loadRegistros();
  }

  // ── Indicadores ─────────────────────────────────────────────────────
  let chartInstances = {};
  function destroyCharts(){
    Object.values(chartInstances).forEach(c => { if(c) c.destroy(); });
    chartInstances = {};
  }

  function toggleFiltroIndicador(tipo, valor){
    state.indFiltros[tipo] = (state.indFiltros[tipo] === valor) ? null : valor;
    render();
  }

  const NOMBRES_MES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

  function registrosFiltradosIndicadores(){
    const f = state.indFiltros;
    return state.registros.filter(r => {
      if(f.persona && r.evaluado !== f.persona) return false;
      if(f.rutina && r.rutina_codigo !== (RUTINAS[f.rutina] && RUTINAS[f.rutina].codigo)) return false;
      if(f.sector && (r.sector || 'Sin sector') !== f.sector) return false;
      if(f.periodo && String(r.fecha).slice(0,7) !== f.periodo) return false;
      return true;
    });
  }

  function computeIndicadores(regs){
    const conPuntaje = regs.filter(r => r.puntaje_maximo && r.puntaje_maximo > 0);
    const ESCALA_OKR = 20; // escala en la que se reporta el promedio para el OKR (puntos, no %)
    const puntajePromedio = conPuntaje.length
      ? Math.round((conPuntaje.reduce((s,r)=> s + (ESCALA_OKR*r.puntaje_obtenido/r.puntaje_maximo), 0) / conPuntaje.length) * 10) / 10
      : null;

    let abiertas=0, enProceso=0, cerradas=0;
    regs.forEach(r => (r.acciones||[]).forEach(a => {
      if(a.estado==='abierta') abiertas++;
      else if(a.estado==='en_proceso') enProceso++;
      else if(a.estado==='cerrada') cerradas++;
    }));
    const totalAcciones = abiertas+enProceso+cerradas;
    const pctCerradas = totalAcciones ? Math.round(100*cerradas/totalAcciones) : null;

    const personas = new Set(regs.map(r=>r.evaluado).filter(Boolean));
    const sectores = new Set(regs.map(r=>r.sector).filter(Boolean));

    const porRutina = {};
    regs.forEach(r => {
      if(!r.rutina_codigo || !r.puntaje_maximo) return;
      const key = Object.keys(RUTINAS).find(k=>RUTINAS[k].codigo===r.rutina_codigo);
      if(!key) return;
      if(!porRutina[key]) porRutina[key] = { suma:0, n:0 };
      porRutina[key].suma += ESCALA_OKR*r.puntaje_obtenido/r.puntaje_maximo;
      porRutina[key].n += 1;
    });

    const porSector = {};
    regs.forEach(r => {
      const s = r.sector || 'Sin sector';
      porSector[s] = (porSector[s]||0) + 1;
    });

    const porSemana = {};
    conPuntaje.forEach(r => {
      const d = new Date(r.fecha);
      if(isNaN(d)) return;
      const day = d.getUTCDay() || 7;
      const lunes = new Date(d);
      lunes.setUTCDate(d.getUTCDate() - day + 1);
      const key = lunes.toISOString().slice(0,10);
      if(!porSemana[key]) porSemana[key] = { suma:0, n:0 };
      porSemana[key].suma += ESCALA_OKR*r.puntaje_obtenido/r.puntaje_maximo;
      porSemana[key].n += 1;
    });
    const semanasOrdenadas = Object.keys(porSemana).sort();

    const porPersona = {};
    regs.forEach(r => {
      if(!r.evaluado) return;
      if(!porPersona[r.evaluado]) porPersona[r.evaluado] = { n:0, suma:0, conPuntaje:0 };
      porPersona[r.evaluado].n += 1;
      if(r.puntaje_maximo){ porPersona[r.evaluado].suma += ESCALA_OKR*r.puntaje_obtenido/r.puntaje_maximo; porPersona[r.evaluado].conPuntaje += 1; }
    });
    const topPersonas = Object.entries(porPersona)
      .map(([nombre, v]) => ({ nombre, n: v.n, promedio: v.conPuntaje ? Math.round((v.suma/v.conPuntaje)*10)/10 : null }))
      .sort((a,b) => b.n - a.n)
      .slice(0, 8);

    return { total: regs.length, puntajePromedio, abiertas, enProceso, cerradas, pctCerradas, personas: personas.size, sectores: sectores.size, porRutina, porSector, porSemana, semanasOrdenadas, topPersonas };
  }

  function renderIndicadores(){
    const f = state.indFiltros;
    const regsFiltrados = registrosFiltradosIndicadores();
    const ind = computeIndicadores(regsFiltrados);
    const sinDatosGlobal = state.registros.length === 0;

    // Opciones de los segmentadores: se calculan sobre TODOS los registros
    // (no sobre los ya filtrados), así los chips no filtrados no desaparecen.
    const personasTodas = Array.from(new Set(state.registros.map(r=>r.evaluado).filter(Boolean))).sort();
    const rutinasTodas = Object.keys(RUTINAS).filter(k => state.registros.some(r => r.rutina_codigo === RUTINAS[k].codigo));
    const sectoresTodos = Array.from(new Set(state.registros.map(r => r.sector || 'Sin sector'))).sort();
    const periodosTodos = Array.from(new Set(state.registros.map(r => String(r.fecha).slice(0,7)).filter(p => p.length===7))).sort();

    const hayFiltros = f.persona || f.rutina || f.sector || f.periodo;

    const heroHTML = `
      <div class="rc-ind-hero">
        <div class="rc-ind-hero-top">
          <div>
            <div class="rc-ind-eyebrow">Escorial · Sistema de Producción Escorial</div>
            <h2 class="rc-ind-title">Indicadores · Confirmación de Rutinas</h2>
          </div>
          <div class="rc-ind-logos">
            <img src="${LOGO_SRC}" style="filter:brightness(0) invert(1);height:20px;" alt="Escorial"/>
            <div class="rc-banner-logo-divider"></div>
            <img src="${SPE_LOGO_SRC}" style="height:32px;" alt="SPE"/>
          </div>
        </div>
        <div class="rc-ind-kpis">
          <div class="rc-ind-kpi"><div class="n">${ind.total}</div><div class="l">Confirmaciones</div></div>
          <div class="rc-ind-kpi accent"><div class="n">${ind.puntajePromedio!==null ? ind.puntajePromedio : '—'}</div><div class="l">Puntaje promedio (0–20)</div></div>
          <div class="rc-ind-kpi green"><div class="n">${ind.pctCerradas!==null ? ind.pctCerradas+'%' : '—'}</div><div class="l">Acciones cerradas</div></div>
          <div class="rc-ind-kpi"><div class="n">${ind.personas}</div><div class="l">Personas evaluadas</div></div>
          <div class="rc-ind-kpi"><div class="n">${ind.sectores}</div><div class="l">Sectores activos</div></div>
        </div>
      </div>
    `;

    const segmentadoresHTML = `
      <div class="rc-ind-segmentadores">
        <div class="rc-ind-seg-row">
          <span class="rc-ind-seg-label">Persona</span>
          <div class="rc-ind-chips" id="chipsPersona">
            ${personasTodas.map(p => `<button class="rc-ind-chip ${f.persona===p?'active':''}" data-tipo="persona" data-valor="${esc(p)}">${esc(p)}</button>`).join('')}
          </div>
        </div>
        <div class="rc-ind-seg-row">
          <span class="rc-ind-seg-label">Rutina</span>
          <div class="rc-ind-chips" id="chipsRutina">
            ${rutinasTodas.map(k => `<button class="rc-ind-chip ${f.rutina===k?'active':''}" data-tipo="rutina" data-valor="${k}" style="${f.rutina===k?`background:${RUTINAS[k].color.ink};border-color:${RUTINAS[k].color.ink};`:''}">${esc(RUTINAS[k].nombre)}</button>`).join('')}
          </div>
        </div>
        <div class="rc-ind-seg-row">
          <span class="rc-ind-seg-label">Sector</span>
          <div class="rc-ind-chips" id="chipsSector">
            ${sectoresTodos.map(s => `<button class="rc-ind-chip ${f.sector===s?'active':''}" data-tipo="sector" data-valor="${esc(s)}">${esc(s)}</button>`).join('')}
          </div>
        </div>
        <div class="rc-ind-seg-row">
          <span class="rc-ind-seg-label">Período</span>
          <div class="rc-ind-chips" id="chipsPeriodo">
            ${periodosTodos.map(p => {
              const [y,m] = p.split('-');
              const label = `${NOMBRES_MES[parseInt(m,10)-1]} ${y}`;
              return `<button class="rc-ind-chip ${f.periodo===p?'active':''}" data-tipo="periodo" data-valor="${p}">${label}</button>`;
            }).join('')}
          </div>
        </div>
        ${hayFiltros ? `<button class="dte-btn dte-btn-ghost" id="btnLimpiarFiltros" style="margin-top:4px;">✕ Limpiar filtros</button>` : ''}
      </div>
    `;

    const toolbarHTML = `
      <div class="rc-ind-toolbar">
        <button class="dte-btn dte-btn-ghost" id="btnFullscreen">⛶ Pantalla completa</button>
        <button class="dte-btn dte-btn-ghost" id="btnVolverInd">← Volver al listado</button>
      </div>
    `;

    if(sinDatosGlobal){
      root.innerHTML = `
        ${heroHTML}
        ${toolbarHTML}
        <div class="dte-empty">Todavía no hay registros cargados para calcular indicadores.</div>
      `;
      document.getElementById('btnVolverInd').onclick = () => { state.dashTab = 'todas'; render(); };
      document.getElementById('btnFullscreen').onclick = () => toggleFullscreen();
      return;
    }

    const sinDatosFiltrados = regsFiltrados.length === 0;

    const chartsHTML = sinDatosFiltrados ? `
      <div class="dte-empty">No hay registros que coincidan con los filtros elegidos.</div>
    ` : `
      <div class="rc-ind-grid">
        <div class="rc-ind-chartcard wide">
          <div class="rc-ind-chart-title">Evolución del puntaje promedio (por semana)</div>
          <canvas id="chartEvolucion" height="90"></canvas>
        </div>
        <div class="rc-ind-chartcard">
          <div class="rc-ind-chart-title">Puntaje promedio por rutina <span class="rc-ind-hint">(tocá una barra para filtrar)</span></div>
          <canvas id="chartRutinas" height="230"></canvas>
        </div>
        <div class="rc-ind-chartcard">
          <div class="rc-ind-chart-title">Estado de las acciones</div>
          <canvas id="chartAcciones" height="230"></canvas>
        </div>
        <div class="rc-ind-chartcard">
          <div class="rc-ind-chart-title">Confirmaciones por sector <span class="rc-ind-hint">(tocá una barra para filtrar)</span></div>
          <canvas id="chartSectores" height="230"></canvas>
        </div>
        <div class="rc-ind-chartcard">
          <div class="rc-ind-chart-title">Personas <span class="rc-ind-hint">(tocá un nombre para filtrar)</span></div>
          <div id="topPersonasList"></div>
        </div>
      </div>
    `;

    root.innerHTML = `
      ${heroHTML}
      ${segmentadoresHTML}
      ${toolbarHTML}
      ${chartsHTML}
    `;

    document.getElementById('btnVolverInd').onclick = () => { state.dashTab = 'todas'; render(); };
    document.getElementById('btnFullscreen').onclick = () => toggleFullscreen();
    if(document.getElementById('btnLimpiarFiltros')){
      document.getElementById('btnLimpiarFiltros').onclick = () => { state.indFiltros = { persona:null, rutina:null, sector:null, periodo:null }; render(); };
    }
    root.querySelectorAll('.rc-ind-chip').forEach(chip => {
      chip.onclick = () => toggleFiltroIndicador(chip.dataset.tipo, chip.dataset.valor);
    });

    if(sinDatosFiltrados) return;

    const topList = document.getElementById('topPersonasList');
    topList.innerHTML = ind.topPersonas.map(p => `
      <div class="rc-ind-person-row ${f.persona===p.nombre?'active':''}" data-persona="${esc(p.nombre)}">
        <span class="rc-ind-person-name">${esc(p.nombre)}</span>
        <span class="rc-ind-person-meta">${p.n} confirmación(es)${p.promedio!==null ? ' · ' + p.promedio + '/20' : ''}</span>
      </div>
    `).join('') || `<p style="font-size:12.5px;color:var(--ink-soft);">Sin datos suficientes.</p>`;
    topList.querySelectorAll('[data-persona]').forEach(row => {
      row.onclick = () => toggleFiltroIndicador('persona', row.dataset.persona);
    });

    dibujarGraficos(ind);
  }

  function toggleFullscreen(){
    const el = document.getElementById('dteRoot');
    if(!document.fullscreenElement){
      if(el.requestFullscreen) el.requestFullscreen();
    }else{
      if(document.exitFullscreen) document.exitFullscreen();
    }
  }

  function dibujarGraficos(ind){
    destroyCharts();
    if(typeof Chart === 'undefined') return;

    Chart.defaults.font.family = "'IBM Plex Sans', sans-serif";
    Chart.defaults.color = '#64748B';

    const ctxEvo = document.getElementById('chartEvolucion');
    if(ctxEvo && ind.semanasOrdenadas.length){
      const labels = ind.semanasOrdenadas.map(k => fmtDate(k));
      const data = ind.semanasOrdenadas.map(k => Math.round((ind.porSemana[k].suma/ind.porSemana[k].n)*10)/10);
      chartInstances.evolucion = new Chart(ctxEvo, {
        type: 'line',
        data: { labels, datasets: [{
          label: 'Puntaje promedio (0-20)', data,
          borderColor: '#14304F', backgroundColor: 'rgba(20,48,79,0.08)',
          fill: true, tension: 0.35,
          pointBackgroundColor: '#E38B4B', pointBorderColor: '#E38B4B', pointRadius: 4,
          borderWidth: 2.5,
        }]},
        options: {
          plugins: { legend: { display: false } },
          scales: { y: { min:0, max:20 } },
          responsive: true, maintainAspectRatio: true,
        }
      });
    }

    const ctxRut = document.getElementById('chartRutinas');
    if(ctxRut){
      const keys = Object.keys(ind.porRutina);
      const labels = keys.map(k => RUTINAS[k].nombre);
      const data = keys.map(k => Math.round((ind.porRutina[k].suma/ind.porRutina[k].n)*10)/10);
      const colors = keys.map(k => RUTINAS[k].color.ink);
      chartInstances.rutinas = new Chart(ctxRut, {
        type: 'bar',
        data: { labels, datasets: [{ data, backgroundColor: colors, borderRadius: 6, maxBarThickness: 26 }] },
        options: {
          indexAxis: 'y',
          plugins: { legend: { display:false } },
          scales: { x: { min:0, max:20 } },
          onClick: (evt, elements) => {
            if(!elements.length) return;
            const key = keys[elements[0].index];
            toggleFiltroIndicador('rutina', key);
          },
          onHover: (evt, elements) => { evt.native.target.style.cursor = elements.length ? 'pointer' : 'default'; },
        }
      });
    }

    const ctxAcc = document.getElementById('chartAcciones');
    if(ctxAcc){
      chartInstances.acciones = new Chart(ctxAcc, {
        type: 'doughnut',
        data: {
          labels: ['Abiertas','En proceso','Cerradas'],
          datasets: [{ data: [ind.abiertas, ind.enProceso, ind.cerradas], backgroundColor: ['#B3403A','#E38B4B','#1D7A42'] }]
        },
        options: { plugins: { legend: { position:'bottom' } } }
      });
    }

    const ctxSec = document.getElementById('chartSectores');
    if(ctxSec){
      const entries = Object.entries(ind.porSector).sort((a,b)=>b[1]-a[1]).slice(0,8);
      const labels = entries.map(e=>e[0]);
      chartInstances.sectores = new Chart(ctxSec, {
        type: 'bar',
        data: { labels, datasets: [{ data: entries.map(e=>e[1]), backgroundColor:'#2E5FA3', borderRadius:6, maxBarThickness: 34 }] },
        options: {
          plugins:{legend:{display:false}}, scales:{ y:{ ticks:{precision:0} } },
          onClick: (evt, elements) => {
            if(!elements.length) return;
            const label = labels[elements[0].index];
            toggleFiltroIndicador('sector', label);
          },
          onHover: (evt, elements) => { evt.native.target.style.cursor = elements.length ? 'pointer' : 'default'; },
        }
      });
    }
  }

  // ── Dashboard ───────────────────────────────────────────────────────
  function renderDashboard(){
    if(state.dashTab === 'indicadores') return renderIndicadores();

    const errorBanner = state.loadError
      ? `<div class="dte-alert">⚠ No se pudo conectar con la API: ${esc(state.loadError)}. Revisá API_URL en app.js y que el Worker de Cloudflare esté desplegado y con el secreto DATABASE_URL cargado.</div>`
      : '';

    const tabsHTML = `
      <div class="rc-tabs">
        <button class="rc-tab ${state.dashTab==='todas'?'active':''}" id="tabTodas">Todas</button>
        <button class="rc-tab ${state.dashTab==='evolucion'?'active':''}" id="tabEvolucion">Evolución por persona</button>
        <button class="rc-tab ${state.dashTab==='indicadores'?'active':''}" id="tabIndicadores">📊 Indicadores</button>
      </div>
    `;

    let body = '';
    let tablaParaDescargar = [];

    if(state.dashTab === 'todas'){
      if(state.registros.length === 0){
        body = `<div class="dte-empty">Todavía no hay registros cargados.</div>`;
      }else{
        body = state.registros.map(r => timelineItemHTML(r)).join('');
        tablaParaDescargar = state.registros;
      }
    }else{
      const tipoOpciones = Object.keys(RUTINAS).map(k => `<option value="${k}" ${state.filtroTipo===k?'selected':''}>${RUTINAS[k].codigo} · ${RUTINAS[k].nombre}</option>`).join('');
      const registrosPorTipo = !state.filtroTipo ? state.registros
        : state.filtroTipo === 'FEEDBACK' ? state.registros.filter(r => r.tipo === 'feedback')
        : state.registros.filter(r => r.rutina_codigo === RUTINAS[state.filtroTipo].codigo);

      const nombresPorTipo = Array.from(new Set(registrosPorTipo.map(r => r.evaluado).filter(Boolean))).sort();
      const personaOpciones = nombresPorTipo.map(n => `<option value="${esc(n)}" ${state.filtroPersona===n?'selected':''}>${esc(n)}</option>`).join('');

      body = `
        <div class="rc-filter-row">
          <div class="dte-field">
            <label class="dte-label">Tipo de práctica</label>
            <select class="dte-select" id="selTipo">
              <option value="">Todas las prácticas</option>
              <option value="FEEDBACK" ${state.filtroTipo==='FEEDBACK'?'selected':''}>Feedback aislado</option>
              ${tipoOpciones}
            </select>
          </div>
          <div class="dte-field">
            <label class="dte-label">Persona</label>
            <select class="dte-select" id="selPersona">
              <option value="">Elegí una persona…</option>
              ${personaOpciones}
            </select>
          </div>
        </div>
      `;

      const filtrados = state.filtroPersona ? registrosPorTipo.filter(r => r.evaluado === state.filtroPersona) : [];
      if(state.filtroPersona){
        const abiertas = filtrados.reduce((n,r)=> n + (r.acciones||[]).filter(a=>a.estado!=='cerrada').length, 0);
        const cerradas = filtrados.reduce((n,r)=> n + (r.acciones||[]).filter(a=>a.estado==='cerrada').length, 0);
        body += `
          <div class="dte-stats">
            <div class="dte-stat"><div class="dte-stat-n">${filtrados.length}</div><div class="dte-stat-l">Registros</div></div>
            <div class="dte-stat"><div class="dte-stat-n" style="color:var(--orange-soft-ink)">${abiertas}</div><div class="dte-stat-l">Acciones abiertas/proceso</div></div>
            <div class="dte-stat"><div class="dte-stat-n" style="color:var(--green-soft-ink)">${cerradas}</div><div class="dte-stat-l">Acciones cerradas</div></div>
          </div>
          ${filtrados.length ? filtrados.map(r => timelineItemHTML(r)).join('') : `<div class="dte-empty">Sin registros para esta persona.</div>`}
        `;
        tablaParaDescargar = filtrados;
      }
    }

    const toolbarHTML = tablaParaDescargar.length ? `<div class="rc-toolbar"><button class="dte-btn dte-btn-ghost" id="btnCSV">Descargar tabla (CSV)</button></div>` : '';

    root.innerHTML = `
      ${bannerHTML()}
      ${contextoHTML('Registros guardados de rutinas y feedback')}
      ${errorBanner}
      <button class="dte-btn dte-btn-primary dte-btn-block dte-new-btn" id="btnNuevo">+ Nuevo registro</button>
      ${tabsHTML}
      ${toolbarHTML}
      <div id="dashBody">${body}</div>
      <p class="dte-share-note">Registro compartido — visible para todos los que usan esta app.</p>
    `;

    document.getElementById('btnNuevo').onclick = () => { state.view='inicio'; render(); };
    document.getElementById('tabTodas').onclick = () => { state.dashTab='todas'; render(); };
    document.getElementById('tabEvolucion').onclick = () => { state.dashTab='evolucion'; render(); };
    document.getElementById('tabIndicadores').onclick = () => { state.dashTab='indicadores'; render(); };
    if(document.getElementById('selTipo')){
      document.getElementById('selTipo').onchange = (e) => { state.filtroTipo = e.target.value || null; state.filtroPersona = null; render(); };
    }
    if(document.getElementById('selPersona')){
      document.getElementById('selPersona').onchange = (e) => { state.filtroPersona = e.target.value || null; render(); };
    }
    if(document.getElementById('btnCSV')){
      document.getElementById('btnCSV').onclick = () => descargarCSV(tablaParaDescargar);
    }
    root.querySelectorAll('.rc-timeline-item').forEach(el => {
      el.onclick = () => { state.detailId = el.dataset.id; state.detalleEditando = false; state.view = 'detalle'; render(); };
    });
  }

  function descargarCSV(registros){
    const headers = ['Fecha','Tipo de práctica','Evaluado','Evaluador','Sector','Puntaje obtenido','Puntaje máximo','Acciones abiertas','Acciones en proceso','Acciones cerradas'];
    const filas = registros.map(r => {
      const acciones = r.acciones || [];
      return [
        fmtDate(r.fecha),
        r.tipo === 'feedback' ? 'Feedback aislado' : `${r.rutina_codigo} - ${r.rutina_nombre}`,
        r.evaluado || '', r.evaluador || '', r.sector || '',
        r.puntaje_obtenido ?? '', r.puntaje_maximo ?? '',
        acciones.filter(a=>a.estado==='abierta').length,
        acciones.filter(a=>a.estado==='en_proceso').length,
        acciones.filter(a=>a.estado==='cerrada').length,
      ];
    });
    const csvEsc = (v) => `"${String(v).replace(/"/g,'""')}"`;
    const csv = [headers, ...filas].map(row => row.map(csvEsc).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `confirmaciones_${todayISO()}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function rutinaColorFor(r){
    if(r.rutina_codigo){
      const key = Object.keys(RUTINAS).find(k => RUTINAS[k].codigo === r.rutina_codigo);
      if(key) return RUTINAS[key].color;
    }
    return { bg: '#F1EFE8', ink: '#5F5E5A' };
  }

  function timelineItemHTML(r){
    const pct = (r.puntaje_maximo && r.puntaje_maximo > 0) ? Math.round(100 * r.puntaje_obtenido / r.puntaje_maximo) : null;
    const acciones = r.acciones || [];
    const pendientes = acciones.filter(a => a.estado !== 'cerrada').length;
    const color = rutinaColorFor(r);
    return `
      <div class="rc-timeline-item" data-id="${r.id}" style="background:${color.bg};border-left-color:${color.ink};">
        <div class="rc-timeline-top">
          <span class="rc-timeline-code" style="color:${color.ink};">${r.tipo === 'feedback' ? 'FEEDBACK' : r.rutina_codigo}</span>
          <span class="rc-timeline-date" style="color:${color.ink};">${fmtDate(r.fecha)}</span>
        </div>
        <div class="rc-timeline-name" style="color:${color.ink};">${esc(r.evaluado) || '—'}</div>
        <div class="rc-timeline-tipo" style="color:${color.ink};">${r.tipo === 'feedback' ? 'Feedback aislado (SICA)' : esc(r.rutina_nombre)}</div>
        <div class="rc-timeline-meta" style="color:${color.ink};">
          ${esc(r.sector) || 'sin sector'}
          ${pct!==null ? ` · Puntaje ${r.puntaje_obtenido}/${r.puntaje_maximo} (${pct}%)` : ''}
          ${acciones.length ? ` · ${acciones.length} acción(es)${pendientes ? `, ${pendientes} pendiente(s)` : ''}` : ''}
        </div>
      </div>
    `;
  }

  // ── Detalle ─────────────────────────────────────────────────────────
  function renderDetalle(){
    const r = state.registros.find(x => x.id === state.detailId);
    if(!r){ state.view = 'dashboard'; return render(); }
    const pct = (r.puntaje_maximo && r.puntaje_maximo > 0) ? Math.round(100 * r.puntaje_obtenido / r.puntaje_maximo) : null;
    const pctClass = pct===null ? '' : (pct>=80?'good':pct>=50?'mid':'low');
    const rutinaKey = Object.keys(RUTINAS).find(k => RUTINAS[k].codigo === r.rutina_codigo);
    const rutina = rutinaKey ? RUTINAS[rutinaKey] : null;
    const editando = state.detalleEditando;

    const itemsHTML = (r.items||[]).length ? `
      <div class="dte-panel">
        ${groupByCategoria(r.items).map(g => `
          <div class="rc-cat-block">
            <div class="rc-cat-title">${esc(g.categoria)}</div>
            ${g.items.map(it => `
              <div class="rc-item-row">
                <span class="rc-item-text">${esc(it.item)}${it.observacion ? `<div class="dte-detail-obs">${esc(it.observacion)}</div>` : ''}</span>
                <span class="dte-badge ${it.valor===true||((typeof it.valor==='number')&&it.valor===it.max)?'n1':''}" style="font-size:12px;">${typeof it.valor==='boolean' ? (it.valor?'Sí':'No') : (it.valor==null?'—':`${it.valor}/${it.max}`)}</span>
              </div>
            `).join('')}
          </div>
        `).join('')}
      </div>
    ` : '';

    const finalQ = r.verificacion_final ? `
      <div class="rc-final-q"><b>${r.verificacion_final === 'si' ? '✓ Personal capacitado para operar solo' : '✗ Todavía no capacitado para operar solo'}</b></div>
    ` : '';

    const reconocimientoHTML = r.reconocimiento_positivo ? `
      <div class="dte-panel" style="border-color:var(--green-soft-ink);background:linear-gradient(180deg,var(--green-soft-bg) 0%, #fff 60%);">
        <div class="rc-cat-title" style="border:none;padding:0;margin-bottom:8px;color:var(--green-soft-ink);">★ Reconocimiento positivo</div>
        <p style="margin:0;">${esc(r.reconocimiento_positivo)}</p>
      </div>
    ` : '';

    const sicaHTML = `
      <div class="dte-panel">
        <div class="rc-cat-title" style="border:none;padding:0;margin-bottom:12px;">Feedback SICA</div>
        ${r.sica_situacion ? `<p><b>S:</b> ${esc(r.sica_situacion)}</p>` : ''}
        ${r.sica_impacto ? `<p><b>I:</b> ${esc(r.sica_impacto)}</p>` : ''}
        ${r.sica_causa ? `<p><b>C:</b> ${esc(r.sica_causa)}</p>` : ''}
        ${r.sica_accion ? `<p><b>A:</b> ${esc(r.sica_accion)}</p>` : ''}
      </div>
    `;

    const extraHTML = (r.resumen_feedback || r.aprendizajes || r.oportunidades_mejora) ? `
      <div class="dte-panel">
        ${r.resumen_feedback ? `<p><b>Resumen de feedback:</b> ${esc(r.resumen_feedback)}</p>` : ''}
        ${r.aprendizajes ? `<p><b>Aprendizajes:</b> ${esc(r.aprendizajes)}</p>` : ''}
        ${r.oportunidades_mejora ? `<p><b>Oportunidades de mejora:</b> ${esc(r.oportunidades_mejora)}</p>` : ''}
      </div>
    ` : '';

    const acciones = r.acciones || [];
    const accionesHTML = `
      <div class="dte-panel">
        <div class="rc-cat-title" style="border:none;padding:0;margin-bottom:12px;">Acciones</div>
        ${acciones.length === 0 ? `<p style="font-size:12.5px;color:var(--ink-soft);">Sin acciones registradas.</p>` : acciones.map((a,i) => `
          <div class="rc-accion-row">
            <span class="rc-accion-texto" style="font-size:13px;">${esc(a.texto)}</span>
            <select class="rc-accion-estado estado-${a.estado}" data-i="${i}">
              <option value="abierta" ${a.estado==='abierta'?'selected':''}>Abierta</option>
              <option value="en_proceso" ${a.estado==='en_proceso'?'selected':''}>En proceso</option>
              <option value="cerrada" ${a.estado==='cerrada'?'selected':''}>Cerrada</option>
            </select>
          </div>
          ${a.estado==='cerrada' && a.cerrada_en ? `<p style="font-size:10.5px;color:var(--ink-faint);margin:-4px 0 8px;">Cerrada el ${fmtDate(a.cerrada_en)}</p>` : ''}
        `).join('')}
      </div>
    `;

    root.innerHTML = `
      ${bannerHTML(r.tipo==='feedback' ? null : rutinaColorFor(r).ink)}
      ${contextoHTML(r.tipo==='feedback' ? 'Feedback aislado' : `${r.rutina_codigo} · ${r.rutina_nombre}`, r.tipo==='feedback' ? null : rutinaColorFor(r).ink)}
      ${pct!==null ? `
        <div class="rc-score-summary"><span class="rc-score-big">${r.puntaje_obtenido}</span><span class="rc-score-max">/ ${r.puntaje_maximo}</span></div>
        <span class="rc-score-pct ${pctClass}">${pct}%</span>
      ` : ''}
      ${finalQ}
      <div class="dte-panel">
        ${editando ? `
          <div class="dte-field">
            <label class="dte-label">${rutina ? rutina.rolEvaluado : 'Evaluado'}</label>
            <input class="dte-input" id="editEvaluado" value="${esc(r.evaluado)}"/>
          </div>
          <div class="dte-field">
            <label class="dte-label">${rutina ? rutina.rolEvaluador : 'Evaluador'}</label>
            <input class="dte-input" id="editEvaluador" value="${esc(r.evaluador)}"/>
          </div>
          <div class="dte-row2">
            <div class="dte-field">
              <label class="dte-label">Sector</label>
              <input class="dte-input" id="editSector" value="${esc(r.sector)}"/>
            </div>
            <div class="dte-field">
              <label class="dte-label">Fecha</label>
              <input class="dte-input" type="date" id="editFecha" value="${r.fecha ? String(r.fecha).slice(0,10) : ''}"/>
            </div>
          </div>
          ${rutina && rutina.pideOperacion ? `
            <div class="dte-row2">
              <div class="dte-field">
                <label class="dte-label">Operación</label>
                <input class="dte-input" id="editOperacion" value="${esc(r.operacion)}"/>
              </div>
              <div class="dte-field">
                <label class="dte-label">Turno</label>
                <input class="dte-input" id="editTurno" value="${esc(r.turno)}"/>
              </div>
            </div>
          ` : ''}
          <p style="font-size:11.5px;color:var(--ink-faint);margin:4px 0 0;">Esto corrige los datos de identificación (nombre, sector, fecha). Las respuestas y el puntaje del formulario no se editan acá.</p>
        ` : `
          <div class="dte-summary-row"><span class="dte-summary-k">${esc(r.evaluado)}</span><span class="dte-summary-v">evaluado</span></div>
          <div class="dte-summary-row"><span class="dte-summary-k">Evaluador</span><span class="dte-summary-v">${esc(r.evaluador) || '—'}</span></div>
          <div class="dte-summary-row"><span class="dte-summary-k">Sector</span><span class="dte-summary-v">${esc(r.sector) || '—'}</span></div>
          <div class="dte-summary-row"><span class="dte-summary-k">Fecha</span><span class="dte-summary-v">${fmtDate(r.fecha)}</span></div>
          ${r.operacion ? `<div class="dte-summary-row"><span class="dte-summary-k">Operación</span><span class="dte-summary-v">${esc(r.operacion)}</span></div>` : ''}
          ${r.turno ? `<div class="dte-summary-row"><span class="dte-summary-k">Turno</span><span class="dte-summary-v">${esc(r.turno)}</span></div>` : ''}
        `}
      </div>
      ${itemsHTML}
      ${reconocimientoHTML}
      ${sicaHTML}
      ${extraHTML}
      ${accionesHTML}
      <div class="dte-nav">
        <button class="dte-btn dte-btn-ghost" id="btnBack">${editando ? 'Cancelar' : '← Volver'}</button>
        ${editando
          ? `<button class="dte-btn dte-btn-primary" id="btnGuardarEdicion">Guardar cambios</button>`
          : `<button class="dte-btn dte-btn-primary" id="btnDescargarForm">Descargar formulario</button>`
        }
      </div>
      ${!editando ? `
        <div class="dte-nav" style="margin-top:10px;">
          <button class="dte-btn dte-btn-ghost dte-btn-block" id="btnEditar">✎ Editar datos</button>
        </div>
        <div class="dte-nav" style="margin-top:10px;">
          <button class="dte-btn dte-btn-danger dte-btn-block" id="btnDelete">Eliminar registro</button>
        </div>
      ` : ''}
    `;
    document.getElementById('btnBack').onclick = () => {
      if(editando){ state.detalleEditando = false; render(); }
      else { state.view='dashboard'; render(); }
    };
    if(editando){
      document.getElementById('btnGuardarEdicion').onclick = async () => {
        const patch = {
          evaluado: document.getElementById('editEvaluado').value.trim(),
          evaluador: document.getElementById('editEvaluador').value.trim(),
          sector: document.getElementById('editSector').value.trim(),
          fecha: document.getElementById('editFecha').value || r.fecha,
        };
        if(!patch.evaluado){ alert('El nombre de la persona evaluada no puede quedar vacío.'); return; }
        if(document.getElementById('editOperacion')) patch.operacion = document.getElementById('editOperacion').value.trim();
        if(document.getElementById('editTurno')) patch.turno = document.getElementById('editTurno').value.trim();
        const ok = await actualizarRegistro(r.id, patch);
        if(!ok) return;
        state.detalleEditando = false;
        await loadRegistros();
      };
    }else{
      document.getElementById('btnEditar').onclick = () => { state.detalleEditando = true; render(); };
      document.getElementById('btnDescargarForm').onclick = () => descargarFormulario(r);
      document.getElementById('btnDelete').onclick = async () => {
        if(!confirm('¿Eliminar este registro de forma permanente?')) return;
        const ok = await borrarRegistro(r.id);
        if(!ok) return;
        state.view='dashboard'; await loadRegistros();
      };
    }
    root.querySelectorAll('[data-i]').forEach(sel => {
      sel.onchange = async (e) => {
        const i = parseInt(sel.dataset.i,10);
        const nuevoEstado = e.target.value;
        const nuevasAcciones = acciones.slice();
        nuevasAcciones[i] = { ...nuevasAcciones[i], estado: nuevoEstado, cerrada_en: nuevoEstado === 'cerrada' ? todayISO() : null };
        sel.className = 'rc-accion-estado estado-' + nuevoEstado;
        const ok = await actualizarRegistro(r.id, { acciones: nuevasAcciones });
        if(ok) await loadRegistros();
      };
    });
  }

  function descargarFormulario(r){
    const rutinaKey = Object.keys(RUTINAS).find(k => RUTINAS[k].codigo === r.rutina_codigo);
    const rutina = rutinaKey ? RUTINAS[rutinaKey] : null;
    const pct = (r.puntaje_maximo && r.puntaje_maximo > 0) ? Math.round(100 * r.puntaje_obtenido / r.puntaje_maximo) : null;
    const esChecklist = rutina ? rutina.tipo === 'checklist' : false;
    const logoAbs = new URL(LOGO_SRC, window.location.href).href;

    // Tabla principal: categoría en celda azul fusionada a la izquierda + ítems a la derecha
    const gruposHTML = (r.items||[]).length ? groupByCategoria(r.items).map(g => `
      ${g.items.map((it, i) => `
        <tr>
          ${i === 0 ? `<td class="fi-catcell" rowspan="${g.items.length}">${esc(g.categoria)}</td>` : ''}
          <td class="fi-itemtext">${esc(it.item)}</td>
          ${esChecklist ? `
            <td class="fi-checkbox ${it.valor===true ? 'marcado' : ''}">SI</td>
            <td class="fi-checkbox ${it.valor===false ? 'marcado' : ''}">NO</td>
          ` : `
            <td class="fi-numbox">${it.max}</td>
            <td class="fi-numbox">${it.valor==null ? '—' : it.valor}</td>
          `}
          <td class="fi-obscell">${it.observacion ? esc(it.observacion) : ''}</td>
        </tr>
      `).join('')}
    `).join('') : '';

    const tablaHeaderCols = esChecklist
      ? `<th class="fi-thnum">SI</th><th class="fi-thnum">NO</th>`
      : `<th class="fi-thnum">Máximo</th><th class="fi-thnum">Real</th>`;

    const itemsHTML = gruposHTML ? `
      <table class="fi-main">
        <thead><tr><th colspan="2"></th>${tablaHeaderCols}<th>Observaciones</th></tr></thead>
        <tbody>${gruposHTML}</tbody>
      </table>
    ` : '';

    const finalQ = r.verificacion_final ? `
      <table class="fi-finaltable"><tr>
        <td class="fi-finallabel">${esc(rutina ? rutina.preguntaFinal : 'Verificación final')}</td>
        <td class="fi-checkbox ${r.verificacion_final==='si' ? 'marcado' : ''}" style="width:60px;">SI</td>
        <td class="fi-checkbox ${r.verificacion_final==='no' ? 'marcado' : ''}" style="width:60px;">NO</td>
      </tr></table>
    ` : '';

    const puntajeHTML = pct!==null ? `
      <table class="fi-puntajetable"><tr>
        <td class="fi-puntajelabel">Puntaje</td>
        <td class="fi-puntajebox">
          <span class="fi-preal">${r.puntaje_obtenido}</span><span class="fi-pslash">/</span><span class="fi-pmax">${r.puntaje_maximo}</span>
        </td>
        <td class="fi-puntajepct">${pct}%</td>
      </tr></table>
    ` : '';

    const sicaRows = [
      { l:'S', label:'Situación - Oportunidad de Mejora', val:r.sica_situacion, color:'#2E5FA3' },
      { l:'I', label:'Impacto de la situación observada', val:r.sica_impacto, color:'#E38B4B' },
      { l:'C', label:'Causa - Motivos que originan lo observado', val:r.sica_causa, color:'#1E7A6C' },
      { l:'A', label:'Acciones para mejorar la situación', val:r.sica_accion, color:'#5F5E5A', shaded:true },
    ];
    const sicaHTML = `
      <table class="fi-sicatable">
        ${sicaRows.map(row => `
          <tr class="${row.shaded ? 'fi-sica-shaded' : ''}">
            <td class="fi-sicaletter" style="background:${row.color};">${row.l}</td>
            <td class="fi-sicacontent">
              <div class="fi-sicalabel">${row.label}</div>
              <div class="fi-sicatext">${esc(row.val) || ''}</div>
            </td>
          </tr>
        `).join('')}
      </table>
    `;

    const extraHTML = (r.resumen_feedback || r.aprendizajes || r.oportunidades_mejora) ? `
      <table class="fi-extratable">
        ${r.resumen_feedback ? `<tr><td class="fi-extralabel">Resumen de feedback</td><td>${esc(r.resumen_feedback)}</td></tr>` : ''}
        ${r.aprendizajes ? `<tr><td class="fi-extralabel">Aprendizajes</td><td>${esc(r.aprendizajes)}</td></tr>` : ''}
        ${r.oportunidades_mejora ? `<tr><td class="fi-extralabel">Oportunidades de mejora</td><td>${esc(r.oportunidades_mejora)}</td></tr>` : ''}
      </table>
    ` : '';

    const accionesHTML = (r.acciones && r.acciones.length) ? `
      <table class="fi-accionestable">
        <thead><tr><th>Acción</th><th style="width:110px;">Estado</th></tr></thead>
        <tbody>${r.acciones.map(a => `<tr><td>${esc(a.texto)}</td><td>${a.estado === 'abierta' ? 'Abierta' : a.estado==='en_proceso' ? 'En proceso' : 'Cerrada'}</td></tr>`).join('')}</tbody>
      </table>
    ` : '';

    const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"/><title>${r.rutina_codigo || 'Feedback'} — ${esc(r.evaluado)}</title>
<style>
  @page { margin: 12mm; }
  *{ box-sizing:border-box; }
  body{ font-family: Arial, Helvetica, sans-serif; color:#1B2733; font-size:11px; margin:0; }
  table{ border-collapse:collapse; width:100%; table-layout:fixed; }

  .fi-headtable{ border:2px solid #14304F; margin-bottom:0; }
  .fi-headtable td{ border:1px solid #14304F; padding:8px 10px; vertical-align:middle; }
  .fi-logo-cell{ width:150px; text-align:center; }
  .fi-logo-cell img{ height:28px; }
  .fi-title-cell{ text-align:center; }
  .fi-title-cell .l1{ font-size:15px; font-weight:bold; color:#14304F; letter-spacing:0.02em; }
  .fi-title-cell .l2{ font-size:13px; font-weight:bold; color:#14304F; text-transform:uppercase; }
  .fi-code-cell{ width:140px; text-align:center; font-weight:bold; font-size:11px; color:#14304F; }
  .fi-code-cell .rev{ font-weight:normal; font-size:10px; }
  .fi-code-cell .fecha{ font-weight:normal; font-size:10px; }

  .fi-fieldstable{ margin-top:6px; }
  .fi-fieldstable td{ border:1px solid #14304F; padding:5px 8px; font-size:11px; }
  .fi-flabel{ width:110px; font-weight:bold; background:#F1EFE8; }
  .fi-fval{ width:auto; }

  .fi-main{ margin-top:10px; font-size:10.5px; }
  .fi-main thead th{ border:1px solid #14304F; background:#F1EFE8; padding:4px 6px; font-size:9.5px; text-transform:uppercase; }
  .fi-thnum{ width:52px; text-align:center; }
  .fi-main td{ border:1px solid #14304F; padding:5px 7px; vertical-align:middle; }
  .fi-catcell{ width:90px; background:#14304F; color:#fff; font-weight:bold; text-align:center; vertical-align:middle; font-size:11px; }
  .fi-itemtext{ width:auto; word-wrap:break-word; overflow-wrap:break-word; }
  .fi-numbox{ width:52px; text-align:center; font-weight:bold; }
  .fi-checkbox{ width:36px; text-align:center; font-weight:bold; color:#B7B2A3; }
  .fi-checkbox.marcado{ background:#DCEEFB; color:#14304F; }
  .fi-obscell{ width:150px; font-size:9.5px; color:#5F5E5A; font-style:italic; word-wrap:break-word; overflow-wrap:break-word; }

  .fi-finaltable{ margin-top:10px; }
  .fi-finaltable td{ border:1px solid #14304F; padding:6px 8px; }
  .fi-finallabel{ font-weight:bold; }

  .fi-puntajetable{ margin-top:12px; }
  .fi-puntajetable td{ border:2px solid #14304F; padding:10px; vertical-align:middle; }
  .fi-puntajelabel{ width:100px; font-weight:bold; font-size:13px; text-align:center; }
  .fi-puntajebox{ width:140px; text-align:center; font-size:26px; font-weight:bold; color:#14304F; }
  .fi-pslash{ margin:0 4px; color:#B7B2A3; }
  .fi-puntajepct{ text-align:center; font-size:15px; font-weight:bold; color:#1E7A6C; }

  .fi-sicatable{ margin-top:14px; border:1px solid #D6D1C2; }
  .fi-sicatable tr{ border-bottom:1px solid #D6D1C2; }
  .fi-sicaletter{ width:40px; color:#fff; font-size:20px; font-weight:bold; text-align:center; vertical-align:middle; }
  .fi-sicacontent{ padding:8px 12px; }
  .fi-sica-shaded .fi-sicacontent{ background:#F1EFE8; }
  .fi-sicalabel{ font-size:8.5px; text-transform:uppercase; letter-spacing:0.03em; color:#8B9187; margin-bottom:3px; }
  .fi-sicatext{ font-size:11px; }

  .fi-extratable{ margin-top:10px; }
  .fi-extratable td{ border:1px solid #D6D1C2; padding:6px 10px; font-size:10.5px; }
  .fi-extralabel{ width:150px; font-weight:bold; background:#F1EFE8; }

  .fi-accionestable{ margin-top:12px; }
  .fi-accionestable th{ background:#14304F; color:#fff; text-align:left; padding:6px 10px; font-size:10.5px; }
  .fi-accionestable td{ border:1px solid #D6D1C2; padding:6px 10px; font-size:10.5px; }

  @media print { .fi-noprint { display:none; } }
</style>
</head><body>
  <button class="fi-noprint" onclick="window.print()" style="margin-bottom:14px;padding:8px 16px;">Imprimir / Guardar como PDF</button>

  <table class="fi-headtable">
    <tr>
      <td class="fi-logo-cell"><img src="${logoAbs}" alt="Escorial"/></td>
      <td class="fi-title-cell">
        <div class="l1">CONFIRMACIÓN DE RUTINA</div>
        <div class="l2">${r.tipo === 'feedback' ? 'FEEDBACK AISLADO (SICA)' : esc((rutina ? rutina.nombre : r.rutina_nombre).toUpperCase())}</div>
      </td>
      <td class="fi-code-cell">
        ${r.rutina_codigo ? `<div>${r.rutina_codigo}</div>` : ''}
        ${rutina ? `<div class="rev">Rev.${rutina.rev}</div>` : ''}
        <div class="fecha">${fmtDate(r.fecha)}</div>
      </td>
    </tr>
  </table>

  <table class="fi-fieldstable">
    <tr>
      <td class="fi-flabel">${rutina ? rutina.rolEvaluado : 'Evaluado'}</td>
      <td class="fi-fval">${esc(r.evaluado) || '—'}</td>
      <td class="fi-flabel">Fecha</td>
      <td class="fi-fval">${fmtDate(r.fecha)}</td>
    </tr>
    <tr>
      <td class="fi-flabel">${rutina ? rutina.rolEvaluador : 'Evaluador'}</td>
      <td class="fi-fval">${esc(r.evaluador) || '—'}</td>
      <td class="fi-flabel">${r.operacion ? 'Operación' : 'Área'}</td>
      <td class="fi-fval">${r.operacion ? esc(r.operacion) : (esc(r.sector) || '—')}</td>
    </tr>
    ${(r.operacion && r.turno) ? `
    <tr>
      <td class="fi-flabel">Sector</td>
      <td class="fi-fval">${esc(r.sector) || '—'}</td>
      <td class="fi-flabel">Turno</td>
      <td class="fi-fval">${esc(r.turno)}</td>
    </tr>` : ''}
  </table>

  ${itemsHTML}
  ${finalQ}
  ${puntajeHTML}
  ${sicaHTML}
  ${extraHTML}
  ${accionesHTML}
</body></html>`;

    const win = window.open('', '_blank');
    if(!win){ alert('El navegador bloqueó la ventana nueva. Habilitá los popups para este sitio y volvé a intentar.'); return; }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  function groupByCategoria(items){
    const map = {};
    const order = [];
    items.forEach(it => {
      if(!map[it.categoria]){ map[it.categoria] = []; order.push(it.categoria); }
      map[it.categoria].push(it);
    });
    return order.map(c => ({ categoria: c, items: map[c] }));
  }

  loadRegistros();
})();
