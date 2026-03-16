export const translations = {
  es: {
    landing: {
      hero: {
        badge: "ARKHA NUCLEUS V2.5 ●",
        tagline: "La infraestructura digital para el comercio internacional de commodities",
        subtitle: "Centralize your import operations. Validate certificates with AI before the ship sails. Protect your money with escrow.",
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
      audit: "Auditoría Universal",
      logout: "Cerrar Sesión",
      admin: "Administración",
      sync: "Sincronizar Datos",
      solar: "Modo Solar",
      lunar: "Modo Lunar",
      language: "Idioma"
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
      },
      score: {
        label: "ARKHA SCORE",
        mtcRate: "% MTC APROBADOS",
        ops: "OPS",
        verified: "VERIFICADO",
        review: "EN REVISIÓN",
        critical: "RIESGO ALTO"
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
          bol: "Bill of Lading",
          packing_list: "Packing List",
          co: "Certificado de Origen",
          pedimento: "Pedimento Aduanal",
          coq: "Certificado de Calidad (CoQ)",
          msds: "Ficha MSDS (Químicos)",
          fitosanitario: "Cert. Fitosanitario",
          factory_invoice: "Factura de Fabricante"
        },
        preview: {
          download: "DESCARGAR",
          analyze: "ANALIZAR IA"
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
      },
      risk: {
        title: "INTELIGENCIA DE RIESGO",
        subtitle: "Checklist de cumplimiento documental",
        origin: "Coincidencia de origen",
        heat: "Heat Number presente",
        recency: "Vigencia (<3 años)",
        seal: "Sello/Firma digital",
        asiaAlert: "ORIGEN ASIÁTICO DETECTADO: RIESGO DE TRIANGULACIÓN",
        asiaDesc: "Posible sanción antidumping. Revisar certificados de molino originales."
      }
    },
    audit: { 
      title: "Compliance Agent",
      subtitle: "Terminal de Auditoría ARKHA v2.5",
      newAudit: "NUEVA AUDITORÍA",
      newBtn: "NUEVA AUDITORÍA",
      noAudits: "SIN AUDITORÍAS ACTIVAS",
      noAuditsDesc: "Inicia un nuevo expediente técnico para validación industrial.",
      card: {
        status: "ESTADO",
        updated: "ACTUALIZADO"
      },
      detail: {
        notFound: "AUDIT NOT FOUND",
        back: "VOLVER",
        reexecute: "RE-EJECUTAR IA",
        findings: "HALLAZGOS DE AUDITORÍA",
        findingsDesc: "Discrepancias críticas detectadas por el motor ARKHA.",
        repo: "REPOSITORIO DE EVIDENCIAS",
        addDoc: "AÑADIR_DOC",
        history: "HISTORIAL VIVO"
      }
    },
    wizard: {
      title: "NUEVA OPERACIÓN",
      subtitle: "PASO {step} DE 2: CONFIGURACIÓN DE NODO",
      fields: {
        title: "TÍTULO DEL TRATO",
        titlePlaceholder: "Ej: Suministro Acero Q2",
        commodity: "COMMODITY",
        commodityPlaceholder: "Ej: Placa A36",
        counterpart: "CONTRAPARTE",
        counterpartPlaceholder: "Nombre de la empresa",
        amount: "VALOR ESTIMADO (USD)",
        transport: "MODO DE TRANSPORTE"
      },
      btns: {
        back: "VOLVER",
        next: "SIGUIENTE",
        create: "ACTIVAR DEAL ROOM"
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
        syncPrompt: "Sincronice un certificado industrial para validación.",
        downloadBtn: "DESCARGAR REPORTE PDF"
      },
      labels: {
        carbon: "CARBONO",
        manganese: "MANGANESO",
        phosphorus: "FÓSFORO",
        sulfur: "AZUFRE",
        silicon: "SILICIO",
        api_gravity: "GRAVEDAD API",
        viscosity: "VISCOSIDAD",
        density: "DENSIDAD",
        heat: "Heat Number",
        supplier: "Proveedor",
        standard: "Norma",
        country: "País Origen"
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
      syncing: "Sincronizando Terminal...",
      tagline: "La infraestructura para el comercio internacional de commodities",
      orgPlaceholder: "Ej: Aceros Industriales S.A."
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
      audit: "Universal Audit",
      logout: "Logout",
      admin: "Administration",
      sync: "Sync Data",
      solar: "Solar Mode",
      lunar: "Lunar Mode",
      language: "Language"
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
      },
      score: {
        label: "ARKHA SCORE",
        mtcRate: "MTC APPROVAL RATE",
        ops: "OPS",
        verified: "VERIFIED",
        review: "IN REVIEW",
        critical: "HIGH RISK"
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
          bol: "Bill of Lading",
          packing_list: "Packing List",
          co: "Certificate of Origin",
          pedimento: "Customs Pedimento",
          coq: "Cert of Quality (CoQ)",
          msds: "MSDS Sheet",
          fitosanitario: "Phytosanitary Cert",
          factory_invoice: "Factory Invoice"
        },
        preview: {
          download: "DOWNLOAD",
          analyze: "AI ANALYZE"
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
        step4: "PAGO_LIBERADO",
        inspectBtn: "START TECHNICAL INSPECTION",
        settleBtn: "AUTHORIZE FINAL SETTLEMENT"
      },
      risk: {
        title: "RISK INTELLIGENCE",
        subtitle: "Documentary compliance checklist",
        origin: "Origin Match",
        heat: "Heat Number Present",
        recency: "Validity (<3 years)",
        seal: "Seal/Digital Signature",
        asiaAlert: "ASIAN ORIGIN DETECTED: TRIANGULATION RISK",
        asiaDesc: "Possible antidumping sanction. Review original mill test certificates."
      }
    },
    audit: { 
      title: "Compliance Agent",
      subtitle: "ARKHA Audit Terminal v2.5",
      newAudit: "NEW AUDIT",
      newBtn: "NEW AUDIT",
      noAudits: "NO ACTIVE AUDITS",
      noAuditsDesc: "Start a new technical file for industrial validation.",
      card: {
        status: "STATUS",
        updated: "UPDATED"
      },
      detail: {
        notFound: "AUDIT NOT FOUND",
        back: "BACK",
        reexecute: "RE-EXECUTE AI",
        findings: "AUDIT FINDINGS",
        findingsDesc: "Critical discrepancies detected by the ARKHA engine.",
        repo: "EVIDENCE REPOSITORY",
        addDoc: "ADD_DOC",
        history: "LIVE HISTORY"
      }
    },
    wizard: {
      title: "NEW OPERATION",
      subtitle: "STEP {step} OF 2: NODE CONFIGURATION",
      fields: {
        title: "DEAL TITLE",
        titlePlaceholder: "Ex: Q2 Steel Supply",
        commodity: "COMMODITY",
        commodityPlaceholder: "Ex: A36 Plate",
        counterpart: "COUNTERPART",
        counterpartPlaceholder: "Company name",
        amount: "ESTIMATED VALUE (USD)",
        transport: "TRANSPORT MODE"
      },
      btns: {
        back: "BACK",
        next: "NEXT",
        create: "ACTIVATE DEAL ROOM"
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
        syncPrompt: "Sync an industrial certificate for validation.",
        downloadBtn: "DOWNLOAD PDF REPORT"
      },
      labels: {
        carbon: "CARBON",
        manganese: "MANGANESE",
        phosphorus: "PHOSPHORUS",
        sulfur: "SULFUR",
        silicon: "SILICON",
        api_gravity: "API GRAVITY",
        viscosity: "VISCOSITY",
        density: "DENSIDAD",
        heat: "Heat Number",
        supplier: "Supplier",
        standard: "Standard",
        country: "Country Origin"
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
      syncing: "Syncing Terminal...",
      tagline: "The infrastructure for international commodity trading",
      orgPlaceholder: "Ex: Industrial Steels Inc."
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
