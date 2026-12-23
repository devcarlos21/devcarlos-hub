// Contenido del portafolio. Todo lo que aparece en el sitio sale de este archivo:
// reemplaza los datos de ejemplo por los tuyos (ver README › Customize).

export const person = {
  name: 'Jane Doe',
  fullName: 'Jane Alexandra Doe',
  role: 'Full Stack Developer',
  focus: 'con enfoque en backend y cloud',
  location: 'Tu ciudad, Tu país',
  email: 'hello@example.com',
  linkedin: 'https://www.linkedin.com/in/your-username',
  github: 'https://github.com/your-username',
  // Zona IANA para el reloj del piso Contacto, y la etiqueta que se muestra junto a él.
  timezone: 'UTC',
  timezoneLabel: 'UTC',
  pitch:
    'Diseño, construyo y opero aplicaciones web: del modelo de datos a la infraestructura que las sostiene, con seguridad desde el día uno.',
  headline: 'Construyo software que corre en producción, y lo mantengo seguro.',
  sub: 'Full Stack con enfoque en backend · Node.js · PostgreSQL · React · TypeScript · Docker. Texto de ejemplo: cuenta aquí en una o dos líneas qué construyes y para quién.',
  availability: 'Tu ciudad · Remoto',
}

export type RoomId =
  | 'perfil'
  | 'experiencia'
  | 'proyectos'
  | 'infra'
  | 'stack'
  | 'formacion'
  | 'contacto'
  | 'garage'

export interface Floor {
  id: RoomId
  level: number // 0 = planta baja
  code: string // etiqueta del piso
  label: string
  unit: string // número de departamento
  blurb: string
}

// De abajo hacia arriba
export const floors: Floor[] = [
  { id: 'garage', level: -1, code: 'B1', label: 'Pits / Garage', unit: 'B1', blurb: 'Fuera de horario de oficina' },
  { id: 'perfil', level: 0, code: 'PB', label: 'Perfil', unit: 'Lobby', blurb: 'Quién soy y qué resultados entrego' },
  { id: 'experiencia', level: 1, code: '01', label: 'Experiencia', unit: '101', blurb: 'Software en producción' },
  { id: 'proyectos', level: 2, code: '02', label: 'Proyectos', unit: '202', blurb: 'Casos de estudio' },
  { id: 'infra', level: 3, code: '03', label: 'Infra & Seguridad', unit: '303', blurb: 'Nube, servidores y seguridad' },
  { id: 'stack', level: 4, code: '04', label: 'Stack', unit: '404', blurb: 'Herramientas que domino' },
  { id: 'formacion', level: 5, code: '05', label: 'Formación', unit: '505', blurb: 'Estudios, cursos e idiomas' },
  { id: 'contacto', level: 6, code: 'PH', label: 'Contacto', unit: 'Penthouse', blurb: '¿Vacante o proyecto? Hablemos.' },
]

export const stats = [
  { value: 60, prefix: '~', suffix: '%', label: 'menos tiempo de respuesta en la API principal (ejemplo)' },
  { value: 4, prefix: '', suffix: '', label: 'módulos en producción: pedidos, inventario, facturación y reportes' },
  { value: 50, prefix: '', suffix: '+', label: 'usuarios trabajan a diario sobre la plataforma (ejemplo)' },
  { value: 99, prefix: '', suffix: '%', label: 'de disponibilidad mensual en el último año (ejemplo)' },
]

export const experience = [
  {
    role: 'Desarrolladora Full Stack',
    context: 'Empresa de ejemplo · plataforma interna de operaciones',
    place: 'Tu ciudad, Tu país',
    period: 'Ene 2024 — Actualidad',
    stack: ['Node.js', 'React', 'TypeScript', 'PostgreSQL', 'Docker'],
    points: [
      'Logro de ejemplo: migré procesos manuales en hojas de cálculo a una plataforma con 4 módulos que usa todo el equipo.',
      'Automaticé cálculos de precios y totales que antes se hacían a mano.',
      'Reduje ~60 % el tiempo de respuesta de la API con índices y reescritura de consultas.',
      'Estandaricé despliegues con Docker y CI desde GitHub Actions.',
      'Implementé respaldos automáticos fuera del servidor con restauración probada.',
      'Revisé código vía Pull Requests con Conventional Commits.',
    ],
  },
  {
    role: 'Desarrolladora Web Freelance',
    context: 'Proyectos para pequeñas empresas',
    place: 'Remoto',
    period: 'Jun 2022 — Dic 2023',
    stack: ['Next.js', 'Express', 'Prisma', 'PostgreSQL', 'Cloudflare'],
    points: [
      'Construí el sitio y el panel de reservas de un cliente de ejemplo, con avisos por correo.',
      'Publiqué los servicios detrás de un proxy con WAF y rate limiting.',
      'Endurecí servidores VPS: SSH solo por llave, firewall y parches automáticos.',
      'Configuré monitoreo de disponibilidad y de errores.',
    ],
  },
]

export const projects = [
  {
    tag: 'Plataforma interna · Producción',
    title: 'Plataforma de operaciones',
    summary:
      'Proyecto de ejemplo: un solo sistema para pedidos, inventario y facturación que reemplazó hojas de cálculo y correos.',
    did: [
      'Módulos de pedidos, inventario, facturación y reportes',
      'Roles y permisos por área',
      'Optimización de PostgreSQL con índices',
      'Despliegues con Docker y CI',
    ],
    metric: { value: '~60 %', label: 'menos tiempo de respuesta en la API' },
    stack: ['Node.js', 'React', 'TypeScript', 'PostgreSQL', 'Docker'],
  },
  {
    tag: 'Sitio web · Cliente',
    title: 'Sistema de reservas',
    summary:
      'Proyecto de ejemplo: sitio y panel de reservas para un negocio local, con confirmaciones por correo.',
    did: [
      'Calendario de reservas con disponibilidad en vivo',
      'Panel de administración',
      'Avisos por correo',
      'WAF + rate limiting en el borde',
    ],
    metric: { value: '24/7', label: 'reservas en línea sin llamadas' },
    stack: ['Next.js', 'Express', 'Prisma', 'PostgreSQL', 'Cloudflare'],
  },
  {
    tag: 'Proyecto personal · Open source',
    title: 'Herramienta de línea de comandos',
    summary: 'Proyecto de ejemplo: una CLI para automatizar tareas repetitivas del día a día.',
    did: ['CLI en TypeScript', 'Pruebas automatizadas', 'Publicada como paquete', 'Documentación con ejemplos'],
    metric: { value: '100+', label: 'descargas de ejemplo' },
    stack: ['TypeScript', 'Node.js', 'Vitest'],
  },
]

export const infraPipeline = [
  { name: 'Internet', detail: 'Usuarios y bots' },
  { name: 'Cloudflare', detail: 'WAF · bots · rate limiting' },
  { name: 'Tunnel', detail: 'Sin puertos de entrada' },
  { name: 'Proxy', detail: 'TLS y healthchecks' },
  { name: 'App + API', detail: 'API privada, nunca expuesta' },
  { name: 'PostgreSQL', detail: 'Índices · respaldos' },
]

export const hardening = [
  { title: 'SSH solo por llave', text: 'Sin contraseñas y con root deshabilitado.' },
  { title: 'Firewall cerrado', text: 'Sin puertos de entrada: todo el tráfico entra por el túnel.' },
  { title: 'Parches automáticos', text: 'Actualizaciones de seguridad desatendidas.' },
  { title: 'Monitoreo', text: 'Alertas de disponibilidad y de errores.' },
  { title: 'Respaldos fuera del servidor', text: 'Copias automáticas con procedimiento de restauración probado.' },
  { title: 'Dependencias al día', text: 'Actualizaciones periódicas para cerrar vulnerabilidades conocidas.' },
]

export const skills: { group: string; items: string[] }[] = [
  { group: 'Lenguajes', items: ['TypeScript', 'JavaScript', 'SQL', 'Python'] },
  { group: 'Backend y APIs', items: ['Node.js', 'Express', 'REST APIs', 'OpenAPI', 'Prisma'] },
  { group: 'Frontend', items: ['React', 'Next.js', 'Tailwind CSS'] },
  { group: 'Bases de datos', items: ['PostgreSQL', 'Redis', 'Optimización de consultas e índices'] },
  { group: 'DevOps y Cloud', items: ['Docker', 'Docker Compose', 'GitHub Actions', 'Linux', 'Cloudflare'] },
  { group: 'Seguridad y redes', items: ['WAF', 'Turnstile', 'DNS', 'Firewall', 'SSH', 'Hardening'] },
  { group: 'Calidad', items: ['Vitest', 'Playwright', 'Git / GitHub', 'Code review'] },
]

export const education = [
  {
    title: 'Maestría de ejemplo',
    school: 'Universidad de Ejemplo',
    period: '2025 — Actualidad',
    note: 'En curso',
  },
  {
    title: 'Ingeniería en Sistemas',
    school: 'Universidad de Ejemplo',
    period: '2018 — 2022',
    note: 'Titulada',
  },
]

export const courses = [
  { title: 'Curso de ejemplo de cloud', by: 'Plataforma de ejemplo' },
  { title: 'Curso de ejemplo de seguridad', by: 'Plataforma de ejemplo' },
  { title: 'Curso de ejemplo de bases de datos', by: 'Plataforma de ejemplo' },
]

export const languages = [
  { name: 'Español', level: 'Nativo' },
  { name: 'Inglés', level: 'Profesional' },
]

// Piso 03 — la parte de infraestructura que operas, no solo la que usas.
export const infraFocus = {
  title: 'También opero la infraestructura',
  text: 'No me quedo en el código: administro los servidores y la nube donde corre. Dimensiono recursos y cuido la disponibilidad y el rendimiento.',
  areas: [
    { title: 'Nube y VPS', text: 'Recursos, planes y costos.' },
    { title: 'Servidores', text: 'Linux: aprovisionamiento, actualizaciones y hardening.' },
    { title: 'Disponibilidad', text: 'Healthchecks, despliegues sin caída y monitoreo.' },
    { title: 'Rendimiento', text: 'Dimensionamiento de CPU, memoria y almacenamiento.' },
    { title: 'Respaldos', text: 'Copias automáticas fuera del servidor.' },
    { title: 'Redes', text: 'DNS, túneles y firewall sin puertos de entrada.' },
  ],
}

// En producción a diario vs. experiencia complementaria (para el piso Stack)
export const coreStack = ['Node.js', 'PostgreSQL', 'React', 'TypeScript', 'Docker', 'Cloudflare', 'Linux']
export const alsoWorked = [
  { name: 'Next.js', note: 'proyectos de clientes' },
  { name: 'Python', note: 'automatización' },
]

// Piso B1 — intereses fuera del trabajo. `key` elige el ícono (ver src/rooms/render/garage.ts).
export const hobbies = [
  { key: 'gt3', title: 'Automovilismo', text: 'Texto de ejemplo: cuenta qué te gusta de este interés.' },
  { key: 'rally', title: 'Rutas', text: 'Texto de ejemplo: una línea sobre lo que disfrutas.' },
  { key: '4x4', title: 'Aire libre', text: 'Texto de ejemplo: algo que hagas los fines de semana.' },
  { key: 'games', title: 'Videojuegos', text: 'Texto de ejemplo: tus géneros favoritos.' },
  { key: 'cats', title: 'Mascotas', text: 'Texto de ejemplo: preséntalas en una línea.' },
  { key: 'rock', title: 'Música', text: 'Texto de ejemplo: lo que escuchas mientras programas.' },
  { key: 'movies', title: 'Cine', text: 'Texto de ejemplo: una película que recomiendes.' },
  { key: 'food', title: 'Cocina', text: 'Texto de ejemplo: tu platillo favorito.' },
]
