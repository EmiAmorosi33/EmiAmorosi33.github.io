/**
 * Datos del portafolio de Emi Amorosi.
 *
 * COMO EDITAR TU MATERIAL REAL:
 * 1. Videos: subi el video a YouTube (puede ser publico o no listado) o Vimeo,
 *    y pega el link en `videoUrl` (ej: "https://www.youtube.com/watch?v=XXXX" o "https://vimeo.com/XXXX").
 *    Mientras `videoUrl` este vacio (""), se muestra el fotograma placeholder sin errores.
 * 2. Miniaturas / Fotogramas: guarda tus capturas en `assets/img/` en formato `.webp`
 *    (ideal ~1280px de ancho, < 200 KB) y actualiza `thumb`.
 * 3. Fotografia: agrega o reemplaza los archivos en `images` dentro de cada serie en `PHOTO_SERIES`.
 */
window.PORTFOLIO_DATA = {
  // Textos principales del inicio
  hero: {
    eyebrow: "Edición de video · Cámara · Fotografía",
    name: "Emi Amorosi",
    lead: "Montaje, registro de cámara y fotografía para videoclips, documentales, cortometrajes, películas y eventos.",
    specs: [
      { label: "Formatos", value: "Videoclips · Documentales · Cortometrajes · Películas · Casamientos" },
      { label: "Roles", value: "Edición y montaje · Operación de cámara · Corrección de color · Foto fija" },
      { label: "Herramientas", value: "DaVinci Resolve · Adobe Lightroom · Adobe Audition · Adobe Illustrator" }
    ]
  },

  // Notas cortas de cabecera por seccion
  notes: {
    reel: "Selección rápida de ritmo, cámara y color. Abrí el visor para ver la ficha completa o reproducir el reel.",
    trabajos: "Cada proyecto detalla qué rol cumplí, cómo lo trabajé y las herramientas usadas. Tocá cualquier fila para abrir el caso.",
    fotografia: "Álbumes organizados por serie o evento. Tocá cualquiera para abrir la galería completa de imágenes.",
    perfil: "Cómo trabajo entre la cámara, el montaje y la fotografía fija."
  },

  // Seccion Perfil
  profile: {
    lead: "Trabajo entre el rodaje y la isla de edición: pienso cada plano desde cómo va a cortar después y cada corte desde lo que la historia necesita respirar.",
    body: "[Placeholder para personalizar con tu voz] Me interesa participar en proyectos donde la narrativa visual y el ritmo tengan peso propio: desde videoclips y sesiones musicales hasta documentales, cortometrajes, rodajes de ficción y registros documentales de casamientos o eventos.",
    tools: [
      { label: "Edición y color", value: "DaVinci Resolve (montaje, conformado, corrección de color)" },
      { label: "Sonido", value: "Adobe Audition (limpieza de diálogos, mezcla y diseño sonoro)" },
      { label: "Fotografía", value: "Adobe Lightroom (selección, revelado y color consistente por serie)" },
      { label: "Gráfica", value: "Adobe Illustrator (títulos, placas, créditos y piezas gráficas)" },
      { label: "Disponibilidad", value: "Proyectos freelance, productoras, artistas y cobertura de eventos" }
    ]
  },

  // Configuracion de contacto (reemplazar los placeholders antes de publicar)
  contact: {
    headline: "Trabajemos juntos",
    copy: "Si tenés un videoclip, documental, cortometraje, rodaje o evento en puerta y buscás edición, cámara o fotografía, escribime directo.",
    email: "hola@emiamorosi.com", // TODO: reemplazar por tu email real
    instagram: "https://instagram.com/TU_USUARIO", // TODO: reemplazar por tu perfil real
    youtube: "https://youtube.com/@TU_CANAL", // TODO: reemplazar por tu canal real
    linkedin: "https://linkedin.com/in/TU_PERFIL", // TODO: reemplazar por tu perfil real
    cv: "assets/cv-emi-amorosi.pdf" // Reemplazar el archivo PDF cuando armes tu CV definitivo
  },

  // Showreel principal (arriba del indice de trabajos)
  showreel: {
    visible: true,
    slug: "showreel-2026",
    code: "00",
    title: "Showreel · Selección de montaje y cámara",
    genre: "Showreel",
    year: "2026",
    duration: "01:45 [Placeholder]",
    role: "Edición · Cámara · Corrección de color",
    filters: ["edicion", "camara"],
    thumb: "assets/placeholders/reel.svg",
    thumbAlt: "Cuadro de prueba para Showreel 2026 de Emi Amorosi",
    videoUrl: "", // TODO: pegar link de YouTube o Vimeo de tu reel
    client: "Selección personal",
    process:
      "[Placeholder] Compilado breve con cortes de videoclips, escenas documentales, planos de ficción y cobertura de eventos. Pensado para mostrar ritmo de montaje, criterio de color y registro en cámara en menos de dos minutos.",
    tools: ["DaVinci Resolve", "Adobe Audition", "Adobe Illustrator"],
    result: "[Placeholder] Completar cuando subas el reel definitivo (ej: duración final, año y formatos incluidos).",
    externalUrl: ""
  },

  // Indice de trabajos audiovisuales (se abre cada caso en <dialog> con ?project=slug)
  projects: [
    {
      slug: "videoclip-pulso-nocturno",
      code: "01",
      title: "[Placeholder] Videoclip — Artista / Banda",
      genre: "Videoclip",
      year: "2026",
      duration: "03:24",
      role: "Edición · Corrección de color",
      filters: ["edicion", "videoclip"],
      thumb: "assets/placeholders/videoclip-01.svg",
      thumbAlt: "Fotograma placeholder del videoclip 01",
      videoUrl: "", // TODO: pegar URL de YouTube o Vimeo
      client: "[Placeholder] Artista o productora",
      process:
        "[Placeholder] Montaje rítmico guiado por la estructura musical, sincronía de múltiples tomas y etalonaje en DaVinci Resolve buscando una paleta cálida de película sin perder detalle en sombras.",
      tools: ["DaVinci Resolve", "Adobe Audition"],
      result: "[Placeholder] Ej: Estrenado en YouTube · X reproducciones o selección en festival.",
      externalUrl: ""
    },
    {
      slug: "documental-oficios-de-ruta",
      code: "02",
      title: "[Placeholder] Documental — Historia / Territorio",
      genre: "Documental",
      year: "2026",
      duration: "14:10",
      role: "Cámara · Edición",
      filters: ["camara", "edicion", "documental"],
      thumb: "assets/placeholders/doc-02.svg",
      thumbAlt: "Fotograma placeholder del documental 02",
      videoUrl: "",
      client: "[Placeholder] Producción independiente / Institución",
      process:
        "[Placeholder] Registro en cámara con luz natural priorizando la intimidad del testimonio, armado de estructura narrativa a partir de entrevistas y limpieza/mezcla de diálogos en Audition.",
      tools: ["DaVinci Resolve", "Adobe Audition"],
      result: "[Placeholder] Ej: Proyección local, plataforma o métricas reales cuando esté publicado.",
      externalUrl: ""
    },
    {
      slug: "corto-la-ultima-toma",
      code: "03",
      title: "[Placeholder] Cortometraje — Título de ficción",
      genre: "Cortometraje",
      year: "2025",
      duration: "09:48",
      role: "Edición · Diseño gráfico de créditos",
      filters: ["edicion", "cortometraje"],
      thumb: "assets/placeholders/corto-03.svg",
      thumbAlt: "Fotograma placeholder del cortometraje 03",
      videoUrl: "",
      client: "[Placeholder] Equipo / Dirección",
      process:
        "[Placeholder] Primer armado, ajuste de ritmo dramático y silencios junto a dirección, conformado de color final en DaVinci Resolve y diseño de placas de títulos y afiche en Illustrator.",
      tools: ["DaVinci Resolve", "Adobe Illustrator", "Adobe Audition"],
      result: "[Placeholder] Ej: Selección oficial o estreno en sala / YouTube.",
      externalUrl: ""
    },
    {
      slug: "evento-casamiento-editorial",
      code: "04",
      title: "[Placeholder] Casamiento — Resumen documental",
      genre: "Evento · Casamiento",
      year: "2026",
      duration: "05:15",
      role: "Cámara · Edición · Color",
      filters: ["camara", "edicion", "eventos"],
      thumb: "assets/placeholders/boda-04.svg",
      thumbAlt: "Fotograma placeholder de cobertura de casamiento 04",
      videoUrl: "",
      client: "[Placeholder] Pareja / Evento privado",
      process:
        "[Placeholder] Cobertura discreta durante toda la jornada buscando momentos espontáneos sin dirigir poses forzadas. Edición documental alternando audio ambiente real, votos y música, con look cinematográfico.",
      tools: ["DaVinci Resolve", "Adobe Audition", "Adobe Lightroom"],
      result: "[Placeholder] Entrega de película resumen + cápsula corta para redes.",
      externalUrl: ""
    },
    {
      slug: "pelicula-asistencia-montaje",
      code: "05",
      title: "[Placeholder] Película / Largometraje — Participación",
      genre: "Película",
      year: "2025",
      duration: "78:00",
      role: "Cámara B · Asistencia de edición",
      filters: ["camara", "edicion", "pelicula"],
      thumb: "assets/placeholders/pelicula-05.svg",
      thumbAlt: "Fotograma placeholder de largometraje 05",
      videoUrl: "",
      client: "[Placeholder] Productora / Dirección",
      process:
        "[Placeholder] Sincronización de material multicámara, organización de diarios de rodaje en DaVinci Resolve, operación de segunda cámara en jornadas exteriores y apoyo en el corte de escenas.",
      tools: ["DaVinci Resolve"],
      result: "[Placeholder] Detallar rol exacto en créditos, año de estreno o festival.",
      externalUrl: ""
    },
    {
      slug: "videoclip-sesion-en-vivo",
      code: "06",
      title: "[Placeholder] Live Session / Videoclip en plano secuencia",
      genre: "Videoclip",
      year: "2026",
      duration: "04:02",
      role: "Cámara · Color",
      filters: ["camara", "videoclip"],
      thumb: "assets/placeholders/videoclip-06.svg",
      thumbAlt: "Fotograma placeholder de sesión en vivo 06",
      videoUrl: "",
      client: "[Placeholder] Banda / Estudio",
      process:
        "[Placeholder] Operación de cámara en movimiento siguiendo la interpretación sin cortes, control de exposición en escena de bajo contraste y corrección de color final respetando la atmósfera del set.",
      tools: ["DaVinci Resolve", "Adobe Audition"],
      result: "[Placeholder] Publicado en YouTube / redes del artista.",
      externalUrl: ""
    }
  ],

  // Albumes de fotografia (al abrir cada album se despliega toda su galeria)
  photoSeries: [
    {
      slug: "serie-backstage-rodaje",
      code: "ÁLBUM 01",
      title: "[Placeholder] Backstage & Foto fija de rodaje",
      category: "Rodaje · Documental",
      year: "2026",
      specs: "35mm / Digital · Luz disponible · Lightroom",
      cover: "assets/placeholders/foto-rodaje.svg",
      aspect: "3/2",
      description:
        "[Placeholder] Registro del detrás de escena durante rodajes de videoclips y cortos: equipo técnico, pausas de luz y retratos entre tomas.",
      images: [
        {
          src: "assets/placeholders/foto-rodaje.svg",
          caption: "[Placeholder 01/04] Preparación de plano en locación — reemplazar por foto .webp",
          wide: true
        },
        {
          src: "assets/placeholders/doc-02.svg",
          caption: "[Placeholder 02/04] Registro durante jornada de rodaje — reemplazar por foto .webp"
        },
        {
          src: "assets/placeholders/corto-03.svg",
          caption: "[Placeholder 03/04] Pausa entre tomas / luz natural — reemplazar por foto .webp"
        },
        {
          src: "assets/placeholders/videoclip-06.svg",
          caption: "[Placeholder 04/04] Equipo en escena — reemplazar por foto .webp"
        }
      ]
    },
    {
      slug: "serie-casamientos",
      code: "ÁLBUM 02",
      title: "[Placeholder] Casamientos y eventos sociales",
      category: "Eventos · Cobertura",
      year: "2026",
      specs: "Cobertura completa · Revelado orgánico · Lightroom",
      cover: "assets/placeholders/foto-casamiento.svg",
      aspect: "3/2",
      description:
        "[Placeholder] Fotografía documental de casamientos y celebraciones: gestos reales, detalles del ambiente y clima de fiesta sin poses rígidas.",
      images: [
        {
          src: "assets/placeholders/foto-casamiento.svg",
          caption: "[Placeholder 01/04] Momento espontáneo durante ceremonia — reemplazar por foto .webp",
          wide: true
        },
        {
          src: "assets/placeholders/boda-04.svg",
          caption: "[Placeholder 02/04] Retrato documental de los novios — reemplazar por foto .webp"
        },
        {
          src: "assets/placeholders/foto-rodaje.svg",
          caption: "[Placeholder 03/04] Detalles de ambientación y luz cálida — reemplazar por foto .webp"
        },
        {
          src: "assets/placeholders/foto-documental.svg",
          caption: "[Placeholder 04/04] Pista y cierre de festejo — reemplazar por foto .webp"
        }
      ]
    },
    {
      slug: "serie-retrato-editorial",
      code: "ÁLBUM 03",
      title: "[Placeholder] Retrato artístico / Músicos",
      category: "Retrato · Editorial",
      year: "2025",
      specs: "Retrato 4:5 · Luz natural / tungsteno · Lightroom",
      cover: "assets/placeholders/foto-retrato.svg",
      aspect: "4/5",
      description:
        "[Placeholder] Sesiones pensadas para portadas de lanzamiento, prensa de artistas y retratos personales con estética cinematográfica.",
      images: [
        {
          src: "assets/placeholders/foto-retrato.svg",
          caption: "[Placeholder 01/04] Retrato vertical 4:5 — reemplazar por foto .webp"
        },
        {
          src: "assets/placeholders/videoclip-01.svg",
          caption: "[Placeholder 02/04] Cuadro de sesión en estudio — reemplazar por foto .webp"
        },
        {
          src: "assets/placeholders/foto-retrato.svg",
          caption: "[Placeholder 03/04] Retrato de prensa con luz lateral — reemplazar por foto .webp"
        },
        {
          src: "assets/placeholders/videoclip-06.svg",
          caption: "[Placeholder 04/04] Encuadre abierto de sesión — reemplazar por foto .webp"
        }
      ]
    },
    {
      slug: "serie-ensayo-documental",
      code: "ÁLBUM 04",
      title: "[Placeholder] Ensayo fotográfico documental",
      category: "Documental · Calle",
      year: "2025",
      specs: "Serie narrativa · Color cálido / B&N · Lightroom",
      cover: "assets/placeholders/foto-documental.svg",
      aspect: "3/2",
      description:
        "[Placeholder] Serie personal de observación urbana y paisajes cotidianos trabajada como secuencia editorial.",
      images: [
        {
          src: "assets/placeholders/foto-documental.svg",
          caption: "[Placeholder 01/04] Cuadro de apertura del ensayo — reemplazar por foto .webp",
          wide: true
        },
        {
          src: "assets/placeholders/pelicula-05.svg",
          caption: "[Placeholder 02/04] Escena de calle y contraste — reemplazar por foto .webp"
        },
        {
          src: "assets/placeholders/doc-02.svg",
          caption: "[Placeholder 03/04] Detalle de textura / ambiente — reemplazar por foto .webp"
        },
        {
          src: "assets/placeholders/foto-casamiento.svg",
          caption: "[Placeholder 04/04] Cierre de secuencia — reemplazar por foto .webp"
        }
      ]
    }
  ]
};
