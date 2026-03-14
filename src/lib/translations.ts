export const translations = {
  es: {
    landing: {
      hero: {
        badge: "ARKHA NUCLEUS V2.5 ●",
        tagline: "La infraestructura digital para el comercio internacional de commodities",
        subtitle: "Centraliza tus operaciones de importación. Valida certificados con IA antes de que zarpe el barco. Protege tu dinero con escrow.",
        demoBtn: "SOLICITAR DEMO →",
        accessBtn: "VER LA PLATAFORMA"
      },
      stats: {
        vol: "$500B+",
        volLabel: "Volumen de commodities en México",
        time: "72hrs",
        timeLabel: "Reducción en trámites",
        acc: "99.8%",
        accLabel: "Precisión Compliance AI"
      },
      problem: {
        title: "El problema que nadie ha resuelto",
        text: "Las empresas importadoras de México manejan operaciones de cientos de miles de dólares con WhatsApp y Excel. Documentos perdidos. Pagos sin garantía. Certificados falsos que pasan aduana. Eso termina con ARKHA."
      },
      modules: {
        deals: { title: "Deal Rooms", desc: "Gestiona cada operación en un espacio centralizado con trazabilidad completa en el Ledger." },
        compliance: { title: "Compliance AI", desc: "Valida certificados MTC con IA en 10 segundos. Detecta fraudes antes de que zarpe el barco." },
        escrow: { title: "Escrow", desc: "Tu dinero protegido hasta que el material llegue correcto a tu almacén." },
        market: { title: "Commodity Market", desc: "Encuentra proveedores verificados con historial real de operaciones." }
      },
      forWhom: {
        title: "¿Para quién es ARKHA?",
        card1: "Constructoras que importan acero",
        card2: "Maquiladoras que importan materiales",
        card3: "Distribuidores de commodities"
      },
      cta: {
        title: "¿Importas commodities en México?",
        subtitle: "Agenda una demo de 20 minutos y te mostramos la plataforma en vivo.",
        btn: "AGENDAR DEMO GRATUITA"
      }
    },
    nav: {
      solutions: "Soluciones",
      platform: "Plataforma",
      why: "¿Por qué ARKHA?",
      marketplace: "Terminal de Commodities",
      deals: "Deal Rooms",
      logistics: "Monitor Logístico",
      login: "Acceso Institucional",
      activate: "ACTIVAR NÚCLEO"
    },
    sidebar: {
      control: "Centro de Control",
      deals: "Operaciones (Deal Rooms)",
      marketplace: "Commodities Market",
      agent: "Agente de Cumplimiento",
      border: "Operaciones de Frontera",
      audit: "Auditoría Universal",
      branding: "Personalización",
      payments: "Liquidación",
      logout: "Cerrar Sesión",
      settings: "Configuración",
      language: "Idioma",
      admin: "Administración",
      sync: "Sincronizar Datos",
      solar: "Modo Solar",
      lunar: "Modo Lunar"
    },
    dashboard: { 
      title: "CENTRO DE CONTROL",
      welcome: "Bienvenido de vuelta. Tu red opera sin incidencias.",
      systemActive: "SISTEMA ACTIVO",
      synced: "SINCRONIZADO",
      liveHistory: "Historial Vivo",
      liveHistoryDesc: "Eventos críticos detectados en la red global",
      newOp: "NUEVA OPERACIÓN",
      config: "CONFIGURACIÓN",
      stats: {
        activeCommodities: "COMMODITIES ACTIVOS",
        marketNow: "En el mercado ahora",
        integrity: "INTEGRIDAD DE RED",
        latency: "Latencia optimizada",
        escrow: "SALDO EN CUSTODIA",
        guaranteed: "Fondos garantizados",
        activeOps: "OPERACIONES ACTIVAS",
        negotiation: "En negociación"
      }
    },
    marketplace: {
      title: "Commodity Terminal",
      subtitle: "Global B2B Trading Hub",
      search: "BUSCAR COMMODITIES, GRADOS O PROVEEDORES...",
      rfq: "SOLICITAR RFQ",
      syncMarket: "SINCRONIZAR CON ARKHA NUCLEUS",
      noMarket: "MERCADO NO SINCRONIZADO",
      noMarketDesc: "No se han detectado nodos de commodities activos en tu red local.",
      openDeal: "OPEN DEAL",
      details: {
        port: "PUERTO",
        incoterm: "INCOTERM",
        moq: "MIN. ORDER",
        leadTime: "LEAD TIME"
      }
    },
    dealRoom: {
      id: "ID",
      counterpart: "CONTRAPARTE",
      chat: "CHAT ROOM",
      auditIA: "AUDITORÍA IA",
      actionRequired: "ACCIÓN REQUERIDA: FONDEAR OPERACIÓN",
      actionDesc: "DEPOSITA EN EL ESCROW DE ARKHA PARA ACTIVAR LOS NODOS DE LOGÍSTICA.",
      fundBtn: "FONDEAR",
      status: {
        funded: "OPERACIÓN FONDEADA • ESPERANDO INSPECCIÓN",
        inspection: "INSPECCIÓN EN CURSO • VALIDANDO DATOS MTC",
        settled: "OPERACIÓN LIQUIDADA • FLUJO CONCLUIDO"
      },
      kpis: {
        value: "VALOR OPERACIÓN",
        logistics: "LOGÍSTICA",
        docs: "DOCUMENTOS",
        verification: "VERIFICACIÓN IA"
      },
      library: {
        title: "BIBLIOTECA DE DOCUMENTOS",
        upload: "SUBIR_DOC",
        colDoc: "DOCUMENTO",
        colStatus: "ESTADO IA",
        colActions: "ACCIONES",
        types: {
          contract: "Contrato",
          invoice: "Factura Comercial",
          mtc: "Cert. de Calidad (MTC)",
          bol: "Bill of Lading"
        }
      },
      ledger: {
        title: "HISTORIAL [LEDGER]",
        synced: "SINCRONIZADO",
        init: "INICIALIZANDO LEDGER"
      },
      escrow: {
        title: "FLUJO FINANCIERO [ESCROW]",
        step1: "ESCROW_INIT",
        step2: "FONDOS_DEPOSITADOS",
        step3: "DOCS_VALIDADOS",
        step4: "PAGO_LIBERADO",
        inspectBtn: "INICIAR INSPECCIÓN TÉCNICA",
        settleBtn: "AUTORIZAR LIQUIDACIÓN FINAL"
      }
    },
    compliance: {
      title: "Compliance Agent",
      subtitle: "Terminal de Auditoría ARKHA v2.5",
      newAudit: "NUEVA AUDITORÍA",
      tabs: {
        file: "ARCHIVO",
        camera: "CÁMARA"
      },
      upload: "SUBIR CERTIFICADO",
      progress: "PROGRESS_LEDGER",
      analyzing: "Analizando certificado...",
      steps: {
        entities: "Extrayendo entidades...",
        analysis: "Analizando composición química...",
        risk: "Generando reporte de riesgo..."
      },
      results: {
        title: "Inteligencia Extraída",
        subtitle: "Reporte Institucional ARKHA.",
        entities: "ENTIDADES",
        material: "MATERIAL",
        technical: "ANÁLISIS TÉCNICO",
        discrepancies: "Motor de Discrepancias",
        obsDetected: "observaciones detectadas",
        strategy: "Análisis de Riesgo y Estrategia",
        recommendation: "RECOMENDACIÓN PROFESIONAL",
        terminalReady: "Terminal Lista",
        syncPrompt: "Sincronice un certificado industrial para validación."
      },
      labels: {
        carbon: "CARBONO",
        manganese: "MANGANESO",
        phosphorus: "FÓSFORO",
        sulfur: "AZUFRE",
        silicon: "SILICIO",
        api_gravity: "GRAVEDAD API",
        viscosity: "VISCOSIDAD",
        density: "DENSIDAD"
      }
    },
    audit: {
      title: "Auditoría Universal",
      subtitle: "Gestión de expedientes y cumplimiento institucional.",
      newBtn: "NUEVA AUDITORÍA",
      search: "Buscar por referencia, proveedor o riesgo...",
      noAudits: "Sin Auditorías Activas",
      noAuditsDesc: "Comienza una nueva auditoría técnica para validar el cumplimiento de tus operaciones.",
      card: {
        updated: "ACTUALIZADO",
        status: "Estado"
      },
      detail: {
        notFound: "AUDIT NOT FOUND",
        back: "BACK TO LIST",
        reexecute: "RE-RUN AUDIT",
        findings: "Critical Findings",
        findingsDesc: "Automated analysis from ARKHA Compliance engine.",
        repo: "Audit Repository",
        addDoc: "Add Document",
        history: "Live History"
      }
    },
    wizard: {
      title: "NUEVA OPERACIÓN",
      subtitle: "CONFIGURACIÓN DE DEAL ROOM • PASO {step} DE 2",
      fields: {
        title: "Título de la Operación",
        titlePlaceholder: "EJ: SUMINISTRO ACERO Q2 - TERNIUM",
        commodity: "Commodity",
        commodityPlaceholder: "STEEL PLATES",
        counterpart: "Contraparte",
        counterpartPlaceholder: "ENTERPRISE NAME",
        amount: "Monto de Operación (USD)",
        transport: "Modo de Transporte"
      },
      btns: {
        back: "ANTERIOR",
        next: "SIGUIENTE",
        create: "CREAR DEAL ROOM"
      }
    },
    auth: {
      login: {
        title: "ACCESO ARKHA",
        subtitle: "Bienvenido de vuelta",
        email: "Email corporativo",
        password: "Contraseña",
        remember: "Recordar sesión",
        btn: "ENTRAR A LA RED",
        noAccount: "¿No tienes cuenta? Registrarse"
      },
      register: {
        title: "REGISTRO INSTITUCIONAL",
        subtitle: "Accede a la red ARKHA",
        orgName: "Razón Social / Empresa",
        rfc: "RFC (ID Fiscal)",
        email: "Email corporativo",
        password: "Contraseña",
        profile: "Perfil de Operación",
        btn: "ACTIVAR NODO ARKHA",
        hasAccount: "¿Ya tienes cuenta? Iniciar sesión",
        profiles: {
          buyer: "Comprador Industrial",
          importer: "Importador de Commodities",
          supplier: "Proveedor / Exportador",
          broker: "Agente Aduanal",
          distributor: "Distribuidor"
        }
      }
    },
    common: {
      onboarding: "Registro Institucional",
      orgName: "Razón Social / Empresa",
      orgPlaceholder: "Ej: Aceros Industriales S.A.",
      orgType: "Perfil de Operación",
      buyer: "Comprador (Industrial)",
      seller: "Vendedor (Distribuidor/Molino)",
      logistics: "Logistics Operator",
      activateNode: "ACTIVAR NODO ARKHA",
      accessTerminal: "ACCEDER A LA PLATAFORMA",
      syncing: "Sincronizando Terminal...",
      tagline: "La infraestructura para el comercio internacional de commodities"
    },
    system: {
      error: {
        title: "INCIDENCIA TÉCNICA DETECTADA",
        desc: "Se ha interrumpido el flujo de datos. El sistema está intentando reconectar los nodos.",
        btn: "REINTENTAR CONEXIÓN"
      },
      notFound: {
        title: "RECURSO NO ENCONTRADO",
        desc: "La dirección solicitada no corresponde a un nodo activo en la red ARKHA.",
        btn: "VOLVER AL CENTRO DE CONTROL"
      }
    }
  },
  en: {
    landing: {
      hero: {
        badge: "ARKHA NUCLEUS V2.5 ●",
        tagline: "The digital infrastructure for international commodity trading",
        subtitle: "Centralize your import operations. Validate certificates with AI before the ship sails. Protect your money with escrow.",
        demoBtn: "REQUEST DEMO →",
        accessBtn: "VIEW PLATFORM"
      },
      stats: {
        vol: "$500B+",
        volLabel: "Commodity volume in Mexico",
        time: "72hrs",
        timeLabel: "Reduction in paperwork",
        acc: "99.8%",
        accLabel: "Compliance AI Precision"
      },
      problem: {
        title: "The problem no one has solved",
        text: "Commodity importers in Mexico manage operations of hundreds of thousands of dollars with WhatsApp and Excel. Lost documents. No guaranteed payments. Fake certificates that pass customs. That ends with ARKHA."
      },
      modules: {
        deals: { title: "Deal Rooms", desc: "Manage every operation in a centralized space with complete traceability on the Ledger." },
        compliance: { title: "Compliance AI", desc: "Validate MTC certificates with AI in 10 seconds. Detect fraud before the ship sails." },
        escrow: { title: "Escrow", desc: "Your money protected until the material reaches your warehouse correctly." },
        market: { title: "Commodity Market", desc: "Find verified suppliers with real trade history." }
      },
      forWhom: {
        title: "Who is ARKHA for?",
        card1: "Construction companies importing steel",
        card2: "Manufacturers importing materials",
        card3: "Commodity distributors"
      },
      cta: {
        title: "Do you import commodities in Mexico?",
        subtitle: "Schedule a 20-minute demo and we'll show you the platform live.",
        btn: "SCHEDULE FREE DEMO"
      }
    },
    nav: {
      solutions: "Solutions",
      platform: "Platform",
      why: "Why ARKHA?",
      marketplace: "Commodity Terminal",
      deals: "Trade Deal Rooms",
      logistics: "Logistics Monitor",
      login: "Institutional Access",
      activate: "ACTIVATE CORE"
    },
    sidebar: {
      control: "Control Center",
      deals: "Active Trade Deals",
      marketplace: "Commodity Market",
      agent: "Compliance Agent",
      border: "Border Operations",
      audit: "Universal Audit",
      branding: "Personalization",
      payments: "Settlement",
      logout: "Logout",
      settings: "Settings",
      language: "Language",
      admin: "Administration",
      sync: "Sync Data",
      solar: "Solar Mode",
      lunar: "Lunar Mode"
    },
    dashboard: { 
      title: "CONTROL CENTER",
      welcome: "Welcome back. Your network is operating smoothly.",
      systemActive: "SYSTEM ACTIVE",
      synced: "SYNCED",
      liveHistory: "Live History",
      liveHistoryDesc: "Critical events detected in the global network",
      newOp: "NEW OPERATION",
      config: "SETTINGS",
      stats: {
        activeCommodities: "ACTIVE COMMODITIES",
        marketNow: "In the market now",
        integrity: "NETWORK INTEGRITY",
        latency: "Optimized latency",
        escrow: "ESCROW BALANCE",
        guaranteed: "Guaranteed funds",
        activeOps: "ACTIVE OPERATIONS",
        negotiation: "In negotiation"
      }
    },
    marketplace: {
      title: "Commodity Terminal",
      subtitle: "Global B2B Trading Hub",
      search: "SEARCH COMMODITIES, GRADES OR SUPPLIERS...",
      rfq: "REQUEST RFQ",
      syncMarket: "SYNC WITH ARKHA NUCLEUS",
      noMarket: "MARKET NOT SYNCED",
      noMarketDesc: "No active commodity nodes detected in your local network.",
      openDeal: "OPEN DEAL",
      details: {
        port: "PORT",
        incoterm: "INCOTERM",
        moq: "MIN. ORDER",
        leadTime: "LEAD TIME"
      }
    },
    dealRoom: {
      id: "ID",
      counterpart: "COUNTERPART",
      chat: "CHAT ROOM",
      auditIA: "AI AUDIT",
      actionRequired: "ACTION REQUIRED: FUND OPERATION",
      actionDesc: "DEPOSIT INTO ARKHA ESCROW TO ACTIVATE LOGISTICS NODES.",
      fundBtn: "FUND",
      status: {
        funded: "OPERATION FUNDED • AWAITING INSPECTION",
        inspection: "INSPECTION IN PROGRESS • VALIDATING MTC DATA",
        settled: "OPERATION SETTLED • FLOW CONCLUDED"
      },
      kpis: {
        value: "OPERATION VALUE",
        logistics: "LOGISTICS",
        docs: "DOCUMENTS",
        verification: "AI VERIFICATION"
      },
      library: {
        title: "DOCUMENT LIBRARY",
        upload: "UPLOAD_DOC",
        colDoc: "DOCUMENT",
        colStatus: "AI STATUS",
        colActions: "ACTIONS",
        types: {
          contract: "Contract",
          invoice: "Commercial Invoice",
          mtc: "Quality Cert (MTC)",
          bol: "Bill of Lading"
        }
      },
      ledger: {
        title: "HISTORY [LEDGER]",
        synced: "SYNCED",
        init: "INITIALIZING LEDGER"
      },
      escrow: {
        title: "FINANCIAL FLOW [ESCROW]",
        step1: "ESCROW_INIT",
        step2: "FUNDS_DEPOSITED",
        step3: "DOCS_VALIDATED",
        step4: "PAYMENT_RELEASED",
        inspectBtn: "START TECHNICAL INSPECTION",
        settleBtn: "AUTHORIZE FINAL SETTLEMENT"
      }
    },
    compliance: {
      title: "Compliance Agent",
      subtitle: "ARKHA Audit Terminal v2.5",
      newAudit: "NEW AUDIT",
      tabs: {
        file: "FILE",
        camera: "CAMERA"
      },
      upload: "UPLOAD CERTIFICATE",
      progress: "PROGRESS_LEDGER",
      analyzing: "Analyzing certificate...",
      steps: {
        entities: "Extracting entities...",
        analysis: "Analyzing chemical composition...",
        risk: "Generating risk report..."
      },
      results: {
        title: "Extracted Intelligence",
        subtitle: "ARKHA Institutional Report.",
        entities: "ENTITIES",
        material: "MATERIAL",
        technical: "TECHNICAL ANALYSIS",
        discrepancies: "Discrepancy Engine",
        obsDetected: "observations detected",
        strategy: "Risk & Strategy Analysis",
        recommendation: "PROFESSIONAL RECOMMENDATION",
        terminalReady: "Terminal Ready",
        syncPrompt: "Sync an industrial certificate for validation."
      },
      labels: {
        carbon: "CARBON",
        manganese: "MANGANESE",
        phosphorus: "PHOSPHORUS",
        sulfur: "SULFUR",
        silicon: "SILICON",
        api_gravity: "API GRAVITY",
        viscosity: "VISCOSITY",
        density: "DENSENSITY"
      }
    },
    audit: {
      title: "Universal Audit",
      subtitle: "Institutional records and compliance management.",
      newBtn: "NEW AUDIT",
      search: "Search by reference, supplier or risk...",
      noAudits: "No Active Audits",
      noAuditsDesc: "Start a new technical audit to validate your operations' compliance.",
      card: {
        updated: "UPDATED",
        status: "Status"
      },
      detail: {
        notFound: "AUDIT NOT FOUND",
        back: "BACK TO LIST",
        reexecute: "RE-RUN AUDIT",
        findings: "Critical Findings",
        findingsDesc: "Automated analysis from ARKHA Compliance engine.",
        repo: "Audit Repository",
        addDoc: "Add Document",
        history: "Live History"
      }
    },
    wizard: {
      title: "NEW OPERATION",
      subtitle: "DEAL ROOM SETUP • STEP {step} OF 2",
      fields: {
        title: "Operation Title",
        titlePlaceholder: "EX: STEEL SUPPLY Q2 - TERNIUM",
        commodity: "Commodity",
        commodityPlaceholder: "STEEL PLATES",
        counterpart: "Counterpart",
        counterpartPlaceholder: "ENTERPRISE NAME",
        amount: "Operation Amount (USD)",
        transport: "Transport Mode"
      },
      btns: {
        back: "PREVIOUS",
        next: "NEXT",
        create: "CREATE DEAL ROOM"
      }
    },
    auth: {
      login: {
        title: "ARKHA ACCESS",
        subtitle: "Welcome back",
        email: "Corporate email",
        password: "Password",
        remember: "Remember session",
        btn: "ENTER THE NETWORK",
        noAccount: "Don't have an account? Register"
      },
      register: {
        title: "INSTITUTIONAL REGISTRATION",
        subtitle: "Access the ARKHA network",
        orgName: "Company Name",
        rfc: "Tax ID (RFC)",
        email: "Corporate email",
        password: "Password",
        profile: "Operation Profile",
        btn: "ACTIVATE ARKHA NODE",
        hasAccount: "Already have an account? Log in",
        profiles: {
          buyer: "Industrial Buyer",
          importer: "Commodity Importer",
          supplier: "Supplier / Exporter",
          broker: "Customs Broker",
          distributor: "Distributor"
        }
      }
    },
    common: {
      onboarding: "Institutional Registration",
      orgName: "Corporate Name / Company",
      orgPlaceholder: "Ex: Industrial Steels Inc.",
      orgType: "Operation Profile",
      buyer: "Buyer (Industrial)",
      seller: "Seller (Distributor/Mill)",
      logistics: "Logistics Operator",
      activateNode: "ACTIVATE ARKHA NODE",
      accessTerminal: "ACCESS THE PLATFORM",
      syncing: "Syncing Terminal...",
      tagline: "The infrastructure for international commodity trading"
    },
    system: {
      error: {
        title: "TECHNICAL INCIDENT DETECTED",
        desc: "Data flow interrupted. System is attempting to reconnect nodes.",
        btn: "RETRY CONNECTION"
      },
      notFound: {
        title: "RESOURCE NOT FOUND",
        desc: "Requested address does not correspond to an active node in the ARKHA network.",
        btn: "BACK TO CONTROL CENTER"
      }
    }
  }
};
