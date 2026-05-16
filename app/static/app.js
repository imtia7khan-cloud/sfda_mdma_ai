const state = {
  token: localStorage.getItem("sfda_token"),
  authenticated: localStorage.getItem("sfda_authenticated") === "true",
  apiConnected: false,
  selectedApplicationId: localStorage.getItem("sfda_selected_application"),
  incompleteOnly: false,
  applications: [],
  sections: [],
  queries: [],
  documents: [],
  importPlan: [],
  baseFolderFiles: [],
  uploadStatus: {},
  deviceInfoWriteTimers: {},
  activeSectionSixDeviceId: null,
  additionalDocumentEditors: {},
  deviceAdditionalEditors: {},
  activeSettingsTab: "fields",
  editingSubcontractorId: null,
  editingApplicationProfileId: null,
  currentUser: JSON.parse(localStorage.getItem("sfda_current_user") || "null"),
  settings: {
    fieldRules: {},
    users: [],
    branding: { logo: "", favicon: "" },
    knowledgeItems: []
  },
  collapsedSections: JSON.parse(localStorage.getItem("sfda_collapsed_sections") || "{}"),
  gapsCollapsed: false,
  autoSyncEnabled: localStorage.getItem("sfda_auto_sync") === "true",
  syncInProgress: false,
};

const pageTitles = {
  dashboard: "My Drive",
  applications: "MDMA Applications",
  "technical-file": "Technical File",
  // documents page removed per user request
  ai: "AI Compliance Review",
  queries: "SFDA Deficiency Query Management",
  settings: "Settings",
  master: "SFDA MDMA Knowledge Base"
};

const masterSections = [
  ["2", "Overview", ["2.1 Country and Approval Evidence"]],
  ["3", "Administrative Information", []],
  ["4", "Design/Manufacturing Facilities and Critical Subcontractors", []],
  ["5", "Device Type", ["5.1 MD / IVD Type", "5.2 Classification"]],
  ["6", "Devices and Accessories Information", ["6.1.1 Device Brand Name", "6.1.2 Device Brief Description", "6.1.3 Difference Between Variants", "6.1.4 Classification Rationale", "6.1.5 Intended Purpose", "6.1.6 Device Description", "6.1.7 Device Models and Models Attachment", "6.1.8 Device ID", "6.1.9 Device ID Attachment", "6.1.10 GMDN Code", "6.1.11 Reusable / Single Use", "6.1.12 Sterile / Non-Sterile", "6.1.13 Labels", "6.1.14 IFU", "6.1.15 Marketing Material / Catalog"]],
  ["7", "Design and Manufacturing Information", ["7.1 Full Design and Manufacturing Processes", "7.2 Applied Parts", "7.3 Technical Specification", "7.4 Full Device Description", "7.5 User Product Software Hardware Requirements", "7.6 Design Traceability", "7.7 Design Stages Flow", "7.8 Manufacturing Processes", "7.9 Manufacturing Structure"]],
  ["8", "Quality Management System", ["8.1 Manufacturer QMS Evidence", "8.2 Recent Audit Report", "8.3 Subcontractor QMS Evidence"]],
  ["9", "Essential Principles Checklist", ["9.1 Essential Principles Checklist"]],
  ["10", "Benefit-risk Analysis and Risk Management", ["10.1 Benefit Risk Analysis and Complete Risk Management File", "10.2 Usability Validation"]],
  ["11", "Applicable Standards/National Regulations", ["11.1 Applicable Standards List", "11.2 Equivalent Compliance Justification"]],
  ["12", "Sterilization Validation", ["12.1.1 Sterile Packaging Qualification", "12.2 Sterilization Validation"]],
  ["13", "Product Verification and Validation", ["13.1 Test Results", "13.2 Biocompatibility", "13.3 Software Verification and Validation", "13.4 Shelf Life Stability", "13.5 Performance and Safety", "13.6 Clinical Evaluation", "13.7 Clinical Investigation", "13.8 PMCF", "13.9 Additional Information"]],
  ["14", "Vigilance and Post Market Surveillance", ["14.1 Post Market Surveillance Plan", "14.2 PSUR and PMS Report"]],
  ["15", "Declaration of Conformity / Other Supporting Documents", ["15.1 Declaration of Conformity", "15.2 Other Supporting Documents"]]
];

const specializedKnowledgeSources = [
  {
    id: "ophthalmic-procedure-packs",
    title: "Dossier Document List for Ophthalmic Procedure Packs",
    source_file: "Dossier Document List for Ophthalmic Procedure Packs.pdf",
    device_scope: "Ophthalmic procedure packs, MDMA-2 registration",
    regulatory_basis: [
      "Structured according to SFDA Marketing Authorization Services MDMA-2 portal sections.",
      "Procedure-pack classification follows the highest class component in the pack.",
      "Component-level evidence should capture code/model, component name, risk class, classification rationale, approval status, intended use, label justification, and legal manufacturer details."
    ],
    section_guidance: [
      { field_code: "2.1", field_name: "Country and Approval Evidence", expected: ["CE/FDA or other valid approval evidence from other jurisdictions"] },
      { field_code: "5.1", field_name: "MD / IVD Type", expected: ["MD/IVD type selection"] },
      { field_code: "5.2", field_name: "Classification", expected: ["A/B/C/D classification based on highest class component in the procedure pack"] },
      { field_code: "6.1.3", field_name: "Difference Between Variants", expected: ["Variant difference document for ophthalmic procedure pack variants"] },
      { field_code: "6.1.10", field_name: "GMDN Code", expected: ["Device/list-specific GMDN code and preferred term where available"] },
      { field_code: "6.1.13", field_name: "Labels", expected: ["Pack label and labels of each component, combined PDF acceptable"] },
      { field_code: "7.1", field_name: "Full Design and Manufacturing Processes", expected: ["Complete design and manufacturing process documents"] },
      { field_code: "8.1", field_name: "Manufacturer QMS Evidence", expected: ["Valid ISO 13485:2016 certificate or equivalent QMS evidence"] },
      { field_code: "8.2", field_name: "Recent Audit Report", expected: ["Recent QMS audit report, less than 18 months where applicable"] },
      { field_code: "9.1", field_name: "Essential Principles Checklist", expected: ["Completed MDS-REQ1 Annex 1 MD checklist with evidence mapping"] },
      { field_code: "10.1", field_name: "Benefit Risk Analysis and Complete Risk Management File", expected: ["Risk management plan, procedure, analysis, report and benefit-risk conclusion"] },
      { field_code: "11.1", field_name: "Applicable Standards List", expected: ["Applicable standards and national regulations for pack and accessories"] },
      { field_code: "12.1.1", field_name: "Sterile Packaging Qualification", expected: ["Packaging validation report", "Seal strength", "Bubble leak or dye penetration", "Transit simulation", "Accelerated aging or shelf-life package integrity", "ISO 11607 compliance declaration"] },
      { field_code: "12.2", field_name: "Sterilization Validation", expected: ["EO, gamma or steam sterilization validation", "Biological indicator studies", "Half-cycle/full-cycle report", "ISO 11135 / ISO 11137 / ISO 17665 evidence", "SAL 10^-6 justification"] },
      { field_code: "13.2", field_name: "Biocompatibility", expected: ["Biological evaluation report with patient/user-contacting materials and physical, chemical, microbiological characterization"] },
      { field_code: "13.6", field_name: "Clinical Evaluation", expected: ["CER, clinical evaluation plan, literature evaluation, author CVs and cited literature"] },
      { field_code: "13.8", field_name: "PMCF", expected: ["PMCF plan and PMCF evaluation report, or justification for not applicable"] },
      { field_code: "14.1", field_name: "Post Market Surveillance Plan", expected: ["PMS plan"] },
      { field_code: "14.2", field_name: "PSUR and PMS Report", expected: ["PSUR and PMS report"] },
      { field_code: "15.1", field_name: "Declaration of Conformity", expected: ["Signed draft Declaration of Conformity per MDS-REQ1 Annex 14"] }
    ]
  }
];

const demoItems = [
  ["6.1.1", "Device Brand Name", "complete", 100],
  ["6.1.4", "Intended Purpose", "required", 70],
  ["6.1.8", "IFUs", "gap", 35],
  ["7.3", "Technical Specification", "required", 65],
  ["8.1", "Manufacturer QMS Evidence", "complete", 95],
  ["9.1", "Essential Principles Checklist", "gap", 20],
  ["10.1", "Benefit Risk Analysis and Complete Risk Management File", "required", 55],
  ["12.2", "Sterilization Validation", "required", 45],
  ["13.3", "Software Verification and Validation", "gap", 25],
  ["14.1", "Post Market Surveillance Plan", "required", 60],
  ["15.1", "Declaration of Conformity", "complete", 90]
].map((item, index) => ({
  id: `demo-item-${index + 1}`,
  field_code: item[0],
  field_name: item[1],
  requirement_status: item[2],
  latest_analysis_status: item[2] === "gap" ? "deficient" : item[2] === "complete" ? "acceptable" : "partial",
  completion_score: item[3],
  is_not_applicable: false
}));

const demoApplication = {
  id: "demo-application",
  application_no: "MDMA-2026-001",
  application_name: "CardioSense Monitoring System",
  product_name: "CardioSense Pro",
  manufacturer_name: "Najd Medical Technologies",
  sfda_class: "Class C",
  status: "draft",
  readiness_score: 61,
  profile: {
    is_sterile: false,
    device_group_type: "single_device",
    has_software: false,
    is_electrical: true,
    is_implantable: false,
    is_reusable: false,
    has_accessories: false,
    sterilization_outsourced: false,
    clinical_evidence_type: "cer",
    device_lists: ["Primary device"],
    product_name: "CardioSense Pro",
    design_facility_same_as_legal_mfg: false,
    manufacturing_facility_same_as_legal_mfg: false,
    has_critical_subcontractors: false
  },
  subcontractors: [],
  required_items: demoItems,
  sections: masterSections.slice(4).map((section, index) => ({
    id: `section-${section[0]}`,
    section_code: section[0],
    section_name: section[1],
    completion_score: [78, 62, 95, 20, 55, 80, 45, 52, 60, 90][index] || 50
  }))
};

const documentKeywordHints = {
  "2.1": ["country approval", "approval evidence", "ce", "fda", "jurisdiction approval"],
  "5.1": ["md", "ivd", "medical device", "in vitro diagnostic", "device type"],
  "5.2": ["classification", "class a", "class b", "class c", "class d", "highest class component"],
  "6.1.1": ["brand", "trade name", "device name"],
  "6.1.2": ["brief", "summary", "overview", "description"],
  "6.1.3": ["variant", "difference", "family", "matrix"],
  "6.1.4": ["classification", "class rationale", "rule"],
  "6.1.5": ["intended", "purpose", "indication", "use environment"],
  "6.1.6": ["device description", "technical description"],
  "6.1.7": ["model", "models", "model list", "model attachment"],
  "6.1.8": ["device id", "udi", "identifier"],
  "6.1.9": ["device id attachment", "udi attachment", "identifier attachment"],
  "6.1.10": ["gmdn", "preferred term"],
  "6.1.11": ["reusable", "single use", "reuse", "number of uses"],
  "6.1.12": ["sterile", "non sterile", "sterility"],
  "6.1.13": ["label", "labels", "artwork", "pack label"],
  "6.1.14": ["ifu", "instructions for use", "user manual"],
  "6.1.15": ["catalog", "brochure", "marketing", "leaflet"],
  "8.1": ["iso 13485", "qms", "certificate"],
  "8.2": ["audit", "audit report"],
  "9.1": ["essential principles", "ep checklist", "gspr"],
  "10.1": ["risk", "iso 14971", "risk management", "benefit risk"],
  "10.2": ["usability", "human factors"],
  "11.1": ["standards", "standard list", "declaration of standards"],
  "11.2": ["equivalent", "justification", "deviation"],
  "12.1.1": ["packaging validation", "sterile packaging", "packaging qualification"],
  "12.2": ["sterilization", "sterilisation", "validation", "eo", "gamma", "steam"],
  "13.1": ["test report", "verification", "validation report"],
  "13.2": ["biocompatibility", "iso 10993", "biological evaluation"],
  "13.3": ["software", "iec 62304", "cybersecurity", "validation"],
  "13.4": ["shelf life", "stability", "aging", "transport"],
  "13.5": ["performance", "safety", "bench"],
  "13.6": ["clinical evaluation", "cer", "clinical report"],
  "13.7": ["clinical investigation", "clinical study"],
  "13.8": ["pmcf", "post market clinical follow"],
  "14.1": ["pms plan", "post market surveillance plan"],
  "14.2": ["psur", "pms report", "post market report"],
  "15.1": ["declaration of conformity", "doc"],
  "15.2": ["supporting", "certificate", "declaration"]
};

const specializedDocumentKeywordHints = {
  procedure_pack: {
    "5": ["highest class component", "pack classification", "md ivd", "classification a b c d"],
    "6.1.3": ["procedure pack variants", "ophthalmic procedure pack variants", "variant difference"],
    "6.1.10": ["gmdn", "preferred term", "gmdn code"],
    "6.1.13": ["pack label", "component label", "combined label pdf", "legal manufacturer"],
    "8.1": ["iso 13485:2016", "valid qms certificate"],
    "8.2": ["recent audit", "less than 18 months"],
    "12.1.1": ["packaging validation", "sterile barrier", "seal strength", "bubble leak", "dye penetration", "transit simulation", "accelerated aging", "iso 11607"],
    "12.2": ["sal 10^-6", "half cycle", "full cycle", "biological indicator", "iso 11135", "iso 11137", "iso 17665"],
    "13.2": ["biological evaluation report", "ber", "patient contacting materials", "microbiological characterization"],
    "13.6": ["clinical evaluation plan", "author cv", "cited literature"],
    "13.8": ["pmcf evaluation report", "pmcf justification"],
    "15.1": ["mds-req1 annex 14", "draft declaration of conformity"]
  }
};

const supportedImportExtensions = [".pdf", ".docx", ".xlsx", ".jpg", ".jpeg", ".png"];
const noisyImportWords = new Set(["final", "signed", "approved", "draft", "rev", "revision", "version", "v1", "v2", "copy", "scan", "new", "old", "latest", "document", "file", "attachment", "annex", "appendix"]);

const fieldBehavior = {
  "2.1": { input_type: "selection", requires_attachment: false, input_label: "Other country or jurisdiction approval" },
  "5.1": { input_type: "selection", requires_attachment: false, input_label: "Device type" },
  "5.2": { input_type: "selection", requires_attachment: false, input_label: "SFDA classification" },
  "6.1.1": { input_type: "text", requires_attachment: false, input_label: "Device brand name" },
  "6.1.2": { input_type: "textarea", requires_attachment: false, input_label: "Device brief description" },
  "6.1.3": { input_type: "textarea", requires_attachment: true, input_label: "Variant difference summary" },
  "6.1.4": { input_type: "textarea", requires_attachment: true, input_label: "Classification rationale" },
  "6.1.5": { input_type: "textarea", requires_attachment: false, input_label: "Intended purpose" },
  "6.1.6": { input_type: "textarea", requires_attachment: false, input_label: "Device description" },
  "6.1.7": { input_type: "textarea", requires_attachment: true, input_label: "Model list / model notes" },
  "6.1.8": { input_type: "text", requires_attachment: false, input_label: "Device ID / UDI" },
  "6.1.9": { input_type: "textarea", requires_attachment: true, input_label: "Device ID attachment notes" },
  "6.1.10": { input_type: "text", requires_attachment: false, input_label: "GMDN code" },
  "6.1.11": { input_type: "selection", requires_attachment: false, input_label: "Reusable or single use" },
  "6.1.12": { input_type: "selection", requires_attachment: false, input_label: "Sterile or non-sterile" },
  "6.1.13": { input_type: "attachment", requires_attachment: true, input_label: "Label notes" },
  "6.1.14": { input_type: "attachment", requires_attachment: true, input_label: "IFU notes" },
  "6.1.15": { input_type: "attachment", requires_attachment: true, input_label: "Marketing/catalog notes" }
};

const sectionSixDeviceSpecificFields = new Set([
  "6.1.1",
  "6.1.2",
  "6.1.3",
  "6.1.4",
  "6.1.5",
  "6.1.6",
  "6.1.7",
  "6.1.8",
  "6.1.9",
  "6.1.10",
  "6.1.11",
  "6.1.12",
  "6.1.13",
  "6.1.14",
  "6.1.15"
]);

const sectionSixRareDeviceSpecificFields = new Set(
  masterFieldTemplates()
    .filter(f => f.field_code.startsWith("6.") && !sectionSixDeviceSpecificFields.has(f.field_code))
    .map(f => f.field_code)
);

function isSectionSixField(fieldCode) {
  return String(fieldCode || "").startsWith("6.");
}

function isSectionSixDeviceSpecificField(fieldCode) {
  return sectionSixDeviceSpecificFields.has(fieldCode);
}

function isSectionSixCommonField(fieldCode) {
  return isSectionSixField(fieldCode) && !sectionSixDeviceSpecificFields.has(fieldCode);
}

const mandatoryFieldCodes = new Set([
  "5.1",
  "5.2",
  "6.1.1",
  "6.1.2",
  "6.1.3",
  "6.1.4",
  "6.1.5",
  "6.1.6",
  "6.1.7",
  "6.1.8",
  "6.1.10",
  "6.1.11",
  "6.1.12",
  "6.1.13",
  "6.1.14",
  "6.1.15",
  "7.1",
  "7.2",
  "7.3",
  "7.4",
  "7.5",
  "7.6",
  "7.7",
  "7.8",
  "7.9",
  "8.1",
  "8.2",
  "9.1",
  "10.1",
  "10.2",
  "11.1",
  "11.2",
  "13.1",
  "13.2",
  "13.3",
  "13.4",
  "13.5",
  "13.6",
  "13.8",
  "14.1",
  "14.2",
  "15.1"
]);

function isDefaultRequiredField(fieldCode, profile = {}) {
  const override = state.settings?.fieldRules?.[fieldCode];
  if (override && typeof override.mandatory === "boolean") {
    return override.mandatory;
  }
  if ((fieldCode === "12.1.1" || fieldCode === "12.2") && profile.is_sterile) return true;
  return mandatoryFieldCodes.has(fieldCode);
}

function defaultSettingsUsers() {
  return [{
    id: "user-admin",
    name: "Administrator",
    email: "admin@sfda-mdma.com",
    role: "admin",
    password: "Admin123!ChangeMe",
    active: true
  }];
}

function loadSettingsState() {
  try {
    const raw = localStorage.getItem("sfda_settings");
    const saved = raw ? JSON.parse(raw) : {};
    return {
      fieldRules: saved.fieldRules || {},
      users: normalizeSettingsUsers(saved.users),
      branding: saved.branding || { logo: "", favicon: "" },
      knowledgeItems: saved.knowledgeItems || []
    };
  } catch (_error) {
    return {
      fieldRules: {},
      users: defaultSettingsUsers(),
      branding: { logo: "", favicon: "" },
      knowledgeItems: []
    };
  }
}

function normalizeSettingsUsers(users) {
  const list = Array.isArray(users) && users.length ? users : defaultSettingsUsers();
  return list.map(user => ({
    id: user.id || `user-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name: user.name || user.full_name || "User",
    email: user.email || "",
    role: user.role || (user.is_admin ? "admin" : "viewer"),
    password: user.password || "",
    active: user.active !== false
  }));
}

function persistSettingsState() {
  localStorage.setItem("sfda_settings", JSON.stringify(state.settings));
}

function getConfiguredFieldBehavior(fieldCode) {
  const rules = state.settings?.fieldRules?.[fieldCode] || {};
  const base = fieldBehavior[fieldCode] || {};
  return {
    input_type: rules.input_type || base.input_type || "textarea",
    requires_attachment: typeof rules.requires_attachment === "boolean" ? rules.requires_attachment : (typeof base.requires_attachment === "boolean" ? base.requires_attachment : true),
    input_label: rules.input_label || base.input_label || "Field information"
  };
}

function getFieldRuleValue(fieldCode, key, fallback) {
  const rule = state.settings?.fieldRules?.[fieldCode] || {};
  return rule[key] !== undefined ? rule[key] : fallback;
}

async function renderSettings() {
  renderSettingsTabs();
  renderSettingsFields();
  if (state.activeSettingsTab === "users" && state.token) {
    await loadUsersFromApi();
  }
  renderSettingsUsers();
  renderSettingsBranding();
  renderSettingsKnowledge();
}

function renderSettingsTabs() {
  qsa(".settings-tab").forEach(tab => {
    const active = tab.dataset.settingsTab === state.activeSettingsTab;
    tab.classList.toggle("active", active);
    const view = qs(`#settings${tab.dataset.settingsTab.charAt(0).toUpperCase() + tab.dataset.settingsTab.slice(1)}Tab`);
    if (view) {
      const wasHidden = view.classList.contains("hidden");
      view.classList.toggle("hidden", !active);
      if (active && wasHidden) {
        view.dispatchEvent(new CustomEvent("settings-tab-shown"));
      }
    }
  });
}

function getSettingFieldRule(fieldCode) {
  return state.settings?.fieldRules?.[fieldCode] || {};
}

function renderSettingsFields() {
  const grid = qs("#settingsFieldsGrid");
  if (!grid) return;
  const rows = masterFieldTemplates().map(item => {
    const override = getSettingFieldRule(item.field_code);
    const base = fieldBehavior[item.field_code] || {};
    return {
      field_code: item.field_code,
      field_name: item.field_name,
      input_type: override.input_type || base.input_type || "textarea",
      requires_attachment: typeof override.requires_attachment === "boolean" ? override.requires_attachment : (typeof base.requires_attachment === "boolean" ? base.requires_attachment : true),
      mandatory: typeof override.mandatory === "boolean" ? override.mandatory : mandatoryFieldCodes.has(item.field_code),
      input_label: override.input_label || base.input_label || item.field_name
    };
  });
  grid.innerHTML = rows.map(item => `
    <div class="settings-field-row" data-field-code="${item.field_code}">
      <div class="settings-field-code">${item.field_code}</div>
      <div class="settings-field-name">${item.field_name}${item.mandatory ? '<span class="mandatory-star">*</span>' : ''}</div>
      <div class="settings-field-cell">
        <select class="settings-field-input-type" data-field-code="${item.field_code}">
          <option value="text" ${item.input_type === "text" ? "selected" : ""}>Text</option>
          <option value="textarea" ${item.input_type === "textarea" ? "selected" : ""}>Multiline text</option>
          <option value="selection" ${item.input_type === "selection" ? "selected" : ""}>Selection</option>
          <option value="attachment" ${item.input_type === "attachment" ? "selected" : ""}>Attachment</option>
        </select>
      </div>
      <div class="settings-field-cell">
        <input type="text" class="settings-field-label" data-field-code="${item.field_code}" value="${escapeHtml(item.input_label)}" placeholder="Field label">
      </div>
      <div class="settings-field-cell">
        <label><input type="checkbox" class="settings-field-requires-attachment" data-field-code="${item.field_code}" ${item.requires_attachment ? "checked" : ""}> Attachment</label>
      </div>
      <div class="settings-field-cell">
        <label><input type="checkbox" class="settings-field-mandatory" data-field-code="${item.field_code}" ${item.mandatory ? "checked" : ""}> Mandatory</label>
      </div>
    </div>
  `).join("");
}

function saveFieldRule(fieldCode, values) {
  const rules = state.settings.fieldRules || {};
  const current = rules[fieldCode] || {};
  state.settings.fieldRules = {
    ...rules,
    [fieldCode]: {
      ...current,
      ...values
    }
  };
  persistSettingsState();
}

function handleSettingsFieldChange(event) {
  const fieldCode = event.target.dataset.fieldCode;
  if (!fieldCode) return;
  if (event.target.classList.contains("settings-field-input-type")) {
    saveFieldRule(fieldCode, { input_type: event.target.value });
    applyFieldRulesToApplications();
    render();
    return;
  }
  if (event.target.classList.contains("settings-field-label")) {
    saveFieldRule(fieldCode, { input_label: event.target.value });
    applyFieldRulesToApplications();
    render();
    return;
  }
  if (event.target.classList.contains("settings-field-requires-attachment")) {
    saveFieldRule(fieldCode, { requires_attachment: event.target.checked });
    applyFieldRulesToApplications();
    render();
    return;
  }
  if (event.target.classList.contains("settings-field-mandatory")) {
    saveFieldRule(fieldCode, { mandatory: event.target.checked });
    applyFieldRulesToApplications();
    render();
  }
}

function applyFieldRulesToApplications() {
  state.applications = state.applications.map(app => {
    (app.required_items || []).forEach(item => {
      const behavior = getConfiguredFieldBehavior(item.field_code);
      item.default_required = isDefaultRequiredField(item.field_code, app.profile || {});
      item.input_type = behavior.input_type;
      item.input_label = behavior.input_label;
      item.requires_attachment = behavior.requires_attachment;
      if (!item.is_not_applicable) {
        item.requirement_status = item.default_required === false ? "optional" : "required";
      }
    });
    return recalculateApplication(app);
  });
  persistDemo();
}

async function loadUsersFromApi() {
  try {
    const users = await api("/api/users");
    state.settings.users = users.map(u => ({
      id: u.id,
      name: u.full_name,
      email: u.email,
      role: u.is_admin ? "admin" : "editor",
      password: "",
      active: u.is_active
    }));
  } catch (_e) {
    if (!state.settings.users?.length) {
      state.settings.users = defaultSettingsUsers();
    }
  }
}

function renderSettingsUsers() {
  const list = qs("#settingsUsersList");
  if (!list) return;
  list.innerHTML = (state.settings.users || []).map(user => `
    <div class="settings-user-row" data-user-id="${user.id}">
      <input type="text" class="settings-user-name" data-user-id="${user.id}" value="${escapeHtml(user.name || user.full_name || "")}" placeholder="Full name">
      <input type="email" class="settings-user-email" data-user-id="${user.id}" value="${escapeHtml(user.email)}" placeholder="Email" required>
      <select class="settings-user-role" data-user-id="${user.id}">
        <option value="admin" ${user.role === "admin" ? "selected" : ""}>Admin</option>
        <option value="editor" ${user.role === "editor" ? "selected" : ""}>Editor</option>
        <option value="viewer" ${user.role === "viewer" ? "selected" : ""}>Viewer</option>
      </select>
      <input type="password" class="settings-user-password" data-user-id="${user.id}" value="${escapeHtml(user.password || "")}" placeholder="Password">
      <label class="settings-user-active"><input type="checkbox" class="settings-user-status" data-user-id="${user.id}" ${user.active !== false ? "checked" : ""}> Active</label>
      <button type="button" class="primary settings-user-save" data-user-id="${user.id}" style="padding:0 12px;height:34px;font-size:0.75rem">Save</button>
      <span class="settings-user-status-msg" data-user-id="${user.id}"></span>
      <button type="button" class="secondary settings-user-remove" data-user-id="${user.id}">Remove</button>
    </div>
  `).join("");
}

async function addSettingsUser() {
  const id = `user-${Date.now()}`;
  const newUser = { id, name: "New user", email: "", role: "viewer", password: "ChangeMe123!", active: true };
  state.settings.users = [...(state.settings.users || []), newUser];
  renderSettingsUsers();
  const newRow = qs(`.settings-user-row[data-user-id="${id}"]`);
  if (newRow) newRow.scrollIntoView({ behavior: "smooth", block: "center" });
  const msgEl = qs(`.settings-user-status-msg[data-user-id="${id}"]`);
  if (msgEl) { msgEl.textContent = "Fill in fields and click Save"; msgEl.style.color = "var(--gray-500)"; }
}

async function saveSettingsUser(userId) {
  const users = state.settings.users || [];
  const index = users.findIndex(u => u.id === userId);
  if (index === -1) return;
  const user = users[index];
  const msgEl = qs(`.settings-user-status-msg[data-user-id="${userId}"]`);
  const setMsg = (text, type) => { if (msgEl) { msgEl.textContent = text; msgEl.style.color = type === "error" ? "var(--red)" : "var(--emerald)"; } };
  if (!user.email || !user.email.includes("@")) {
    setMsg("Valid email required", "error"); return;
  }
  const isNew = userId.startsWith("user-");
  setMsg("Saving...", "");
  try {
    if (isNew) {
      const created = await api("/api/users", {
        method: "POST",
        body: JSON.stringify({
          full_name: user.name || user.full_name,
          email: user.email,
          password: user.password || "ChangeMe123!",
          is_admin: user.role === "admin",
          is_active: user.active !== false
        })
      });
      state.settings.users = (state.settings.users || []).map(u =>
        u.id === userId ? { ...u, id: created.id, name: created.full_name, email: created.email } : u
      );
      setMsg("Created", "");
    } else {
      await api(`/api/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({
          full_name: user.name || user.full_name,
          email: user.email,
          is_admin: user.role === "admin",
          is_active: user.active !== false,
          ...(user.password ? { password: user.password } : {})
        })
      });
      setMsg("Saved", "");
    }
    setTimeout(() => { if (msgEl) msgEl.textContent = ""; }, 2000);
  } catch (e) {
    setMsg(`Save failed: ${e.message}`, "error");
  }
}

async function removeSettingsUser(userId) {
  state.settings.users = (state.settings.users || []).filter(user => user.id !== userId);
  if (state.settings.users.length === 0) {
    state.settings.users = defaultSettingsUsers();
  }
  renderSettingsUsers();
  try {
    await api(`/api/users/${userId}`, { method: "DELETE" });
  } catch (_e) { /* local removal persisted */ }
}

function trackUserChange(event) {
  const id = event.target.dataset.userId;
  if (!id) return;
  const users = state.settings.users || [];
  const index = users.findIndex(user => user.id === id);
  if (index === -1) return;
  const updated = { ...users[index] };
  if (event.target.classList.contains("settings-user-name")) updated.name = event.target.value;
  if (event.target.classList.contains("settings-user-email")) updated.email = event.target.value;
  if (event.target.classList.contains("settings-user-role")) updated.role = event.target.value;
  if (event.target.classList.contains("settings-user-password")) updated.password = event.target.value;
  if (event.target.classList.contains("settings-user-status")) updated.active = event.target.checked;
  state.settings.users[index] = updated;
  const msgEl = qs(`.settings-user-status-msg[data-user-id="${id}"]`);
  if (msgEl) msgEl.textContent = "";
}

function renderSettingsBranding() {
  const logoPreview = qs("#brandingLogoPreview");
  const faviconPreview = qs("#brandingFaviconPreview");
  if (logoPreview) {
    logoPreview.style.backgroundImage = state.settings.branding.logo ? `url(${state.settings.branding.logo})` : "none";
  }
  if (faviconPreview) {
    faviconPreview.style.backgroundImage = state.settings.branding.favicon ? `url(${state.settings.branding.favicon})` : "none";
  }
  applyWorkspaceBranding();
}

function applyWorkspaceBranding() {
  const iconHref = state.settings.branding.favicon || "";
  const logoHref = state.settings.branding.logo || "";
  let link = document.querySelector("link[rel='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  if (iconHref) {
    link.href = iconHref;
  }
  qsa(".brand .mark").forEach(mark => {
    if (logoHref) {
      mark.style.backgroundImage = `url(${logoHref})`;
      mark.style.backgroundSize = "cover";
      mark.style.backgroundPosition = "center";
      mark.textContent = "";
    } else {
      mark.style.backgroundImage = "";
      mark.textContent = "MD";
    }
  });
}

function handleBrandingFileChange(event) {
  const target = event.target;
  if (!target.files || !target.files[0]) return;
  const reader = new FileReader();
  const key = target.id === "brandingFavicon" ? "favicon" : "logo";
  reader.onload = () => {
    state.settings.branding[key] = reader.result;
    persistSettingsState();
    renderSettingsBranding();
  };
  reader.readAsDataURL(target.files[0]);
}

function renderSettingsKnowledge() {
  const list = qs("#settingsKnowledgeList");
  if (!list) return;
  const items = state.settings.knowledgeItems || [];
  list.innerHTML = items.map(item => `
    <div class="settings-knowledge-row" data-item-id="${item.id}">
      <input type="text" class="settings-knowledge-title" data-item-id="${item.id}" value="${escapeHtml(item.title || "")}" placeholder="Title">
      <input type="text" class="settings-knowledge-source" data-item-id="${item.id}" value="${escapeHtml(item.source_file || "")}" placeholder="Source file">
      <select class="settings-knowledge-sections" data-item-id="${item.id}" multiple size="5">
        ${masterSections.map(section => `<option value="${section[0]}" ${(item.sections || []).includes(section[0]) ? "selected" : ""}>${section[0]} ${section[1]}</option>`).join("")}
      </select>
      <input type="text" class="settings-knowledge-scope" data-item-id="${item.id}" value="${escapeHtml(item.device_scope || "")}" placeholder="Device scope">
      <label class="settings-knowledge-pdf">
        Import PDF
        <input type="file" class="settings-knowledge-pdf-input" data-item-id="${item.id}" accept=".pdf,application/pdf">
      </label>
      <textarea class="settings-knowledge-notes" data-item-id="${item.id}" placeholder="Notes">${escapeHtml(item.notes || "")}</textarea>
      <button type="button" class="secondary settings-knowledge-remove" data-item-id="${item.id}">Remove</button>
    </div>
  `).join("");
}

function handleSettingsKnowledgeChange(event) {
  const id = event.target.dataset.itemId;
  if (!id) return;
  const items = state.settings.knowledgeItems || [];
  const index = items.findIndex(item => item.id === id);
  if (index === -1) return;
  const updated = { ...items[index] };
  if (event.target.classList.contains("settings-knowledge-title")) updated.title = event.target.value;
  if (event.target.classList.contains("settings-knowledge-source")) updated.source_file = event.target.value;
  if (event.target.classList.contains("settings-knowledge-scope")) updated.device_scope = event.target.value;
  if (event.target.classList.contains("settings-knowledge-notes")) updated.notes = event.target.value;
  if (event.target.classList.contains("settings-knowledge-sections")) {
    updated.sections = [...event.target.selectedOptions].map(option => option.value);
  }
  items[index] = updated;
  state.settings.knowledgeItems = items;
  persistSettingsState();
}

function importKnowledgePdf(event) {
  const id = event.target.dataset.itemId;
  const file = event.target.files?.[0];
  if (!id || !file) return;
  const items = state.settings.knowledgeItems || [];
  const index = items.findIndex(item => item.id === id);
  if (index === -1) return;
  const reader = new FileReader();
  reader.onload = () => {
    const existing = items[index];
    items[index] = {
      ...existing,
      title: existing.title && existing.title !== "New knowledge item" ? existing.title : file.name.replace(/\.pdf$/i, ""),
      source_file: file.name,
      source_type: "pdf",
      pdf_data_url: reader.result,
      notes: existing.notes || "PDF imported as a knowledge source. Add extracted regulatory notes here after review."
    };
    state.settings.knowledgeItems = items;
    persistSettingsState();
    renderSettingsKnowledge();
    renderMaster();
    showAlert(`Imported PDF source "${file.name}" into the knowledge base.`);
  };
  reader.readAsDataURL(file);
}

function addSettingsKnowledgeItem() {
  const id = `knowledge-${Date.now()}`;
  state.settings.knowledgeItems = [...(state.settings.knowledgeItems || []), { id, title: "New knowledge item", source_file: "", device_scope: "", sections: [], notes: "" }];
  persistSettingsState();
  renderSettingsKnowledge();
}

function removeSettingsKnowledgeItem(itemId) {
  state.settings.knowledgeItems = (state.settings.knowledgeItems || []).filter(item => item.id !== itemId);
  persistSettingsState();
  renderSettingsKnowledge();
}

function qs(selector) { return document.querySelector(selector); }
function qsa(selector) { return [...document.querySelectorAll(selector)]; }

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatFileSize(bytes = 0) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 bytes";
  const units = ["bytes", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
}

function alertVariant(message = "") {
  const text = String(message).toLowerCase();
  if (text.includes("fail") || text.includes("error") || text.includes("could not") || text.includes("empty")) return "error";
  if (text.includes("deleted") || text.includes("saved") || text.includes("success") || text.includes("uploaded") || text.includes("added") || text.includes("generated")) return "success";
  return "info";
}

function showAlert(message, variant = alertVariant(message)) {
  const legacyHost = qs("#alertHost");
  if (legacyHost) legacyHost.classList.add("hidden");

  let host = qs("#toastHost");
  if (!host) {
    host = document.createElement("div");
    host.id = "toastHost";
    host.className = "toast-host";
    host.setAttribute("aria-live", "polite");
    host.setAttribute("aria-atomic", "true");
    document.body.appendChild(host);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${variant}`;
  const title = variant === "error" ? "Action needs attention" : variant === "success" ? "Done" : "Workspace update";
  toast.innerHTML = `
    <span class="toast-icon" aria-hidden="true"></span>
    <div class="toast-copy">
      <strong>${escapeHtml(title)}</strong>
      <p>${escapeHtml(message)}</p>
    </div>
    <button class="toast-close" type="button" aria-label="Dismiss message">x</button>
  `;
  host.appendChild(toast);

  const removeToast = () => {
    toast.classList.add("leaving");
    setTimeout(() => toast.remove(), 180);
  };
  toast.querySelector(".toast-close").addEventListener("click", removeToast);
  setTimeout(removeToast, variant === "error" ? 7200 : 5200);
}

function ensureConfirmHost() {
  let host = qs("#confirmHost");
  if (host) return host;

  host = document.createElement("div");
  host.id = "confirmHost";
  host.className = "confirm-host hidden";
  host.setAttribute("role", "dialog");
  host.setAttribute("aria-modal", "true");
  host.setAttribute("aria-labelledby", "confirmTitle");
  host.innerHTML = `
    <div class="confirm-card">
      <div class="confirm-icon">!</div>
      <div class="confirm-copy">
        <h2 id="confirmTitle">Confirm action</h2>
        <p id="confirmMessage"></p>
      </div>
      <div class="confirm-actions">
        <button id="confirmCancelBtn" class="secondary" type="button">Cancel</button>
        <button id="confirmOkBtn" class="danger" type="button">Confirm</button>
      </div>
    </div>
  `;
  document.body.appendChild(host);
  return host;
}

function confirmAction({ title = "Confirm action", message = "", confirmText = "Confirm", cancelText = "Cancel", tone = "danger" } = {}) {
  return new Promise(resolve => {
    const host = ensureConfirmHost();
    const titleEl = qs("#confirmTitle");
    const messageEl = qs("#confirmMessage");
    const okButton = qs("#confirmOkBtn");
    const cancelButton = qs("#confirmCancelBtn");
    const icon = host.querySelector(".confirm-icon");

    titleEl.textContent = title;
    messageEl.textContent = message;
    okButton.textContent = confirmText;
    cancelButton.textContent = cancelText;
    okButton.className = tone === "danger" ? "danger" : "primary";
    icon.textContent = tone === "danger" ? "!" : "OK";
    host.classList.remove("hidden");

    const cleanup = result => {
      host.classList.add("hidden");
      okButton.onclick = null;
      cancelButton.onclick = null;
      host.onclick = null;
      document.removeEventListener("keydown", onKeyDown);
      resolve(result);
    };
    const onKeyDown = event => {
      if (event.key === "Escape") cleanup(false);
    };

    okButton.onclick = () => cleanup(true);
    cancelButton.onclick = () => cleanup(false);
    host.onclick = event => {
      if (event.target === host) cleanup(false);
    };
    document.addEventListener("keydown", onKeyDown);
    cancelButton.focus();
  });
}

async function api(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 12000);
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  try {
    const response = await fetch(path, { ...options, headers, signal: controller.signal });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function currentApplication() {
  return state.applications.find(app => app.id === state.selectedApplicationId) || state.applications[0];
}

function isDemoSeedApplication(app) {
  return app?.id === "demo-application";
}

function readWorkspaceJson(primaryKey, legacyKey, fallback) {
  const primary = localStorage.getItem(primaryKey);
  const legacy = localStorage.getItem(legacyKey);
  const primaryValue = primary !== null ? (JSON.parse(primary || "null") ?? fallback) : null;
  const legacyValue = legacy !== null ? (JSON.parse(legacy || "null") ?? fallback) : null;
  if (Array.isArray(primaryValue) && primaryValue.length === 0 && Array.isArray(legacyValue) && legacyValue.length > 0) {
    return legacyValue;
  }
  if (primaryValue !== null) return primaryValue;
  if (legacyValue !== null) return legacyValue;
  return fallback;
}

async function tryLoadFromServer() {
  try {
    const res = await fetch("/api/workspace/load");
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

async function trySaveToServer() {
  try {
    await fetch("/api/workspace/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apps: state.applications.filter(app => !isDemoSeedApplication(app)),
        docs: state.documents.filter(doc => doc.application_id !== "demo-application"),
        queries: state.queries.filter(query => query.application_id && query.application_id !== "demo-application")
      })
    });
  } catch { /* server unavailable, localStorage will be used */ }
}

function loadDemoData() {
  state.apiConnected = false;
  state.selectedApplicationId = localStorage.getItem("sfda_selected_application");
  state.applications = readWorkspaceJson("sfda_local_apps", "sfda_demo_apps", [])
    .filter(app => !isDemoSeedApplication(app));
  state.documents = readWorkspaceJson("sfda_local_docs", "sfda_demo_docs", [])
    .filter(doc => doc.application_id !== "demo-application");
  normalizeDemoApplications();
  ensureSelectedApplication();
  state.sections = masterSections.map(([code, name, fields]) => ({ section_code: code, section_name: name, fields }));
  state.queries = readWorkspaceJson("sfda_local_queries", "sfda_demo_queries", [])
    .filter(query => query.application_id && query.application_id !== "demo-application");
  updateConnection("Full local workspace", "live");
  ensureDocumentIds();
  tryLoadFromServer().then(server => {
    if (server && server.apps?.length && !state.apiConnected) {
      state.applications = server.apps.filter(app => !isDemoSeedApplication(app));
      state.documents = server.docs || [];
      state.queries = (server.queries || []).filter(q => q.application_id && q.application_id !== "demo-application");
      normalizeDemoApplications();
      ensureSelectedApplication();
      ensureDocumentIds();
      render();
    }
  });
}

function ensureSelectedApplication() {
  if (!state.applications.length) {
    state.selectedApplicationId = null;
    return;
  }
  const exists = state.applications.some(app => app.id === state.selectedApplicationId);
  if (!exists) {
    const firstCreated = state.applications.find(app => !isDemoSeedApplication(app));
    state.selectedApplicationId = (firstCreated || state.applications[0]).id;
  }
  localStorage.setItem("sfda_selected_application", state.selectedApplicationId || "");
}

function freshRequiredItems(profile, appId) {
  const deviceLists = normalizeDeviceLists(profile.device_lists || [], profile.product_name || currentApplication()?.product_name || "Primary device");
  const baseFields = masterFieldTemplates().filter(item => {
    const label = `${item.field_code} ${item.field_name}`.toLowerCase();
    if (!profile.is_sterile && item.field_code.startsWith("12.")) return false;
    if (item.field_code === "8.3" && !profile.has_critical_subcontractors) return false;
    return profile.device_group_type === "procedure_pack" || !label.includes("procedure pack");
  });
  const expandedFields = baseFields.flatMap(item => {
    if (item.field_code.startsWith("6.")) {
      if (isSectionSixDeviceSpecificField(item.field_code)) {
        return deviceLists.map(deviceList => ({
          ...item,
          device_list_id: deviceList.id,
          device_list_name: deviceList.name,
          section6_scope: "device_specific"
        }));
      }
      return [{ ...item, device_list_id: null, device_list_name: null, section6_scope: "common" }];
    }
    return [{ ...item, device_list_id: null, device_list_name: null }];
  });
  return expandedFields.map((item, index) => {
    const fieldCode = item.field_code;
    let notApplicable = false;
    let reason = "";
    const defaultRequired = isDefaultRequiredField(fieldCode, profile);
    if (fieldCode === "13.3" && !profile.has_software) {
      notApplicable = true;
      reason = "Device profile does not include software.";
    }
    const behavior = getConfiguredFieldBehavior(fieldCode);
    return {
      id: `${appId}-item-${index + 1}`,
      field_code: fieldCode,
      field_name: item.field_name,
      device_list_id: item.device_list_id,
      device_list_name: item.device_list_name,
      section6_scope: item.section6_scope || null,
      input_type: behavior.input_type,
      input_label: behavior.input_label,
      requires_attachment: behavior.requires_attachment,
      default_required: defaultRequired,
      requirement_status: notApplicable ? "not_applicable" : defaultRequired ? "required" : "optional",
      latest_analysis_status: notApplicable ? "not_applicable" : "not_analyzed",
      completion_score: notApplicable ? 100 : 0,
      is_not_applicable: notApplicable,
      not_applicable_reason: reason
    };
  });
}

function normalizeDeviceLists(values, fallbackName) {
  const list = (Array.isArray(values) ? values : String(values || "").split(/\n|,/))
    .map(value => typeof value === "object" && value !== null ? String(value.name || value.label || "").trim() : String(value).trim())
    .filter(Boolean);
  const unique = Array.from(new Set(list.length ? list : [fallbackName || "Primary device"]));
  return unique.map((name, index) => ({
    id: `device-list-${index + 1}-${compact(name).slice(0, 18) || index + 1}`,
    name
  }));
}

function masterFieldTemplates() {
  return masterSections.flatMap(section => {
    if (!section[2].length) {
      return [];
    }
    return section[2].map(label => {
      const firstSpace = label.indexOf(" ");
      return {
        field_code: label.slice(0, firstSpace),
        field_name: label.slice(firstSpace + 1)
      };
    });
  });
}

function itemInputs() {
  return JSON.parse(localStorage.getItem("sfda_item_inputs") || "{}");
}

function persistItemInputs(inputs) {
  localStorage.setItem("sfda_item_inputs", JSON.stringify(inputs));
}

function getItemInput(itemId) {
  return itemInputs()[itemId] || {};
}

function saveItemInput(itemId, key, value) {
  const inputs = itemInputs();
  inputs[itemId] = { ...(inputs[itemId] || {}), [key]: value };
  persistItemInputs(inputs);
}

function learnedImportAliases() {
  return JSON.parse(localStorage.getItem("sfda_import_aliases") || "{}");
}

function rememberImportAlias(fieldCode, filePath) {
  if (!fieldCode) return;
  const aliases = learnedImportAliases();
  const tokens = textTokens(filePath)
    .filter(token => token.length >= 4 && !/^\d+$/.test(token))
    .slice(0, 8);
  aliases[fieldCode] = Array.from(new Set([...(aliases[fieldCode] || []), ...tokens])).slice(0, 40);
  localStorage.setItem("sfda_import_aliases", JSON.stringify(aliases));
}

function buildFreshSections(appId) {
  return masterSections.map(section => ({
    id: `${appId}-section-${section[0]}`,
    section_code: section[0],
    section_name: section[1],
    completion_score: 0
  }));
}

function visibleSectionsForApplication(app) {
  const sections = app?.sections?.length ? app.sections : buildFreshSections(app?.id || "application");
  if (app?.profile?.is_sterile) return sections;
  return sections.filter(section => section.section_code !== "12");
}

function displaySectionCode(app, sectionCode) {
  const numeric = Number(sectionCode);
  if (!app?.profile?.is_sterile && numeric > 12) return String(numeric - 1);
  return String(sectionCode);
}

function displayFieldCode(app, fieldCode = "") {
  const parts = String(fieldCode).split(".");
  const numeric = Number(parts[0]);
  if (!app?.profile?.is_sterile && numeric > 12) {
    parts[0] = String(numeric - 1);
  }
  return parts.join(".");
}

function sectionSixTemplatesForDevice(appId, deviceList) {
  return masterFieldTemplates()
    .filter(item => isSectionSixDeviceSpecificField(item.field_code))
    .map((item, index) => {
      const behavior = getConfiguredFieldBehavior(item.field_code);
      const app = currentApplication();
      const defaultRequired = isDefaultRequiredField(item.field_code, app?.profile || {});
      return {
        id: `${appId}-${deviceList.id}-section6-item-${index + 1}-${Date.now()}`,
        field_code: item.field_code,
        field_name: item.field_name,
        device_list_id: deviceList.id,
        device_list_name: deviceList.name,
        section6_scope: "device_specific",
        input_type: behavior.input_type || "textarea",
        input_label: behavior.input_label || "Field information",
        requires_attachment: behavior.requires_attachment ?? true,
        default_required: defaultRequired,
        requirement_status: defaultRequired ? "required" : "optional",
        latest_analysis_status: "not_analyzed",
        completion_score: 0,
        is_not_applicable: false,
        not_applicable_reason: null
      };
    });
}

function sectionSixRareTemplateForDevice(appId, deviceList, fieldCode) {
  const template = masterFieldTemplates().find(item => item.field_code === fieldCode);
  if (!template || !sectionSixRareDeviceSpecificFields.has(fieldCode)) return null;
  const behavior = getConfiguredFieldBehavior(fieldCode);
  const defaultRequired = false;
  return {
    id: `${appId}-${deviceList.id}-rare-${fieldCode}-${Date.now()}`,
    field_code: template.field_code,
    field_name: `${template.field_name} - device-specific exception`,
    device_list_id: deviceList.id,
    device_list_name: deviceList.name,
    section6_scope: "device_specific_exception",
    input_type: behavior.input_type || "attachment",
    input_label: behavior.input_label || "Device-specific evidence notes",
    requires_attachment: behavior.requires_attachment ?? true,
    default_required: defaultRequired,
    requirement_status: "optional",
    latest_analysis_status: "not_analyzed",
    completion_score: 0,
    is_not_applicable: false,
    not_applicable_reason: null
  };
}

function subcontractorQmsItem(app, subcontractor) {
  const template = masterFieldTemplates().find(item => item.field_code === "8.3") || {
    field_code: "8.3",
    field_name: "Subcontractor QMS Evidence"
  };
  const behavior = getConfiguredFieldBehavior(template.field_code);
  return {
    id: `${app.id}-sub-qms-${subcontractor.id}`,
    field_code: template.field_code,
    field_name: `${template.field_name} - ${subcontractor.name}`,
    subcontractor_id: subcontractor.id,
    subcontractor_name: subcontractor.name,
    device_list_id: null,
    device_list_name: null,
    input_type: behavior.input_type || "attachment",
    input_label: behavior.input_label || "ISO 13485 certificate notes",
    requires_attachment: true,
    default_required: true,
    requirement_status: "required",
    latest_analysis_status: "not_analyzed",
    completion_score: 0,
    is_not_applicable: false,
    not_applicable_reason: null
  };
}

function ensureSubcontractorQmsItems(app) {
  if (!app) return;
  const subcontractors = app.profile?.has_critical_subcontractors ? (app.subcontractors || []) : [];
  const activeIds = new Set(subcontractors.map(sub => sub.id));
  app.required_items = (app.required_items || []).filter(item => !item.subcontractor_id || activeIds.has(item.subcontractor_id));
  subcontractors.forEach(subcontractor => {
    const existing = (app.required_items || []).find(item => item.subcontractor_id === subcontractor.id && item.field_code === "8.3");
    if (existing) {
      existing.field_name = `Subcontractor QMS Evidence - ${subcontractor.name}`;
      existing.subcontractor_name = subcontractor.name;
      existing.default_required = true;
      existing.requires_attachment = true;
      existing.requirement_status = "required";
      return;
    }
    app.required_items.push(subcontractorQmsItem(app, subcontractor));
  });
}

function recalculateApplication(app) {
  ensureSubcontractorQmsItems(app);
  const items = app.required_items || [];
  items.forEach(item => {
    if (item.is_not_applicable) {
      item.completion_score = 100;
      return;
    }
    const conditionalAttachment = item.field_code === "2.1" && getItemInput(item.id).country_approval_status === "yes";
    if (item.requires_attachment !== false || conditionalAttachment) {
      const itemDocs = state.documents.filter(doc => doc.application_id === app.id && doc.required_item_id === item.id);
      item.completion_score = itemDocs.length ? 100 : 0;
      item.latest_analysis_status = item.completion_score >= 100 ? "document_uploaded" : "evidence_required";
      if (item.field_code === "2.1" && item.default_required === false) {
        item.completion_score = inputCompletionScore(item);
      }
      return;
    }
    if (item.requires_attachment === false) {
      item.completion_score = inputCompletionScore(item);
      item.latest_analysis_status = item.completion_score >= 100 ? "data_completed" : "data_entry_required";
    }
  });
  const requiredItems = items.filter(item => !item.is_not_applicable && item.default_required !== false);
  app.readiness_score = requiredItems.length
    ? Math.round(requiredItems.reduce((total, item) => total + Number(item.completion_score || 0), 0) / requiredItems.length)
    : 0;
  (app.sections || []).forEach(section => {
    const sectionItems = items.filter(item => item.field_code === section.section_code || item.field_code.startsWith(`${section.section_code}.`));
    const requiredSectionItems = sectionItems.filter(item => !item.is_not_applicable && item.default_required !== false);
    section.completion_score = requiredSectionItems.length
      ? Math.round(requiredSectionItems.reduce((total, item) => total + Number(item.completion_score || 0), 0) / requiredSectionItems.length)
      : sectionItems.length ? 100 : 0;
  });
  return app;
}

function inputCompletionScore(item) {
  const input = getItemInput(item.id);
  if (item.field_code === "2.1") {
    return input.country_approval_status ? 100 : 0;
  }
  if (item.field_code === "5.1") {
    return input.device_type ? 100 : 0;
  }
  if (item.field_code === "5.2") {
    return input.sfda_classification ? 100 : 0;
  }
  if (item.field_code === "6.1.11") {
    if (input.use_type === "single_use") return 100;
    if (input.use_type === "reusable" && String(input.number_of_uses || "").trim().length > 0) return 100;
    return 0;
  }
  if (item.field_code === "6.1.12") {
    return input.sterility_status ? 100 : 0;
  }
  const value = `${input.field_information || ""}`.trim();
  return value.length >= 3 ? 100 : 0;
}

function ensureSectionFiveSelectionItems(app) {
  const existing = new Set((app.required_items || []).map(item => item.field_code));
  app.required_items = (app.required_items || []).filter(item => item.field_code !== "5");
  const sectionFiveTemplates = masterFieldTemplates().filter(item => item.field_code === "5.1" || item.field_code === "5.2");
  sectionFiveTemplates.forEach((template, index) => {
    if (!existing.has(template.field_code)) {
      const behavior = getConfiguredFieldBehavior(template.field_code);
      app.required_items.push({
        id: `${app.id}-section5-item-${index + 1}`,
        field_code: template.field_code,
        field_name: template.field_name,
        device_list_id: null,
        device_list_name: null,
        input_type: behavior.input_type || "selection",
        input_label: behavior.input_label || "Field information",
        requires_attachment: false,
        requirement_status: "required",
        latest_analysis_status: "data_entry_required",
        completion_score: 0,
        is_not_applicable: false,
        not_applicable_reason: null
      });
    }
  });
}

function migrateSectionSixSharing(app) {
  if (!app?.required_items?.length) return false;
  let changed = false;
  const keep = [];
  const commonByCode = new Map();
  const formerCommonDeviceSpecificByCode = new Map();
  const removeIds = new Set();
  const inputs = itemInputs();
  let inputsChanged = false;

  for (const item of app.required_items) {
    if (isSectionSixDeviceSpecificField(item.field_code) && !item.device_list_id) {
      if (!formerCommonDeviceSpecificByCode.has(item.field_code)) {
        formerCommonDeviceSpecificByCode.set(item.field_code, item);
      }
      removeIds.add(item.id);
      changed = true;
      continue;
    }
    if (!isSectionSixCommonField(item.field_code)) {
      if (isSectionSixDeviceSpecificField(item.field_code) && item.device_list_id) {
        item.section6_scope = "device_specific";
      }
      keep.push(item);
      continue;
    }
    const existing = commonByCode.get(item.field_code);
    if (!existing) {
      item.device_list_id = null;
      item.device_list_name = null;
      item.section6_scope = "common";
      commonByCode.set(item.field_code, item);
      keep.push(item);
      changed = true;
    } else {
      removeIds.add(item.id);
      state.documents
        .filter(doc => doc.application_id === app.id && doc.required_item_id === item.id)
        .forEach(doc => {
          doc.required_item_id = existing.id;
          doc.item = `${existing.field_code} ${existing.field_name}`;
        });
      changed = true;
    }
  }

  const currentCodes = new Set(keep.map(item => `${item.field_code}|${item.device_list_id || "common"}`));
  const deviceLists = app.device_lists || normalizeDeviceLists(app.profile?.device_lists || [], app.product_name);
  const sectionSixTemplates = masterFieldTemplates().filter(item => item.field_code.startsWith("6."));
  sectionSixTemplates.forEach(template => {
    if (isSectionSixDeviceSpecificField(template.field_code)) {
      deviceLists.forEach(deviceList => {
        const key = `${template.field_code}|${deviceList.id}`;
        if (!currentCodes.has(key)) {
          const created = sectionSixTemplatesForDevice(app.id, deviceList).find(item => item.field_code === template.field_code);
          const formerCommon = formerCommonDeviceSpecificByCode.get(template.field_code);
          if (created && formerCommon && inputs[formerCommon.id] && !inputs[created.id]) {
            inputs[created.id] = { ...inputs[formerCommon.id] };
            inputsChanged = true;
          }
          if (created && formerCommon) {
            state.documents
              .filter(doc => doc.application_id === app.id && doc.required_item_id === formerCommon.id)
              .forEach((doc, docIndex) => {
                state.documents.push({
                  ...doc,
                  id: `${doc.id || "doc"}-${created.id}-${docIndex}`,
                  required_item_id: created.id,
                  item: `${created.field_code} ${created.field_name}`
                });
              });
          }
          keep.push(created);
          currentCodes.add(key);
          changed = true;
        }
      });
    } else {
      const key = `${template.field_code}|common`;
      if (!currentCodes.has(key)) {
        const behavior = getConfiguredFieldBehavior(template.field_code);
        const defaultRequired = isDefaultRequiredField(template.field_code, app.profile || {});
        keep.push({
          id: `${app.id}-section6-common-${template.field_code}-${Date.now()}`,
          field_code: template.field_code,
          field_name: template.field_name,
          device_list_id: null,
          device_list_name: null,
          section6_scope: "common",
          input_type: behavior.input_type || "textarea",
          input_label: behavior.input_label || "Field information",
          requires_attachment: behavior.requires_attachment ?? true,
          default_required: defaultRequired,
          requirement_status: defaultRequired ? "required" : "optional",
          latest_analysis_status: "not_analyzed",
          completion_score: 0,
          is_not_applicable: false,
          not_applicable_reason: null
        });
        currentCodes.add(key);
        changed = true;
      }
    }
  });

  if (changed) {
    app.required_items = keep.filter(Boolean);
    state.documents = state.documents.filter(doc => !removeIds.has(doc.required_item_id));
  }
  if (inputsChanged) persistItemInputs(inputs);
  return changed;
}

function normalizeDemoApplications() {
  let changed = false;
  state.applications = state.applications.map(app => {
    if (app.id === "demo-application") return app;
    const hasCapturedDocs = state.documents.some(doc => doc.application_id === app.id);
    const hasRealItems = (app.required_items || []).length > 0 && app.required_items[0]?.field_code;
    const looksLikeOldSeededDemo = !hasCapturedDocs && !hasRealItems && Number(app.readiness_score || 0) > 0;
    const missingFullMasterFields = !hasCapturedDocs && !hasRealItems && (app.required_items || []).length < masterFieldTemplates().length;
    if (looksLikeOldSeededDemo || missingFullMasterFields) {
      const profile = app.profile || {
        is_sterile: app.readiness_score === 42,
        has_software: false
      };
      app.required_items = freshRequiredItems(profile, app.id);
      app.sections = buildFreshSections(app.id);
      changed = true;
    }
    const hadOldSectionFive = (app.required_items || []).some(item => item.field_code === "5");
    const missingSectionFiveSelections = !(app.required_items || []).some(item => item.field_code === "5.1") ||
      !(app.required_items || []).some(item => item.field_code === "5.2");
    if (hadOldSectionFive || missingSectionFiveSelections) {
      ensureSectionFiveSelectionItems(app);
      changed = true;
    }
    if (migrateSectionSixSharing(app)) {
      changed = true;
    }
    if (!app.profile?.is_sterile) {
      const beforeSterileCleanup = (app.required_items || []).length;
      app.required_items = (app.required_items || []).filter(item => !item.field_code?.startsWith("12."));
      app.sections = (app.sections || []).filter(section => section.section_code !== "12");
      if (app.required_items.length !== beforeSterileCleanup) changed = true;
    }
    const beforeSubcontractorCleanup = (app.required_items || []).length;
    app.required_items = (app.required_items || []).filter(item => item.field_code !== "8.3" || item.subcontractor_id);
    if (app.required_items.length !== beforeSubcontractorCleanup) changed = true;
    const parentOnlySections = new Set(masterSections.filter(section => !section[2].length).map(section => section[0]));
    const beforeParentCleanup = (app.required_items || []).length;
    app.required_items = (app.required_items || []).filter(item => !parentOnlySections.has(item.field_code));
    if (app.required_items.length !== beforeParentCleanup) {
      changed = true;
    }
    (app.required_items || []).forEach(item => {
      const behavior = getConfiguredFieldBehavior(item.field_code);
      item.default_required = isDefaultRequiredField(item.field_code, app.profile || {});
      item.input_type = behavior.input_type || item.input_type || "textarea";
      item.input_label = behavior.input_label || item.input_label || "Field information";
      item.requires_attachment = behavior.requires_attachment;
      if (!item.is_not_applicable) {
        item.requirement_status = item.default_required === false ? "optional" : "required";
      }
    });
    return recalculateApplication(app);
  });
  ensureSelectedApplication();
  if (changed) persistDemo();
}

function persistDemo() {
  localStorage.setItem("sfda_local_apps", JSON.stringify(state.applications.filter(app => !isDemoSeedApplication(app))));
  localStorage.setItem("sfda_local_queries", JSON.stringify(state.queries.filter(query => query.application_id !== "demo-application")));
  localStorage.setItem("sfda_local_docs", JSON.stringify(state.documents.filter(doc => doc.application_id !== "demo-application")));
  localStorage.setItem("sfda_selected_application", state.selectedApplicationId || "");
  trySaveToServer();
}

function sectionNameForCode(app, sectionCode) {
  return (app?.sections || []).find(section => section.section_code === sectionCode)?.section_name ||
    masterSections.find(section => section[0] === sectionCode)?.[1] ||
    `Section ${sectionCode}`;
}

function applicationFolderPayload(app) {
  const sections = masterSections.map(section => ({
    section_code: section[0],
    section_name: section[1]
  }));
  const deviceLists = app?.device_lists ||
    normalizeDeviceLists(app?.profile?.device_lists || [], app?.product_name || "Primary device");
  const masterItems = masterSections.flatMap(section => {
    const sectionCode = section[0];
    const labels = section[2].length ? section[2] : [`${sectionCode} ${section[1]}`];
    return labels.flatMap(label => {
      const firstSpace = label.indexOf(" ");
      const fieldCode = label.slice(0, firstSpace);
      const fieldName = label.slice(firstSpace + 1);
      if (sectionCode === "6") {
        if (isSectionSixDeviceSpecificField(fieldCode)) {
          return deviceLists.map(deviceList => ({
            field_code: fieldCode,
            field_name: fieldName,
            section_code: sectionCode,
            device_list_name: deviceList.name
          }));
        }
        return [{
          field_code: fieldCode,
          field_name: fieldName,
          section_code: sectionCode,
          device_list_name: ""
        }];
      }
      return [{
        field_code: fieldCode,
        field_name: fieldName,
        section_code: sectionCode,
        device_list_name: ""
      }];
    });
  });
  const appItems = (app?.required_items || []).map(item => ({
    field_code: item.field_code,
    field_name: item.field_name,
    section_code: item.field_code.split(".")[0],
    device_list_name: item.device_list_name || ""
  }));
  const itemMap = new Map();
  [...masterItems, ...appItems].forEach(item => {
    itemMap.set(`${item.section_code}|${item.device_list_name}|${item.field_code}`, item);
  });
  return {
    application_id: app?.id || "local",
    application_no: app?.application_no || "application",
    application_name: app?.application_name || app?.product_name || "MDMA Application",
    sections,
    items: [...itemMap.values()]
  };
}

async function ensureApplicationFolderStructure(app) {
  if (!app || isDemoSeedApplication(app)) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("/api/local-files/ensure-structure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(applicationFolderPayload(app)),
      signal: controller.signal
    });
    if (!response.ok) throw new Error(await response.text());
    const result = await response.json();
    app.local_storage_root = result.relative_root;
    app.local_storage_abs_root = result.root;
    persistDemo();
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

async function deleteApplicationFolderStructure(app) {
  if (!app || isDemoSeedApplication(app)) return null;
  const response = await fetch("/api/local-files/delete-structure", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      application_id: app.id,
      application_no: app.application_no || "application"
    })
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

async function deleteSectionSixDeviceFolder(app, deviceName) {
  if (!app || isDemoSeedApplication(app) || !deviceName) return null;
  const response = await fetch("/api/local-files/delete-section6-device-folder", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      application_id: app.id,
      application_no: app.application_no || "application",
      section_name: sectionNameForCode(app, "6"),
      device_list_name: deviceName
    })
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

function ensureAllApplicationFolderStructures() {
  state.applications
    .filter(app => !isDemoSeedApplication(app))
    .forEach(app => {
      ensureApplicationFolderStructure(app).catch(() => {
        showAlert("Could not create one application folder structure in project storage.");
      });
    });
}

function showAppShell() {
  qs("#loginScreen").classList.add("hidden");
  qs(".app-shell").classList.remove("locked");
}

function showLogin() {
  qs("#loginScreen").classList.remove("hidden");
  qs(".app-shell").classList.add("locked");
}

function updateConnection(text, style) {
  const badge = qs("#connectionBadge");
  badge.textContent = text;
  badge.className = `badge ${style}`;
}

function setLoginMessage(message = "", variant = "info") {
  const host = qs("#loginMessage");
  if (!host) return;
  host.textContent = message;
  host.className = `login-message ${variant}${message ? "" : " hidden"}`;
}

async function connectApi() {
  try {
    const email = prompt("Admin email", "admin@sfda-mdma.com");
    const password = prompt("Admin password", "Admin123!ChangeMe");
    if (!email || !password) return;
    const token = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    state.token = token.access_token;
    localStorage.setItem("sfda_token", state.token);
    state.apiConnected = true;
    updateConnection("Connected", "live");
    await refreshFromApi();
  } catch (error) {
    loadDemoData();
    showAlert("Could not connect to the server. Full local workspace is active.");
  }
  render();
}

function getAvatarInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

function updateSidebarProfile(user) {
  const avatar = qs("#userAvatar");
  const name = qs("#userDisplayName");
  const role = qs("#userDisplayRole");
  if (!user) {
    avatar.textContent = "?";
    name.textContent = "Not signed in";
    role.textContent = "";
    return;
  }
  avatar.textContent = getAvatarInitials(user.full_name || user.username || user.email);
  name.textContent = user.full_name || user.username || user.email;
  role.textContent = user.is_admin ? "admin" : user.role || "user";
}

async function login(event) {
  event.preventDefault();
  setLoginMessage("Checking credentials...", "info");
  const data = new FormData(event.currentTarget);
  const username = data.get("username");
  const password = data.get("password");
  try {
    const body = { password };
    body[username.includes("@") ? "email" : "username"] = username;
    const result = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body)
    });
    state.token = result.access_token;
    state.authenticated = true;
    state.apiConnected = true;
    state.currentUser = result.user;
    localStorage.setItem("sfda_token", state.token);
    localStorage.setItem("sfda_authenticated", "true");
    localStorage.setItem("sfda_current_user", JSON.stringify(result.user));
    updateConnection("Connected", "live");
    await refreshFromApi();
    setLoginMessage(`Welcome, ${result.user.full_name || result.user.email}.`, "success");
  } catch (error) {
    setLoginMessage("Wrong credentials or database unavailable. Please check your login details.", "error");
    return;
  }
  showAppShell();
  showAlert(`Welcome, ${state.currentUser?.full_name || state.currentUser?.email || "user"}.`);
  updateSidebarProfile(state.currentUser);
  await loadUsersFromApi();
  render();
}

function logout() {
  localStorage.removeItem("sfda_token");
  localStorage.removeItem("sfda_authenticated");
  localStorage.removeItem("sfda_current_user");
  state.token = null;
  state.currentUser = null;
  state.authenticated = false;
  setLoginMessage("", "info");
  updateSidebarProfile(null);
  showLogin();
}

async function refreshFromApi() {
  try {
    let localApps = [];
    try {
      const serverData = await api("/api/workspace/load");
      if (serverData?.apps?.length) {
        localApps = serverData.apps.filter(app => !isDemoSeedApplication(app));
      }
    } catch (_) { /* workspace not available */ }
    if (!localApps.length) {
      localApps = readWorkspaceJson("sfda_local_apps", "sfda_demo_apps", [])
        .filter(app => !isDemoSeedApplication(app));
    }
    const apiApps = await api("/api/applications/list");
    const mergedApps = [...localApps];
    const localIds = new Set(localApps.map(a => a.id));
    for (const apiApp of apiApps) {
      if (!localIds.has(apiApp.id)) {
        mergedApps.push(apiApp);
      }
    }
    state.applications = mergedApps;
    normalizeDemoApplications();
    ensureSelectedApplication();
    if (state.selectedApplicationId) {
      const detail = await api(`/api/applications/${state.selectedApplicationId}`);
      state.applications = state.applications.map(app => app.id === detail.id ? detail : app);
      state.queries = await api(`/api/queries/list/${state.selectedApplicationId}`);
    }
    state.sections = await api("/api/master/sections");
    if (state.selectedApplicationId) {
      try {
        const docs = await api(`/api/documents/by-application/${state.selectedApplicationId}`);
        for (const doc of docs) {
          if (!state.documents.find(d => d.id === doc.id)) {
            state.documents.push({
              id: doc.id,
              application_id: state.selectedApplicationId,
              required_item_id: doc.required_item_id,
              name: doc.original_filename,
              original_filename: doc.original_filename,
              stored_filename: doc.stored_filename,
              storage_path: doc.path,
              relative_path: doc.file_metadata?.relative_path || "",
              extension: doc.extension,
              file_size: doc.file_size,
              file_hash: doc.file_hash,
              version: "v" + doc.version_no,
              additional: false,
              status: "uploaded",
              sync_state: "synced",
            });
          }
        }
      } catch (_) { /* docs not critical */ }
    }
    state.apiConnected = true;
    updateConnection("Connected", "live");
    persistDemo();
  } catch (error) {
    loadDemoData();
    showAlert("Server not available. Full local workspace loaded.");
  }
}

function switchView(view) {
  qsa(".sidebar-item").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  qsa(".view").forEach(panel => panel.classList.toggle("active", panel.id === view));
  qs("#pageTitle").textContent = pageTitles[view];
}

function renderApplicationSelector() {
  const selector = qs("#applicationSelector");
  ensureSelectedApplication();
  selector.disabled = state.applications.length === 0;
  selector.innerHTML = state.applications.length ? state.applications.map(app => `
    <option value="${app.id}" ${app.id === state.selectedApplicationId ? "selected" : ""}>
      ${app.application_no} - ${app.product_name}${app.last_sync_at ? " [synced]" : ""}
    </option>
  `).join("") : `<option>Create an MDMA application</option>`;
  const app = currentApplication();
  const syncDot = state.autoSyncEnabled ? `<span class="sync-status-dot live" style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--success);margin-right:4px"></span>` : "";
  qs("#sidebarAppCard").innerHTML = app ? `
    <strong>${syncDot}${app.application_no}</strong>
    <span>${app.product_name}</span>
    <small>${Math.round(app.readiness_score || 0)}% readiness${app.last_sync_at ? " | synced" : ""}</small>
  ` : `<span>No application selected</span><small>Create an MDMA application to start the technical file.</small>`;
}

function renderProfileSummary() {
  const app = currentApplication();
  if (!app) {
    qs("#applicationProfileSummary").innerHTML = `
      <div class="empty-state"><strong>No active application</strong><span>Create a new MDMA application to generate sections 2-15, subsection folders, and the dossier checklist.</span></div>
    `;
    return;
  }
  const profile = app.profile || {};
  const deviceLists = app.device_lists || normalizeDeviceLists(profile.device_lists || [], app.product_name);
  const isEditing = state.editingApplicationProfileId === app.id;
  const folderLabel = app.local_storage_abs_root || app.local_storage_root || "Pending folder creation";

  if (isEditing) {
    qs("#applicationProfileSummary").innerHTML = `
      <form id="applicationProfileForm" data-application-id="${app.id}" class="profile-edit-form">
        <div class="profile-form-row">
          <label>Application no<input name="application_no" value="${escapeHtml(app.application_no)}" required maxlength="20"></label>
          <label>Product<input name="product_name" value="${escapeHtml(app.product_name)}" required></label>
        </div>
        <div class="profile-form-row">
          <label>Manufacturer<input name="manufacturer_name" value="${escapeHtml(app.manufacturer_name)}" required></label>
          <label>SFDA class<input name="sfda_class" value="${escapeHtml(app.sfda_class)}" required></label>
        </div>
        <div class="profile-form-row">
          <label>Group type<select name="device_group_type">
            <option value="single_device" ${profile.device_group_type === "single_device" ? "selected" : ""}>Single device</option>
            <option value="family" ${profile.device_group_type === "family" ? "selected" : ""}>Family</option>
            <option value="system" ${profile.device_group_type === "system" ? "selected" : ""}>System</option>
            <option value="procedure_pack" ${profile.device_group_type === "procedure_pack" ? "selected" : ""}>Procedure pack</option>
          </select></label>
          <label>Clinical evidence<select name="clinical_evidence_type">
            <option value="cer" ${profile.clinical_evidence_type === "cer" ? "selected" : ""}>CER</option>
            <option value="equivalence" ${profile.clinical_evidence_type === "equivalence" ? "selected" : ""}>Equivalence</option>
            <option value="pmcf" ${profile.clinical_evidence_type === "pmcf" ? "selected" : ""}>PMCF</option>
            <option value="not_applicable" ${profile.clinical_evidence_type === "not_applicable" ? "selected" : ""}>Not applicable</option>
          </select></label>
        </div>
        <div class="profile-form-row profile-checkbox-row">
          <label><input type="checkbox" name="is_sterile" ${profile.is_sterile ? "checked" : ""}> Sterile</label>
          <label><input type="checkbox" name="has_software" ${profile.has_software ? "checked" : ""}> Software</label>
          <label><input type="checkbox" name="is_electrical" ${profile.is_electrical ? "checked" : ""}> Electrical</label>
          <label><input type="checkbox" name="is_implantable" ${profile.is_implantable ? "checked" : ""}> Implantable</label>
          <label><input type="checkbox" name="has_accessories" ${profile.has_accessories ? "checked" : ""}> Has accessories</label>
        </div>
        <div class="profile-form-row">
          <label>Folder path<textarea readonly>${escapeHtml(folderLabel)}</textarea></label>
        </div>
        <div class="form-actions">
          <button type="submit" class="primary">Save profile</button>
          <button type="button" class="secondary" data-cancel-profile="${app.id}">Cancel</button>
          <button type="button" class="btn-open-folder" data-open-folder="${app.id}">Open folder</button>
        </div>
      </form>
    `;
    return;
  }

  qs("#applicationProfileSummary").innerHTML = `
    <div class="profile-actions">
      <button type="button" class="btn-open-folder" data-open-folder="${app.id}">Open folder</button>
      <button type="button" class="btn-edit" data-edit-profile="${app.id}">Edit profile</button>
    </div>
    <div><span class="profile-label">Application no</span><strong class="profile-value">${escapeHtml(app.application_no)}</strong></div>
    <div><span class="profile-label">Product</span><strong class="profile-value">${escapeHtml(app.product_name)}</strong></div>
    <div><span class="profile-label">Manufacturer</span><strong class="profile-value">${escapeHtml(app.manufacturer_name)}</strong></div>
    <div><span class="profile-label">SFDA class</span><strong class="profile-value">${escapeHtml(app.sfda_class)}</strong></div>
    <div><span class="profile-label">Group type</span><strong class="profile-value">${escapeHtml(profile.device_group_type || "not set")}</strong></div>
    <div><span class="profile-label">Clinical evidence</span><strong class="profile-value">${escapeHtml(profile.clinical_evidence_type || "not set")}</strong></div>
    <div><span class="profile-label">Sterile</span><strong class="profile-value">${profile.is_sterile ? "Yes" : "No"}</strong></div>
    <div><span class="profile-label">Software</span><strong class="profile-value">${profile.has_software ? "Yes" : "No"}</strong></div>
    <div><span class="profile-label">Device/accessory lists</span><strong class="profile-value">${escapeHtml(deviceLists.map(item => item.name).join(", "))}</strong></div>
    <div><span class="profile-label">Local folder</span><strong class="profile-value">${escapeHtml(folderLabel)}</strong></div>
  `;
}

function startEditApplicationProfile(applicationId) {
  state.editingApplicationProfileId = applicationId;
  renderProfileSummary();
}

function cancelEditApplicationProfile() {
  state.editingApplicationProfileId = null;
  renderProfileSummary();
}

async function openApplicationFolder(applicationId) {
  const app = state.applications.find(row => row.id === applicationId);
  if (!app) return;
  if (!app.local_storage_root) {
    try {
      await ensureApplicationFolderStructure(app);
    } catch (error) {
      showAlert("Could not create or open the application folder.");
      return;
    }
  }
  try {
    const response = await fetch("/api/local-files/open-structure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        application_id: app.id,
        application_no: app.application_no,
        relative_root: app.local_storage_root || undefined
      })
    });
    if (!response.ok) throw new Error(await response.text());
    showAlert(`Opened folder for ${app.application_no}.`);
  } catch (error) {
    showAlert(`Could not open folder. ${error.message}`);
  }
}

async function saveApplicationProfileEdit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const appId = form.dataset.applicationId;
  if (!appId) return;
  const app = state.applications.find(row => row.id === appId);
  if (!app) return;
  const data = new FormData(form);
  const updatedProfile = {
    device_group_type: String(data.get("device_group_type") || app.profile?.device_group_type || "single_device"),
    clinical_evidence_type: String(data.get("clinical_evidence_type") || app.profile?.clinical_evidence_type || "cer"),
    is_sterile: data.get("is_sterile") === "on",
    has_software: data.get("has_software") === "on",
    is_electrical: data.get("is_electrical") === "on",
    is_implantable: data.get("is_implantable") === "on",
    has_accessories: data.get("has_accessories") === "on",
    is_reusable: app.profile?.is_reusable || false,
    sterilization_outsourced: app.profile?.sterilization_outsourced || false,
    device_lists: (app.device_lists || []).map(d => typeof d === "object" ? d.name : d)
  };
  const payload = {
    application_no: String(data.get("application_no") || app.application_no).trim() || app.application_no,
    application_name: String(data.get("application_name") || app.application_name).trim() || app.application_name,
    product_name: String(data.get("product_name") || app.product_name).trim() || app.product_name,
    manufacturer_name: String(data.get("manufacturer_name") || app.manufacturer_name).trim() || app.manufacturer_name,
    sfda_class: String(data.get("sfda_class") || app.sfda_class).trim() || app.sfda_class,
    profile: updatedProfile
  };

  app.application_no = payload.application_no;
  app.application_name = payload.application_name;
  app.product_name = payload.product_name;
  app.manufacturer_name = payload.manufacturer_name;
  app.sfda_class = payload.sfda_class;
  app.profile = { ...app.profile, ...updatedProfile };

  if (state.apiConnected && !isDemoSeedApplication(app) && !String(app.id).startsWith("local-")) {
    try {
      const updatedApp = await api(`/api/applications/${app.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
      Object.assign(app, updatedApp);
      app.profile = updatedApp.profile || app.profile;
      showAlert("Application profile saved to the backend.");
    } catch (error) {
      showAlert(`Save failed on backend. Changes are kept locally. ${error.message}`);
    }
  } else {
    showAlert("Application profile saved locally.");
  }

  recalculateApplication(app);
  state.editingApplicationProfileId = null;
  persistDemo();
  render();
}

function renderDashboard() {
  const app = currentApplication();
  if (!app) {
    qs("#metricReadiness").textContent = "0%";
    qs("#metricItems").textContent = "0";
    qs("#metricQueries").textContent = "0";
    qs("#metricFindings").textContent = "0";
    qs("#activeApplicationLabel").textContent = "No active application";
    renderProfileSummary();
    qs("#sectionReadiness").innerHTML = `<div class="empty-state"><strong>No technical file yet</strong><span>Create an MDMA application to generate the section-wise readiness dashboard.</span></div>`;
    qs("#criticalGaps").innerHTML = `<div class="empty-state"><strong>No gaps to review</strong><span>Gaps will appear after application sections and evidence items are created.</span></div>`;
    return;
  }
  const items = app.required_items || [];
  const gaps = items.filter(item => item.completion_score < 60 && !item.is_not_applicable);
  qs("#metricReadiness").textContent = `${Math.round(app.readiness_score || 0)}%`;
  qs("#metricItems").textContent = items.length;
  qs("#metricQueries").textContent = state.queries.filter(query => query.status !== "closed").length;
  qs("#metricFindings").textContent = gaps.length;
  qs("#activeApplicationLabel").textContent = `${app.application_no} - ${app.product_name}`;
  renderProfileSummary();
  qs("#sectionReadiness").innerHTML = visibleSectionsForApplication(app).map(section => {
    const sectionItems = (app.required_items || []).filter(item => item.field_code === section.section_code || item.field_code.startsWith(`${section.section_code}.`));
    const mandatoryItems = sectionItems.filter(item => item.default_required !== false && !item.is_not_applicable);
    const scoreLabel = mandatoryItems.length ? `${Math.round(section.completion_score)}%` : "Not scored";
    return `
    <article class="section-row">
      <div>
        <strong>${displaySectionCode(app, section.section_code)} ${section.section_name}</strong>
        <div class="progress"><span style="width:${section.completion_score}%"></span></div>
      </div>
      <strong>${scoreLabel}</strong>
    </article>
  `;
  }).join("");
  qs("#criticalGaps").innerHTML = `
    <div class="gaps-header">
      <span class="gaps-count">${gaps.length} gap${gaps.length !== 1 ? 's' : ''}</span>
      <button class="secondary compact" type="button" data-toggle-gaps>${gaps.length ? (state.gapsCollapsed ? 'Expand' : 'Collapse') : ''}</button>
    </div>
    <div class="gaps-body" ${state.gapsCollapsed ? 'hidden' : ''}>
      ${gaps.length ? gaps.map(item => `
        <article class="gap-card" data-field="${item.field_code}">
          <div class="gap-card-top">
            <div class="gap-card-info">
              <strong class="gap-field-code">${displayFieldCode(app, item.field_code)}</strong>
              <span class="gap-field-name">${item.field_name}</span>
            </div>
            <span class="gap-score-badge">${Math.round(item.completion_score)}%</span>
          </div>
          <div class="gap-card-bar"><span style="width:${item.completion_score}%"></span></div>
          <div class="gap-card-meta">
            <span class="status-pill status-gap">${item.latest_analysis_status || 'gap'}</span>
            <span class="gap-section-name">${sectionNameForCode(app, item.field_code.split('.')[0])}</span>
          </div>
        </article>
      `).join("") : `<div class="empty-state"><strong>No critical gaps</strong><span>All mandatory items are above 60% completion.</span></div>`}
    </div>
  `;
  const toggleBtn = qs("[data-toggle-gaps]");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      state.gapsCollapsed = !state.gapsCollapsed;
      renderDashboard();
    });
  }
}

function renderApplications() {
  const term = qs("#searchInput").value.toLowerCase();
  const apps = state.applications.filter(app =>
    [app.application_no, app.application_name, app.manufacturer_name].join(" ").toLowerCase().includes(term)
  );

  function scoreColumn(score) {
    if (score >= 100) return "complete";
    if (score >= 71) return "almost-ready";
    if (score >= 31) return "in-progress";
    return "draft";
  }

  function scoreLabel(col) {
    return { draft: "Draft", "in-progress": "In Progress", "almost-ready": "Almost Ready", complete: "Complete" }[col];
  }

  function scoreBtnClass(score) {
    if (score >= 100) return "complete-score";
    if (score >= 71) return "almost-ready-score";
    if (score >= 31) return "in-progress-score";
    return "draft-score";
  }

  const columns = ["draft", "in-progress", "almost-ready", "complete"];
  const grouped = { draft: [], "in-progress": [], "almost-ready": [], complete: [] };
  apps.forEach(app => grouped[scoreColumn(app.readiness_score || 0)].push(app));

  const total = apps.length;
  state.kanbanCollapsed = state.kanbanCollapsed || {};

  qs("#applicationList").innerHTML = apps.length ? `
    <div class="kanban-header-bar">
      <span class="kanban-total">${total} dossier${total !== 1 ? "s" : ""}</span>
    </div>
    <div class="kanban-board">
      ${columns.map(col => `
        <div class="kanban-column" data-column="${col}" ${state.kanbanCollapsed[col] ? 'data-collapsed="true"' : ""}>
          <div class="kanban-column-header" data-toggle-kanban="${col}">
            ${scoreLabel(col)}
            <span class="kanban-count">${grouped[col].length}</span>
            <span class="kanban-collapse-icon">&#9660;</span>
          </div>
          <div class="kanban-column-body">
            ${grouped[col].length ? grouped[col].map(app => `
              <article class="kanban-card" data-app-id="${app.id}">
                <h3>${escapeHtml(app.application_name)}</h3>
                <div class="kanban-sub">
                  <strong>${escapeHtml(app.application_no)}</strong> &middot; ${escapeHtml(app.product_name)} &middot; ${escapeHtml(app.manufacturer_name)}
                </div>
                <div class="kanban-progress">
                  <div class="kanban-progress-bar" style="width:${Math.round(app.readiness_score || 0)}%"></div>
                </div>
                <div class="kanban-card-actions">
                  <span class="kanban-sync${app.last_sync_at ? " synced" : ""}">${app.last_sync_at ? "synced" : "not synced"}</span>
                  <button class="kanban-open-btn ${scoreBtnClass(app.readiness_score || 0)}" data-select-app="${app.id}">Open ${Math.round(app.readiness_score || 0)}%</button>
                  <button class="kanban-delete-btn" data-delete-app="${app.id}" title="Delete dossier">&times;</button>
                </div>
              </article>
            `).join("") : `<div class="kanban-empty">No dossiers</div>`}
          </div>
        </div>
      `).join("")}
    </div>
  ` : `<div class="empty-state"><strong>No applications yet</strong><span>Create the first MDMA application from the panel on the right. The system will build the full technical-file workspace and local folders.</span></div>`;

  qsa("[data-select-app]").forEach(button => button.addEventListener("click", async () => {
    state.selectedApplicationId = button.dataset.selectApp;
    persistDemo();
    await scanActiveApplicationFolder();
    render();
    switchView("dashboard");
  }));
  qsa("[data-delete-app]").forEach(button => button.addEventListener("click", () => deleteApplication(button.dataset.deleteApp)));
  qsa("[data-toggle-kanban]").forEach(header => header.addEventListener("click", () => {
    const col = header.dataset.toggleKanban;
    state.kanbanCollapsed[col] = !state.kanbanCollapsed[col];
    renderApplications();
  }));
}

async function deleteApplication(applicationId) {
  const app = state.applications.find(row => row.id === applicationId);
  if (!app || isDemoSeedApplication(app)) return;
  const confirmed = await confirmAction({
    title: "Delete application?",
    message: `Delete ${app.application_no} - ${app.product_name}? This permanently removes it from the database and deletes its local storage folder.`,
    confirmText: "Delete Application",
    tone: "danger"
  });
  if (!confirmed) return;
  try {
    await api(`/api/applications/${applicationId}`, { method: "DELETE" });
  } catch (e) {
    console.warn("DB delete failed (app may already be gone), proceeding with local cleanup:", e.message);
  }
  await deleteApplicationFolderStructure(app).catch(() => {
    showAlert("Application removed from the app, but its local storage folder could not be deleted.");
  });
  await refreshFromApi();
  persistDemo();
  render();
  showAlert(`Deleted ${app.application_no}.`);
}

function statusClass(item) {
  if (item.is_not_applicable) return "status-na";
  if (item.default_required === false) return "status-na";
  if (item.completion_score >= 80) return "status-complete";
  if (item.completion_score < 50) return "status-gap";
  return "status-required";
}

function sectionCollapseKey(appId, sectionCode) {
  return `${appId || "app"}:${sectionCode}`;
}

function isSectionCollapsed(appId, sectionCode) {
  return state.collapsedSections[sectionCollapseKey(appId, sectionCode)] === true;
}

function setSectionCollapsed(appId, sectionCode, collapsed) {
  const key = sectionCollapseKey(appId, sectionCode);
  if (collapsed) {
    state.collapsedSections[key] = true;
  } else {
    delete state.collapsedSections[key];
  }
  localStorage.setItem("sfda_collapsed_sections", JSON.stringify(state.collapsedSections));
}

function setAllTechnicalSectionsCollapsed(collapsed) {
  const app = currentApplication();
  if (!app) return;
  (app.sections || []).forEach(section => setSectionCollapsed(app.id, section.section_code, collapsed));
  renderTechnicalFile();
}

function renderTechnicalFilePreservingDeviceScroll() {
  const editor = qs(".section6-editor-panel");
  const body = qs(".section6-editor-body");
  const scrollEl = body || editor;
  const scrollTop = scrollEl?.scrollTop || 0;
  const scrollLeft = scrollEl?.scrollLeft || 0;
  renderTechnicalFile();
  const refreshed = qs(".section6-editor-panel");
  const refreshedBody = qs(".section6-editor-body");
  const refreshedScroll = refreshedBody || refreshed;
  if (refreshedScroll) {
    refreshedScroll.scrollTop = scrollTop;
    refreshedScroll.scrollLeft = scrollLeft;
  }
}

function renderTechnicalFile() {
  const app = currentApplication();
  if (!app) {
    qs("#technicalFileWorkspace").innerHTML = `<div class="empty-state"><strong>No active technical file</strong><span>Create or select an application to open the section-wise dossier workspace.</span></div>`;
    return;
  }
  const items = (app.required_items || []).filter(item => !state.incompleteOnly || item.completion_score < 80);
  const sections = visibleSectionsForApplication(app);
  const storagePath = app.local_storage_abs_root || app.local_storage_root || "";
  qs("#technicalFileWorkspace").innerHTML = `
    <div class="tf-toolbar" style="display:flex;gap:8px;align-items:center;margin-bottom:12px;padding:8px 12px;background:var(--surface);border-radius:var(--radius-lg);border:1px solid var(--border)">
      <span class="muted" style="font-size:0.8rem">${storagePath ? "Folder: " + escapeHtml(storagePath) : ""}</span>
      <div style="margin-left:auto;display:flex;gap:6px;align-items:center">
        ${state.apiConnected ? `
        <label class="auto-sync-toggle" style="display:inline-flex;align-items:center;gap:4px;font-size:0.75rem;cursor:pointer;padding:4px 8px;border-radius:var(--radius-sm);background:var(--surface-2);border:1px solid var(--border)">
          <input type="checkbox" id="autoSyncToggle" ${state.autoSyncEnabled ? "checked" : ""} style="margin:0">
          <span>Auto Sync</span>
          <span class="sync-status-dot ${state.autoSyncEnabled ? "live" : ""}" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${state.autoSyncEnabled ? "var(--success)" : "var(--muted)"}"></span>
        </label>
        ` : ""}
        <button id="scanFolderBtn" class="secondary" type="button" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;font-size:0.8rem">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          Scan Folder
          ${app.last_sync_result ? `<span class="sync-badge" style="margin-left:4px;font-size:0.7rem;opacity:0.7">${app.last_sync_result.new_documents > 0 ? app.last_sync_result.new_documents + " new" : "synced"}</span>` : ""}
        </button>
      </div>
    </div>
  ` + sections.map(section => {
    const sectionCode = section.section_code;
    const visibleSectionCode = displaySectionCode(app, sectionCode);
    const sectionItems = items.filter(item => item.field_code === sectionCode || item.field_code.startsWith(`${sectionCode}.`));
    const sectionName = section?.section_name || masterSections.find(row => row[0] === sectionCode)?.[1] || "Section";
    const collapsed = isSectionCollapsed(app?.id, sectionCode);
    const allSectionItems = (app.required_items || []).filter(item => item.field_code === sectionCode || item.field_code.startsWith(`${sectionCode}.`));
    const mandatoryCount = allSectionItems.filter(item => item.default_required !== false && !item.is_not_applicable).length;
    const optionalCount = allSectionItems.filter(item => item.default_required === false && !item.is_not_applicable).length;
    const notApplicableCount = allSectionItems.filter(item => item.is_not_applicable).length;
    const summaryParts = [
      `${mandatoryCount} mandatory field(s)`,
      `${optionalCount} optional field(s)`
    ];
    if (notApplicableCount) summaryParts.push(`${notApplicableCount} not applicable`);
    return `
      <section class="tf-section ${collapsed ? "collapsed" : ""}" data-section-code="${sectionCode}">
        <button class="tf-section-header" type="button" data-toggle-section="${sectionCode}" aria-expanded="${!collapsed}">
          <div>
            <h3>${visibleSectionCode} ${sectionName}</h3>
            <p class="muted">${summaryParts.join(", ")}.</p>
          </div>
          <div class="section-header-actions">
            <strong>${mandatoryCount ? `${Math.round(section?.completion_score || 0)}%` : "Not scored"}</strong>
            <span class="collapse-indicator">${collapsed ? "Open" : "Close"}</span>
          </div>
        </button>
        <div class="tf-collapsible" ${collapsed ? "hidden" : ""}>
        <div class="tf-items">
          ${sectionCode === "4" ? renderSectionFour(app) : (sectionItems.length ? renderSectionItems(sectionCode, sectionItems) : `<div class="empty-state"><strong>No fixed portal fields in this section</strong><span>Use the additional documents area below for section-level evidence, letters, tables, or future SFDA requirements.</span></div>`)}
        </div>
          ${renderAdditionalSectionDocuments(sectionCode, sectionName)}
        </div>
      </section>
    `;
  }).join("");
  qsa("[data-toggle-section]").forEach(button => {
    button.addEventListener("click", () => {
      const sectionCode = button.dataset.toggleSection;
      setSectionCollapsed(app?.id, sectionCode, !isSectionCollapsed(app?.id, sectionCode));
      renderTechnicalFile();
    });
  });
  const scanBtn = qs("#scanFolderBtn");
  if (scanBtn) {
    scanBtn.addEventListener("click", async () => {
      if (state.syncInProgress) return;
      state.syncInProgress = true;
      scanBtn.disabled = true;
      scanBtn.innerHTML = '<span style="display:inline-flex;align-items:center;gap:4px"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> Scanning...</span>';
      try {
        await scanActiveApplicationFolder();
        afterSyncRecalculate();
      } catch (e) {
        console.warn("scan error:", e);
      } finally {
        state.syncInProgress = false;
        renderTechnicalFile();
        scanBtn.disabled = false;
        scanBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg> Scan Folder';
      }
    });
  }
  const autoSyncCheckbox = qs("#autoSyncToggle");
  if (autoSyncCheckbox) {
    autoSyncCheckbox.addEventListener("change", async () => {
      state.autoSyncEnabled = autoSyncCheckbox.checked;
      localStorage.setItem("sfda_auto_sync", state.autoSyncEnabled);
      if (state.apiConnected) {
        try {
          await fetch("/api/local-files/watcher/toggle", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              application_id: app?.id || "",
              application_no: app?.application_no || "",
              enabled: state.autoSyncEnabled,
            }),
          });
        } catch (e) {
          console.warn("watcher toggle failed:", e);
        }
      }
      renderTechnicalFile();
    });
  }
  qsa("[data-add-rare-section6]").forEach(button => {
    button.addEventListener("click", () => addRareSectionSixDeviceField(button.dataset.deviceListId, button.dataset.addRareSection6));
  });
  qsa("[data-edit-section6-device]").forEach(button => {
    button.addEventListener("click", async () => {
      const deviceListId = button.dataset.editSection6Device;
      await syncDeviceInputsFromDisk(deviceListId, true);
      state.activeSectionSixDeviceId = deviceListId;
      renderTechnicalFile();
    });
  });
  qsa("[data-close-section6-editor]").forEach(button => {
    button.addEventListener("click", () => {
      state.activeSectionSixDeviceId = null;
      renderTechnicalFile();
    });
  });
  qsa(".section6-editor-overlay").forEach(overlay => {
    overlay.addEventListener("click", event => {
      if (event.target !== overlay) return;
      state.activeSectionSixDeviceId = null;
      renderTechnicalFile();
    });
  });
  qsa("[data-delete-section6-device]").forEach(button => {
    button.addEventListener("click", () => deleteSectionSixDevice(button.dataset.deleteSection6Device));
  });
  qsa("[data-sync-section6-device]").forEach(button => {
    button.addEventListener("click", () => syncDeviceInputsFromDisk(button.dataset.syncSection6Device));
  });
  qsa("[data-toggle-device-additional]").forEach(button => {
    button.addEventListener("click", () => {
      const deviceListId = button.dataset.toggleDeviceAdditional;
      state.deviceAdditionalEditors[deviceListId] = !state.deviceAdditionalEditors[deviceListId];
      renderTechnicalFilePreservingDeviceScroll();
    });
  });
  // Section 4 events
  qsa("input[name='design_facility_same']").forEach(radio => {
    radio.addEventListener("change", () => updateSection4Profile("design_facility_same_as_legal_mfg", radio.value === "yes"));
  });
  qsa("input[name='manufacturing_facility_same']").forEach(radio => {
    radio.addEventListener("change", () => updateSection4Profile("manufacturing_facility_same_as_legal_mfg", radio.value === "yes"));
  });
  qsa("input[name='has_critical_subcontractors']").forEach(radio => {
    radio.addEventListener("change", () => updateSection4Profile("has_critical_subcontractors", radio.value === "yes"));
  });
  qs("#addSubcontractorBtn")?.addEventListener("click", showSubcontractorModal);
  qsa(".edit-subcontractor-btn").forEach(btn => {
    btn.addEventListener("click", () => editSubcontractor(btn.dataset.subcontractorId));
  });
  qsa(".delete-subcontractor-btn").forEach(btn => {
    btn.addEventListener("click", () => deleteSubcontractor(btn.dataset.subcontractorId));
  });
  wireEvidencePanels();
  wireDeviceAdditionalUploads();
  wireSectionAdditionalUploads();
}

function updateSection4Profile(key, value) {
  const app = currentApplication();
  if (!app) return;
  app.profile = app.profile || {};
  app.profile[key] = value;
  if (key === "has_critical_subcontractors" && !value) {
    const removedItemIds = new Set((app.required_items || []).filter(item => item.subcontractor_id).map(item => item.id));
    app.subcontractors = [];
    state.documents = state.documents.filter(doc => !removedItemIds.has(doc.required_item_id));
  }
  recalculateApplication(app);
  persistDemo();
  renderTechnicalFile();
}

function showSubcontractorModal() {
  qs("#subcontractorModal").classList.remove("hidden");
  setTimeout(() => qs("#subcontractorName").focus(), 100);
}

function hideSubcontractorModal() {
  qs("#subcontractorModal").classList.add("hidden");
  qs("#subcontractorForm").reset();
  state.editingSubcontractorId = null;
  qs("#subcontractorModalTitle").textContent = "Add Critical Subcontractor";
}

function showNewDossierModal() {
  qs("#newDossierModal").classList.remove("hidden");
  setTimeout(() => qs("#newDossierForm input").focus(), 100);
}

function hideNewDossierModal() {
  qs("#newDossierModal").classList.add("hidden");
  qs("#newDossierForm").reset();
}

async function importFolderFromNewDossierModal() {
  const btn = qs("#newDossierImportBtn");
  btn.disabled = true;
  btn.textContent = "Selecting folder...";
  try {
    const result = await api("/api/local-files/browse-server", {
      method: "POST",
      timeoutMs: 120000,
    });
    hideNewDossierModal();
    await refreshFromApi();
    const importedApp = state.applications.find(a => a.id === result.id);
    if (importedApp) {
      await ensureApplicationFolderStructure(importedApp).catch(() => {});
    }
    render();
    switchView("dashboard");
    showAlert(`Imported "${result.folder_name}" as a new dossier.`, "success");
  } catch (e) {
    if (e.message && e.message.includes("No folder selected")) return;
    showAlert("Import failed: " + (e.message || e), "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Browse & Import Folder";
  }
}

function editSubcontractor(subcontractorId) {
  const app = currentApplication();
  if (!app) return;
  const subcontractor = (app.subcontractors || []).find(sub => sub.id === subcontractorId);
  if (!subcontractor) return;
  state.editingSubcontractorId = subcontractorId;
  qs("#subcontractorModalTitle").textContent = "Edit Subcontractor";
  qs("#subcontractorName").value = subcontractor.name;
  qs("#subcontractorAddress").value = subcontractor.address;
  qs("#subcontractorContacts").value = subcontractor.contacts;
  showSubcontractorModal();
}

function deleteSubcontractor(subcontractorId) {
  const app = currentApplication();
  if (!app) return;
  const subcontractor = (app.subcontractors || []).find(sub => sub.id === subcontractorId);
  if (!subcontractor) return;
  if (confirm(`Are you sure you want to delete "${subcontractor.name}"?`)) {
    const removedItemIds = new Set((app.required_items || []).filter(item => item.subcontractor_id === subcontractorId).map(item => item.id));
    app.subcontractors = (app.subcontractors || []).filter(sub => sub.id !== subcontractorId);
    state.documents = state.documents.filter(doc => !removedItemIds.has(doc.required_item_id));
    recalculateApplication(app);
    persistDemo();
    renderTechnicalFile();
    showAlert(`Subcontractor "${subcontractor.name}" deleted.`);
  }
}

function addSubcontractor(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const files = qs("#subcontractorFile").files;
  const app = currentApplication();
  if (!app) return;

  const isEdit = state.editingSubcontractorId;
  let subcontractor;

  if (isEdit) {
    subcontractor = (app.subcontractors || []).find(sub => sub.id === state.editingSubcontractorId);
    if (!subcontractor) return;
    subcontractor.name = data.get("name");
    subcontractor.address = data.get("address");
    subcontractor.contacts = data.get("contacts");
  } else {
    subcontractor = {
      id: `sub-${Date.now()}`,
      name: data.get("name"),
      address: data.get("address"),
      contacts: data.get("contacts"),
      attachments: []
    };
    app.subcontractors = app.subcontractors || [];
    app.subcontractors.push(subcontractor);
  }

  // Handle file uploads
  if (files.length > 0) {
    for (const file of files) {
      const doc = {
        id: `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        application_id: app.id,
        name: file.name,
        original_filename: file.name,
        item: `Subcontractor support document - ${subcontractor.name}`,
        version: "v1",
        status: "uploaded",
        relative_path: `subcontractor/${subcontractor.id}/${file.name}`
      };
      if (!subcontractor.attachments) subcontractor.attachments = [];
      subcontractor.attachments.push(doc);
      state.documents.unshift(doc);
    }
  }

  persistDemo();
  recalculateApplication(app);
  persistDemo();
  hideSubcontractorModal();
  renderTechnicalFile();
  showAlert(isEdit ? "Subcontractor updated successfully." : "Subcontractor added successfully.");
}

function renderSectionFour(app) {
  const profile = app.profile || {};
  const subcontractors = app.subcontractors || [];
  return `
    <div class="section4-facilities">
      <div class="facility-question">
        <label>Design facility same as legal manufacturer?</label>
        <div class="radio-group">
          <label><input type="radio" name="design_facility_same" value="yes" ${profile.design_facility_same_as_legal_mfg ? "checked" : ""}> Yes</label>
          <label><input type="radio" name="design_facility_same" value="no" ${!profile.design_facility_same_as_legal_mfg ? "checked" : ""}> No</label>
        </div>
      </div>
      <div class="facility-question">
        <label>Manufacturing facility same as legal manufacturer?</label>
        <div class="radio-group">
          <label><input type="radio" name="manufacturing_facility_same" value="yes" ${profile.manufacturing_facility_same_as_legal_mfg ? "checked" : ""}> Yes</label>
          <label><input type="radio" name="manufacturing_facility_same" value="no" ${!profile.manufacturing_facility_same_as_legal_mfg ? "checked" : ""}> No</label>
        </div>
      </div>
      <div class="facility-question">
        <label>Is there any critical subcontractor?</label>
        <div class="radio-group">
          <label><input type="radio" name="has_critical_subcontractors" value="yes" ${profile.has_critical_subcontractors ? "checked" : ""}> Yes</label>
          <label><input type="radio" name="has_critical_subcontractors" value="no" ${!profile.has_critical_subcontractors ? "checked" : ""}> No</label>
        </div>
      </div>
      ${profile.has_critical_subcontractors ? `
        <div class="subcontractors-section">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <h4>Critical Subcontractors</h4>
            <button id="addSubcontractorBtn" class="primary" type="button">Add Subcontractor</button>
          </div>
          <div class="subcontractors-list">
            ${subcontractors.map(sub => `
              <div class="subcontractor-item" data-subcontractor-id="${sub.id}">
                <div style="display: flex; justify-content: space-between; align-items: start;">
                  <div style="flex: 1;">
                    <h4>${escapeHtml(sub.name)}</h4>
                    <p><strong>Address:</strong> ${escapeHtml(sub.address)}</p>
                    <p><strong>Contacts:</strong> ${escapeHtml(sub.contacts)}</p>
                    ${sub.attachments && sub.attachments.length ? `
                      <div class="attachments">
                        <strong>Attachments:</strong>
                        ${sub.attachments.map(att => `<a href="${storageRelativeUrl(att.relative_path)}" target="_blank">${escapeHtml(att.name)}</a>`).join(", ")}
                      </div>
                    ` : ""}
                  </div>
                  <div style="display: flex; gap: 0.5rem;">
                    <button class="secondary edit-subcontractor-btn" data-subcontractor-id="${sub.id}" type="button">Edit</button>
                    <button class="secondary delete-subcontractor-btn" data-subcontractor-id="${sub.id}" style="color: var(--danger);" type="button">Delete</button>
                  </div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}
    </div>
  `;
}

function renderSectionItems(sectionCode, sectionItems) {
  if (sectionCode !== "6") {
    return sectionItems.map(renderEvidencePanel).join("");
  }
  const commonItems = sectionItems.filter(item => !item.device_list_id);
  const groupedByDevice = sectionItems.reduce((acc, item) => {
    if (!item.device_list_id) return acc;
    const key = item.device_list_id || "primary-device";
    acc[key] = acc[key] || { name: item.device_list_name || "Primary device", items: [] };
    acc[key].items.push(item);
    return acc;
  }, {});
  const commonBlock = commonItems.length ? `
    <div class="device-dataset section6-common-dataset">
      <div class="device-dataset-header">
        <strong>Common Section 6 evidence</strong>
        <span>${commonItems.length} shared field(s) used for all device/accessory lists</span>
      </div>
      <div class="device-dataset-items">
        ${commonItems.map(renderEvidencePanel).join("")}
      </div>
    </div>
  ` : "";
  const deviceCards = `
    <div class="section6-card-grid">
      ${Object.entries(groupedByDevice).map(([deviceListId, group]) => renderSectionSixDeviceCard(deviceListId, group)).join("")}
    </div>
  `;
  return commonBlock + deviceCards + renderSectionSixDeviceEditor(groupedByDevice);
}

function sectionSixDeviceCompletion(items) {
  const scored = items.filter(item => !item.is_not_applicable && item.default_required !== false);
  if (!scored.length) return 0;
  return Math.round(scored.reduce((total, item) => total + Number(item.completion_score || 0), 0) / scored.length);
}

function renderSectionSixDeviceCard(deviceListId, group) {
  const docs = group.items.reduce((total, item) => total + documentsForItem(item.id).length, 0);
  const completion = sectionSixDeviceCompletion(group.items);
  const missing = group.items.filter(item => item.default_required !== false && !item.is_not_applicable && Number(item.completion_score || 0) < 100).length;
  const exportInfo = currentApplication()?.device_info_files?.[deviceListId];
  const exportUrl = storageRelativeUrl(exportInfo?.relative_path);
  const name = group.name;
  
  return `
    <article class="section6-device-card">
      <span class="ribbon"><span class="ribbon-text">${name}</span></span>
      <div class="section6-device-card-top">
        <span class="status-pill ${completion >= 80 ? "status-complete" : completion < 50 ? "status-gap" : "status-required"}">${completion}%</span>
        <span class="fields-count">${group.items.length} fields</span>
      </div>
      <div class="section6-device-card-body">
        <div><span>Docs</span><strong>${docs}</strong></div>
        <div><span>Open</span><strong>${missing}</strong></div>
        <div><span>Portal</span><strong>${exportUrl ? `<a href="${exportUrl}" target="_blank" rel="noopener">Open</a>` : "Pending"}</strong></div>
      </div>
      <div class="section6-device-card-actions">
        <button class="primary" type="button" data-edit-section6-device="${deviceListId}">Edit</button>
        <button class="secondary" type="button" data-sync-section6-device="${deviceListId}">Sync</button>
        <button class="danger" type="button" data-delete-section6-device="${deviceListId}">Delete</button>
      </div>
    </article>
  `;
}

function renderSectionSixDeviceEditor(groupedByDevice) {
  const deviceListId = state.activeSectionSixDeviceId;
  if (!deviceListId || !groupedByDevice[deviceListId]) return "";
  const group = groupedByDevice[deviceListId];
  const additionalOpen = state.deviceAdditionalEditors[deviceListId] === true;
  const additionalDocs = additionalDocsForDevice(deviceListId);
  return `
    <div class="section6-editor-overlay">
      <section class="section6-editor-panel">
        <header class="section6-editor-header">
          <div>
            <p class="eyebrow">Device/accessory detail editor</p>
            <h3>${group.name}</h3>
            <span>${group.items.length} device-specific field(s), including classification rationale, IFU, and marketing/catalog evidence.</span>
          </div>
          <div class="section6-editor-actions">
            <button class="secondary" type="button" data-close-section6-editor>Close</button>
          </div>
        </header>
        <div class="section6-editor-body">
          ${group.items.map(renderEvidencePanel).join("")}
          <section class="device-additional-panel" data-device-additional="${deviceListId}" data-device-name="${escapeHtml(group.name)}">
            <div class="device-additional-head">
              <div>
                <strong>Additional device field</strong>
                <span>${additionalDocs.length ? `${additionalDocs.length} additional item(s)` : "Optional text and attachment for this device."}</span>
              </div>
              <button class="secondary" type="button" data-toggle-device-additional="${deviceListId}">${additionalOpen ? "Hide" : "Add Text / Attachment"}</button>
            </div>
            ${additionalOpen ? `
              <div class="device-additional-form">
                <input type="text" data-device-additional-title placeholder="Additional field title">
                <textarea data-device-additional-text rows="3" placeholder="Additional field text"></textarea>
                <input type="file" data-device-additional-file accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" multiple>
                <button class="secondary" type="button" data-device-additional-upload>Save Additional Field</button>
              </div>
            ` : ""}
            <div class="mini-doc-list">
              ${additionalDocs.map(renderDocumentChip).join("")}
            </div>
          </section>
        </div>
      </section>
    </div>
  `;
}

function documentsForItem(itemId) {
  return state.documents.filter(doc => doc.application_id === currentApplication()?.id && doc.required_item_id === itemId);
}

function additionalDocsForDevice(deviceListId) {
  return state.documents.filter(doc =>
    doc.application_id === currentApplication()?.id &&
    doc.device_list_id === deviceListId &&
    doc.additional_device === true
  );
}

function ensureDocumentIds() {
  let changed = false;
  state.documents.forEach((doc, index) => {
    if (!doc.id) {
      doc.id = `doc-${doc.application_id || "app"}-${Date.now()}-${index}`;
      changed = true;
    }
  });
  if (changed) persistDemo();
}

function documentDisplayName(doc) {
  return doc.stored_filename || doc.name || doc.original_filename || "document";
}

function storageUrl(doc) {
  if (!doc?.relative_path) return "";
  return storageRelativeUrl(doc.relative_path);
}

function storageRelativeUrl(relativePath) {
  if (!relativePath) return "";
  const normalized = String(relativePath).replace(/\\/g, "/").replace(/^\/+/, "");
  return `/storage/${normalized.split("/").map(encodeURIComponent).join("/")}`;
}

function isSectionSixDeviceItem(item) {
  return item?.field_code?.startsWith("6.") && item.device_list_id && isSectionSixDeviceSpecificField(item.field_code);
}

function deviceInfoValue(item, input) {
  if (item.field_code === "6.1.11") {
    if (input.use_type === "single_use") return "Single use";
    if (input.use_type === "reusable") {
      return `Reusable${input.number_of_uses ? ` - number of uses: ${input.number_of_uses}` : ""}`;
    }
    return "";
  }
  if (item.field_code === "6.1.12") {
    if (input.sterility_status === "sterile") return "Sterile";
    if (input.sterility_status === "non_sterile") return "Non-sterile";
    return "";
  }
  return input.field_information || "";
}

function deviceInfoFields(app, deviceListId) {
  return (app?.required_items || [])
    .filter(item => item.device_list_id === deviceListId && isSectionSixDeviceSpecificField(item.field_code))
    .sort((left, right) => left.field_code.localeCompare(right.field_code, undefined, { numeric: true }))
    .map(item => {
      const input = getItemInput(item.id);
      return {
        field_code: item.field_code,
        field_name: item.field_name,
        value: deviceInfoValue(item, input),
        documents: documentsForItem(item.id).map(documentDisplayName)
      };
    });
}

async function writeDeviceInfoTextFile(app, deviceListId) {
  if (!app || isDemoSeedApplication(app) || !deviceListId) return null;
  const deviceList = (app.device_lists || []).find(row => row.id === deviceListId);
  if (!deviceList) return null;
  const response = await fetch("/api/local-files/write-device-info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      application_id: app.id,
      application_no: app.application_no || "application",
      application_name: app.application_name || app.product_name || "MDMA Application",
      section_name: sectionNameForCode(app, "6"),
      device_list_name: deviceList.name,
      fields: deviceInfoFields(app, deviceListId)
    })
  });
  if (!response.ok) throw new Error(await response.text());
  const result = await response.json();
  app.device_info_files = { ...(app.device_info_files || {}), [deviceListId]: result };
  persistDemo();
  return result;
}

function scheduleDeviceInfoTextWrite(deviceListId, delay = 700) {
  const app = currentApplication();
  if (!app || !deviceListId || isDemoSeedApplication(app)) return;
  clearTimeout(state.deviceInfoWriteTimers[deviceListId]);
  state.deviceInfoWriteTimers[deviceListId] = setTimeout(() => {
    writeDeviceInfoTextFile(app, deviceListId).catch(() => {
      showAlert("Device portal text file could not be refreshed in project storage.");
    });
  }, delay);
}

async function syncDeviceInputsFromDisk(deviceListId, silent = false) {
  const app = currentApplication();
  if (!app || !deviceListId) return 0;
  const deviceList = (app.device_lists || []).find(row => row.id === deviceListId);
  if (!deviceList) return 0;
  try {
    const response = await fetch("/api/local-files/read-device-info", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        application_id: app.id,
        application_no: app.application_no || "application",
        section_name: sectionNameForCode(app, "6"),
        device_list_name: deviceList.name,
      })
    });
    if (!response.ok) throw new Error(await response.text());
    const result = await response.json();
    let synced = 0;
    const inputs = itemInputs();
    for (const field of result.fields) {
      const item = (app.required_items || []).find(
        row => row.field_code === field.field_code && row.device_list_id === deviceListId
      );
      if (!item) continue;
      const existing = inputs[item.id] || {};
      const isEmpty = !existing.field_information && !existing.use_type && !existing.sterility_status;
      if (!isEmpty) continue;
      if (field.value) {
        if (item.field_code === "6.1.11") {
          const reusableMatch = field.value.match(/^Reusable(?:\s*-\s*number of uses:\s*(.+))?$/i);
          if (reusableMatch) {
            inputs[item.id] = { ...existing, use_type: "reusable", number_of_uses: reusableMatch[1] || "" };
          } else if (field.value.toLowerCase() === "single use") {
            inputs[item.id] = { ...existing, use_type: "single_use", number_of_uses: "" };
          }
        } else if (item.field_code === "6.1.12") {
          if (field.value.toLowerCase() === "sterile") {
            inputs[item.id] = { ...existing, sterility_status: "sterile" };
          } else if (field.value.toLowerCase() === "non-sterile") {
            inputs[item.id] = { ...existing, sterility_status: "non_sterile" };
          }
        } else {
          inputs[item.id] = { ...existing, field_information: field.value };
        }
        synced++;
      }
    }
    if (synced > 0) {
      persistItemInputs(inputs);
      recalculateApplication(app);
      if (!silent) showAlert(`Synced ${synced} field(s) from disk for "${deviceList.name}".`);
    } else if (!silent) {
      showAlert(`All fields for "${deviceList.name}" already have data.`);
    }
    return synced;
  } catch (err) {
    if (!silent) showAlert(`Sync failed: ${err.message}`, "error");
    return 0;
  }
}

function renderDocumentChip(doc) {
  const label = escapeHtml(documentDisplayName(doc));
  const original = doc.original_filename && doc.original_filename !== documentDisplayName(doc)
    ? ` title="Original upload: ${escapeHtml(doc.original_filename)}"`
    : "";
  const url = storageUrl(doc);
  const syncState = doc.sync_state || "synced";
  const syncBadges = {
    synced: `<span class="sync-badge synced" title="Synced with dossier folder" style="font-size:0.65rem;color:var(--success);margin-left:4px">&#10003;</span>`,
    new: `<span class="sync-badge new" title="Newly discovered file" style="font-size:0.65rem;color:var(--accent);margin-left:4px;font-weight:bold">NEW</span>`,
    missing: `<span class="sync-badge missing" title="File missing from disk" style="font-size:0.65rem;color:var(--danger);margin-left:4px">MISSING</span>`,
    modified: `<span class="sync-badge modified" title="File modified since last sync" style="font-size:0.65rem;color:var(--warning);margin-left:4px">MODIFIED</span>`,
  };
  return `
    <span class="doc-chip"${original}>
      ${url ? `<a href="${url}" target="_blank" rel="noopener">${label}</a>` : `<strong>${label}</strong>`}
      <small>${escapeHtml(doc.version || "")}</small>
      ${syncBadges[syncState] || ""}
      ${url ? `<a class="doc-chip-action" href="${url}" target="_blank" rel="noopener">Open</a>` : ""}
      <button class="doc-chip-delete" type="button" data-delete-doc="${doc.id}">Delete</button>
    </span>
  `;
}

async function deleteStoredFile(doc) {
  if (!doc?.relative_path) return { deleted: false, message: "No stored file path was recorded." };
  const response = await fetch("/api/local-files/delete-file", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ relative_path: doc.relative_path })
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

async function deleteDocument(documentId) {
  const doc = state.documents.find(row => row.id === documentId);
  if (!doc) return;
  const confirmed = await confirmAction({
    title: "Delete uploaded file?",
    message: `Delete "${documentDisplayName(doc)}"? This removes the label from the interface and deletes the physical file from project storage when it exists.`,
    confirmText: "Delete File",
    tone: "danger"
  });
  if (!confirmed) return;
  if (doc.relative_path) {
    await deleteStoredFile(doc).catch(error => {
      showAlert(`The interface label will be removed, but the stored file could not be deleted: ${error.message}`);
    });
  }
  state.documents = state.documents.filter(row => row.id !== documentId);
  updateItemAfterDocumentDelete(doc);
  const app = state.applications.find(row => row.id === doc.application_id);
  const item = (app?.required_items || []).find(row => row.id === doc.required_item_id);
  if (isSectionSixDeviceItem(item)) scheduleDeviceInfoTextWrite(item.device_list_id, 150);
  persistDemo();
  if (qs(".section6-editor-overlay")) {
    refreshEvidencePanelDocs(doc.required_item_id);
  } else {
    render();
  }
  showAlert(`Deleted ${documentDisplayName(doc)}.`);
}

function updateItemAfterDocumentDelete(doc) {
  const app = state.applications.find(row => row.id === doc.application_id);
  if (!app || !doc.required_item_id) return;
  const item = (app.required_items || []).find(row => row.id === doc.required_item_id);
  if (!item || item.is_not_applicable || item.requires_attachment === false) return;
  const remainingDocs = state.documents.filter(row => row.application_id === app.id && row.required_item_id === item.id);
  item.completion_score = remainingDocs.length ? 100 : 0;
  item.latest_analysis_status = remainingDocs.length ? "document_uploaded" : "not_analyzed";
  recalculateApplication(app);
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[_\-()[\]{}]+/g, " ")
    .replace(/[^\w.\s/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function textTokens(value) {
  return normalizeText(value)
    .split(/\s+/)
    .map(token => token.trim())
    .filter(token => token.length > 1 && !noisyImportWords.has(token));
}

function compact(value) {
  return normalizeText(value).replace(/\s+/g, "");
}

function levenshtein(a, b) {
  if (Math.abs(a.length - b.length) > 4) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

function fileExtension(fileName) {
  const lower = fileName.toLowerCase();
  const dot = lower.lastIndexOf(".");
  return dot >= 0 ? lower.slice(dot) : "";
}

function itemSearchTerms(item) {
  const app = currentApplication();
  const groupType = app?.profile?.device_group_type;
  const learned = learnedImportAliases()[item.field_code] || [];
  const specialized = specializedDocumentKeywordHints[groupType]?.[item.field_code] || [];
  const terms = [
    item.field_code,
    item.field_code.replaceAll(".", " "),
    item.field_name,
    item.device_list_name || "",
    ...(documentKeywordHints[item.field_code] || []),
    ...specialized,
    ...learned
  ];
  return terms.map(normalizeText).filter(Boolean);
}

function scoreFileAgainstItem(searchText, item) {
  let score = 0;
  const reasons = [];
  const searchTokens = new Set(textTokens(searchText));
  for (const term of itemSearchTerms(item)) {
    if (!term) continue;
    if (searchText.includes(term)) {
      const points = term === normalizeText(item.field_code) ? 22 : Math.min(16, Math.max(5, term.length / 2));
      score += points;
      reasons.push(`matched "${term}"`);
    }
    const compactTerm = compact(term);
    const compactText = compact(searchText);
    if (compactTerm.length > 3 && compactText.includes(compactTerm)) {
      score += 10;
      reasons.push(`compact match "${term}"`);
    }
    const termTokens = textTokens(term);
    const tokenHits = termTokens.filter(token => searchTokens.has(token));
    if (tokenHits.length && termTokens.length > 1) {
      const points = Math.min(10, tokenHits.length * 3);
      score += points;
      reasons.push(`token overlap ${tokenHits.join(", ")}`);
    }
    for (const token of searchTokens) {
      if (token.length >= 5 && compactTerm.length >= 5 && levenshtein(token, compactTerm) <= 2) {
        score += 4;
        reasons.push(`fuzzy match "${token}" to "${term}"`);
        break;
      }
    }
  }
  const sectionCode = item.field_code.split(".")[0];
  if (searchText.includes(`section ${sectionCode}`) || searchText.includes(`sec ${sectionCode}`)) {
    score += 4;
    reasons.push(`section ${sectionCode} folder hint`);
  }
  return { score, reasons };
}

function classifyFile(file) {
  const app = currentApplication();
  const items = (app?.required_items || []).filter(item => !item.is_not_applicable && item.requires_attachment !== false);
  const path = file.webkitRelativePath || file.name;
  const searchText = normalizeText(path);
  const candidates = [];
  for (const item of items) {
    const result = scoreFileAgainstItem(searchText, item);
    candidates.push({ item, score: result.score, reasons: result.reasons });
  }
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  const runnerUp = candidates[1];
  const confidence = best ? Math.min(98, Math.round(best.score * 4.2)) : 0;
  const gap = best && runnerUp ? best.score - runnerUp.score : best?.score || 0;
  const confidentEnough = best && best.score >= 8 && gap >= 3;
  return {
    id: `import-${Math.random().toString(36).slice(2)}`,
    file,
    file_name: file.name,
    relative_path: path,
    extension: fileExtension(file.name),
    fingerprint: `${file.name}|${file.size}|${file.lastModified}`,
    matched_item_id: confidentEnough ? best.item.id : "",
    matched_field_code: confidentEnough ? best.item.field_code : "",
    confidence: confidentEnough ? confidence : 0,
    reasons: best?.reasons.slice(0, 4) || [],
    alternatives: candidates.slice(0, 4).map(candidate => ({
      item_id: candidate.item.id,
      label: `${candidate.item.field_code} ${candidate.item.field_name}`,
      score: Math.round(Math.min(98, candidate.score * 4.2))
    })),
    status: confidentEnough ? "matched" : "needs_review",
    duplicate: false
  };
}

function checklistForOpenRouter() {
  const app = currentApplication();
  return (app?.required_items || [])
    .filter(item => !item.is_not_applicable && item.requires_attachment !== false)
    .map(item => ({
      item_id: item.id,
      field_code: item.field_code,
      field_name: item.field_name,
      section_code: item.field_code.split(".")[0],
      device_list_name: item.device_list_name || null,
      is_not_applicable: Boolean(item.is_not_applicable)
    }));
}

function manifestForOpenRouter(plan) {
  return plan.map(row => ({
    import_id: row.id,
    file_name: row.file_name,
    relative_path: row.relative_path,
    extension: row.extension,
    size: row.file?.size || null
  }));
}

async function improveImportPlanWithOpenRouter(plan) {
  const app = currentApplication();
  if (!app || !plan.length) return { provider: "local", warnings: [] };
  const response = await fetch("/api/ai/folder-match", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      application_name: app.application_name,
      product_name: app.product_name,
      manufacturer_name: app.manufacturer_name,
      device_group_type: app.profile?.device_group_type,
      device_lists: (app.device_lists || []).map(item => item.name),
      files: manifestForOpenRouter(plan),
      checklist: checklistForOpenRouter()
    })
  });
  if (!response.ok) throw new Error(await response.text());
  const result = await response.json();
  const items = app.required_items || [];
  for (const match of result.matches || []) {
    const row = plan.find(item => item.id === match.import_id);
    const matchedItem = items.find(item => item.id === match.item_id);
    if (!row || !matchedItem) continue;
    const aiConfidence = coerceConfidence(match.confidence);
    if (aiConfidence >= row.confidence || !row.matched_item_id) {
      row.matched_item_id = matchedItem.id;
      row.matched_field_code = matchedItem.field_code;
      row.confidence = Math.max(row.confidence, Math.min(98, aiConfidence));
      row.reasons = [`OpenRouter: ${match.reason || "AI matched from folder context"}`, ...(row.reasons || []).slice(0, 2)];
      row.status = "matched_by_openrouter";
    }
  }
  return result;
}

function coerceConfidence(value) {
  if (typeof value === "number") return value;
  const text = String(value || "").toLowerCase();
  const numeric = Number(text.replace(/[^0-9.]/g, ""));
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  if (text.includes("very high")) return 95;
  if (text.includes("high")) return 88;
  if (text.includes("medium") || text.includes("moderate")) return 65;
  if (text.includes("low")) return 35;
  return 0;
}

async function uploadApiFile(requiredItemId, file) {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(`/api/documents/upload/${requiredItemId}`, {
    method: "POST",
    headers: state.token ? { Authorization: `Bearer ${state.token}` } : {},
    body: form
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

async function uploadLocalFile(itemId, file, documentKind = "required_item", overrides = {}) {
  if (!file) {
    throw new Error("No file reached the upload handler. Please choose the file again.");
  }
  if (file.size <= 0) {
    throw new Error("Selected file is 0 bytes. The document exists on disk but has no content, so it cannot be uploaded as evidence.");
  }
  const app = currentApplication();
  if (!app) {
    throw new Error("No active application is selected.");
  }
  const item = (app?.required_items || []).find(row => row.id === itemId);
  const sectionCode = overrides.section_code || item?.field_code?.split(".")[0] || "additional";
  const section = (app?.sections || []).find(row => row.section_code === sectionCode);
  const form = new FormData();
  form.append("file", file);
  form.append("application_id", app?.id || "local");
  form.append("application_no", app?.application_no || "application");
  form.append("application_name", app?.application_name || app?.product_name || "MDMA Application");
  form.append("section_code", sectionCode);
  form.append("section_name", overrides.section_name || section?.section_name || `Section ${sectionCode}`);
  form.append("field_code", overrides.field_code || item?.field_code || sectionCode);
  form.append("field_name", overrides.field_name || item?.field_name || "Additional supporting document");
  form.append("device_list_name", overrides.device_list_name || item?.device_list_name || "");
  form.append("document_kind", documentKind);
  const response = await fetch("/api/local-files/upload", {
    method: "POST",
    body: form
  });
  if (!response.ok) {
    const body = await response.text();
    let detail = body;
    try {
      const parsed = JSON.parse(body);
      detail = parsed.detail || parsed.message || body;
    } catch (_error) {
      detail = body;
    }
    throw new Error(detail || `Upload failed with HTTP ${response.status}.`);
  }
  return response.json();
}

function setUploadStatus(itemId, status, message, detail = "", extra = {}) {
  if (!itemId) return;
  state.uploadStatus[itemId] = { status, message, detail, ...extra };
  updateUploadStatusElement(itemId);
}

function updateUploadStatusElement(itemId) {
  const target = qsa("[data-upload-status-for]").find(row => row.dataset.uploadStatusFor === itemId);
  const current = state.uploadStatus[itemId];
  if (!target || !current) return;
  if (target.classList.contains("upload-file-row")) return;
  target.className = `upload-status ${current.status}`;
  target.innerHTML = `
    <div>
      <strong>${escapeHtml(current.message)}</strong>
      ${current.detail ? `<span>${escapeHtml(current.detail)}</span>` : ""}
    </div>
    ${current.status === "uploading" ? `<div class="upload-progress"><span></span></div>` : ""}
  `;
}

async function storePhysicalFile(itemId, file, documentKind = "required_item", overrides = {}) {
  const result = await uploadLocalFile(itemId, file, documentKind, overrides);
  const doc = state.documents.find(row =>
    row.application_id === currentApplication()?.id &&
    row.name === file.name &&
    (itemId ? row.required_item_id === itemId : row.section_code === result.section_code)
  );
  if (doc) {
    doc.original_filename = result.original_filename || file.name;
    doc.name = result.stored_filename;
    doc.storage_path = result.storage_path;
    doc.relative_path = result.relative_path;
    doc.stored_filename = result.stored_filename;
    doc.status = `${doc.status || "captured"} - saved to project storage`;
    persistDemo();
  }
  return result;
}

function inferSectionFromPath(path) {
  const text = normalizeText(path);
  for (const section of masterSections) {
    if (text.includes(`section ${section[0]}`) || text.includes(`sec ${section[0]}`) || text.includes(`${section[0]} `)) {
      return section[0];
    }
  }
  const app = currentApplication();
  const items = app?.required_items || [];
  let best = { section: "", score: 0 };
  for (const section of masterSections) {
    const sectionItems = items.filter(item => item.field_code === section[0] || item.field_code.startsWith(`${section[0]}.`));
    const score = sectionItems.reduce((total, item) => total + scoreFileAgainstItem(text, item).score, 0);
    if (score > best.score) best = { section: section[0], score };
  }
  if (best.score >= 6) return best.section;
  return "";
}

function renderEvidencePanel(item) {
  const app = currentApplication();
  const input = getItemInput(item.id);
  const docs = documentsForItem(item.id);
  const specialControls = renderSpecialFieldControls(item, input);
  const attachmentRequired = item.field_code === "2.1"
    ? input.country_approval_status === "yes"
    : item.requires_attachment !== false;
  const uploadState = state.uploadStatus[item.id] || { status: "idle", message: "Ready to upload", detail: "Select a file and attach it to this subsection." };
  const requiredMarker = item.default_required === false ? `<span class="optional-marker">Optional</span>` : `<span class="required-marker">*</span>`;
  const helpText = item.is_not_applicable
    ? item.not_applicable_reason || "Marked not applicable by profile rules."
    : item.default_required === false
      ? attachmentRequired ? "Optional evidence. Upload if relevant; not counted in readiness score." : "Optional data field. Not counted in readiness score."
      : attachmentRequired ? "Mandatory evidence field. Upload the matching document." : "Mandatory portal-style data field. No attachment is required.";
  return `
    <article class="evidence-panel" data-item-id="${item.id}">
      <div class="evidence-head">
        <div>
          <strong>${displayFieldCode(app, item.field_code)} ${item.field_name} ${requiredMarker}</strong>
          <p class="muted">${helpText}</p>
        </div>
        <span class="status-pill ${statusClass(item)}">${item.is_not_applicable ? "not applicable" : item.default_required === false ? "optional" : `${Math.round(item.completion_score)}%`}</span>
      </div>
      ${["attachment", "selection"].includes(item.input_type) ? "" : `
      <div class="field-grid">
        <label>
          ${item.input_label || "Field information"}
          ${item.input_type === "text" ? `<input data-field-input="field_information" value="${input.field_information || ""}" placeholder="Enter ${item.input_label || "field value"}">` : `<textarea class="compact-note" data-field-input="field_information" rows="2" placeholder="Short attachment note or regulatory information">${input.field_information || ""}</textarea>`}
        </label>
      </div>`}
      ${specialControls}
      ${attachmentRequired ? `
        ${renderUploadWidget(item, uploadState)}
        <div class="mini-doc-list">
          ${docs.map(renderDocumentChip).join("") || `<span class="muted">No evidence uploaded for this field.</span>`}
        </div>` : `
        <div class="no-attachment-note">No attachment required for this subsection. Additional supporting files can still be added at section level below.</div>`}
    </article>
  `;
}

function renderUploadWidget(item, uploadState) {
  const isUploading = uploadState.status === "uploading";
  const isSuccess = uploadState.status === "success";
  const isFail = uploadState.status === "fail";
  const headerText = isUploading ? "Uploading..." : isSuccess ? "Uploaded" : isFail ? "Upload failed" : "Drop files here to upload";
  const filename = uploadState.fileName || uploadState.message || "No file selected";
  const detail = uploadState.detail || "Select or drop one supported file.";
  const progress = isUploading ? 42 : isSuccess ? 100 : isFail ? 0 : 0;
  return `
    <div class="upload-box ${uploadState.status}" data-upload-zone data-upload-item-id="${item.id}">
      <div class="upload-box-head">
        <label class="upload-select">
          Select files...
          <input type="file" data-field-file accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" multiple ${item.is_not_applicable ? "disabled" : ""}>
        </label>
        <span class="upload-head-status">${isUploading ? "Upload " : ""}${headerText}</span>
      </div>
      <div class="upload-file-row ${uploadState.status}" data-upload-status-for="${item.id}">
        <div class="upload-file-icon">PDF</div>
        <div class="upload-file-text">
          <strong>${escapeHtml(filename)}</strong>
          <span>${escapeHtml(detail)}</span>
        </div>
        <div class="upload-file-actions">
          ${isUploading ? `<span class="upload-percent">28%</span><button class="upload-cancel" type="button" disabled>stop</button>` : ""}
          ${isSuccess ? `<button class="upload-cancel" type="button" disabled>x</button>` : ""}
          ${isFail ? `<button class="upload-retry" type="button" data-retry-upload-for="${item.id}">retry</button><button class="upload-cancel" type="button" disabled>x</button>` : ""}
        </div>
        ${(isUploading || isSuccess || isFail) ? `<div class="upload-inline-progress"><span style="width:${progress}%"></span></div>` : ""}
      </div>
    </div>
  `;
}

function additionalDocsForSection(sectionCode) {
  return state.documents.filter(doc =>
    doc.application_id === currentApplication()?.id &&
    doc.section_code === sectionCode &&
    doc.additional === true
  );
}

function renderAdditionalSectionDocuments(sectionCode, sectionName) {
  if (sectionCode === "6") return "";
  const docs = additionalDocsForSection(sectionCode);
  const editorOpen = state.additionalDocumentEditors[sectionCode] === true;
  return `
    <div class="section-additional" data-section-code="${sectionCode}" data-section-name="${sectionName}">
      <div>
        <strong>Additional supporting documents</strong>
        <p class="muted">${docs.length ? `${docs.length} additional document(s) attached to this section.` : "No additional supporting documents."}</p>
      </div>
      <button class="secondary" type="button" data-toggle-additional-docs="${sectionCode}">${editorOpen ? "Hide additional document fields" : "Add Additional Supporting Documents"}</button>
      ${editorOpen ? `
      <div class="additional-upload">
        <input type="text" data-additional-title placeholder="Document title or purpose">
        <input type="file" data-additional-file accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" multiple>
        <button class="secondary" type="button" data-additional-upload>Attach Additional Document</button>
      </div>` : ""}
      <div class="mini-doc-list">
        ${docs.map(renderDocumentChip).join("") || ""}
      </div>
    </div>
  `;
}

function wireSectionAdditionalUploads() {
  qsa("[data-toggle-additional-docs]").forEach(button => {
    button.addEventListener("click", () => {
      const sectionCode = button.dataset.toggleAdditionalDocs;
      state.additionalDocumentEditors[sectionCode] = !state.additionalDocumentEditors[sectionCode];
      renderTechnicalFile();
    });
  });
  qsa("[data-additional-upload]").forEach(button => {
    button.addEventListener("click", async event => {
      const panel = event.currentTarget.closest("[data-section-code]");
      const fileInput = panel.querySelector("[data-additional-file]");
      const files = [...fileInput.files];
      const title = panel.querySelector("[data-additional-title]").value.trim();
      if (!files.length) {
        showAlert("Choose one or more additional documents before attaching them to this section.");
        return;
      }
      const sectionCode = panel.dataset.sectionCode;
      event.currentTarget.disabled = true;
      try {
        let attached = 0;
        for (const file of files) {
          const doc = {
            id: `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`,
            application_id: currentApplication()?.id,
            section_code: sectionCode,
            section_name: panel.dataset.sectionName,
            additional: true,
            title: title || "Additional supporting document",
            name: file.name,
            original_filename: file.name,
            item: `${sectionCode} additional document`,
            version: `v${additionalDocsForSection(sectionCode).length + 1}`,
            status: state.apiConnected ? "queued for AI analysis" : "additional section evidence captured"
          };
          state.documents.unshift(doc);
          const result = await uploadLocalFile("", file, "additional_section_document", {
            section_code: sectionCode,
            section_name: panel.dataset.sectionName,
            field_code: `${sectionCode}-additional`,
            field_name: title || "Additional supporting document"
          });
          doc.name = result.stored_filename;
          doc.original_filename = result.original_filename || file.name;
          doc.stored_filename = result.stored_filename;
          doc.storage_path = result.storage_path;
          doc.relative_path = result.relative_path;
          attached += 1;
        }
        fileInput.value = "";
        persistDemo();
        render();
        showAlert(`Attached ${attached} additional document(s) for section ${sectionCode}.`);
      } catch (error) {
        persistDemo();
        render();
        showAlert(`Additional document upload failed: ${error.message}`);
      } finally {
        event.currentTarget.disabled = false;
      }
    });
  });
}

function renderSpecialFieldControls(item, input) {
  if (item.field_code === "2.1") {
    return `
      <div class="special-controls">
        <label>
          Valid approval from other country or jurisdiction
          <select data-field-input="country_approval_status">
            <option value="">Select</option>
            <option value="yes" ${input.country_approval_status === "yes" ? "selected" : ""}>Yes</option>
            <option value="no" ${input.country_approval_status === "no" ? "selected" : ""}>No</option>
          </select>
        </label>
      </div>
    `;
  }
  if (item.field_code === "5.1") {
    return `
      <div class="special-controls">
        <label>
          Device type
          <select data-field-input="device_type">
            <option value="">Select</option>
            <option value="MD" ${input.device_type === "MD" ? "selected" : ""}>MD</option>
            <option value="IVD" ${input.device_type === "IVD" ? "selected" : ""}>IVD</option>
          </select>
        </label>
      </div>
    `;
  }
  if (item.field_code === "5.2") {
    return `
      <div class="special-controls">
        <label>
          Classification
          <select data-field-input="sfda_classification">
            <option value="">Select</option>
            <option value="A" ${input.sfda_classification === "A" ? "selected" : ""}>Class A</option>
            <option value="B" ${input.sfda_classification === "B" ? "selected" : ""}>Class B</option>
            <option value="C" ${input.sfda_classification === "C" ? "selected" : ""}>Class C</option>
            <option value="D" ${input.sfda_classification === "D" ? "selected" : ""}>Class D</option>
          </select>
        </label>
      </div>
    `;
  }
  if (item.field_code === "6.1.11") {
    return `
      <div class="special-controls">
        <label>
          Use type
          <select data-field-input="use_type">
            <option value="">Select</option>
            <option value="single_use" ${input.use_type === "single_use" ? "selected" : ""}>Single use</option>
            <option value="reusable" ${input.use_type === "reusable" ? "selected" : ""}>Reusable</option>
          </select>
        </label>
        <label>
          Number of uses if reusable
          <input type="text" data-field-input="number_of_uses" value="${input.number_of_uses || ""}" placeholder="e.g. 25 cycles, as validated, single patient use">
        </label>
      </div>
    `;
  }
  if (item.field_code === "6.1.12") {
    return `
      <div class="special-controls">
        <label>
          Sterility status
          <select data-field-input="sterility_status">
            <option value="">Select</option>
            <option value="sterile" ${input.sterility_status === "sterile" ? "selected" : ""}>Sterile</option>
            <option value="non_sterile" ${input.sterility_status === "non_sterile" ? "selected" : ""}>Non-sterile</option>
          </select>
        </label>
      </div>
    `;
  }
  return "";
}

function refreshEvidencePanelDocs(itemId) {
  const panel = qs(`[data-item-id="${itemId}"]`);
  if (!panel) return;
  const app = currentApplication();
  if (!app) return;
  const item = (app.required_items || []).find(row => row.id === itemId);
  if (!item) return;
  const docs = documentsForItem(itemId);
  const docList = panel.querySelector(".mini-doc-list");
  if (docList) {
    docList.innerHTML = docs.map(renderDocumentChip).join("") || '<span class="muted">No evidence uploaded for this field.</span>';
  }
  refreshEvidencePanelStatus(panel, item);
  recalculateApplication(app);
  persistDemo();
}

async function uploadEvidenceFile(itemId, file) {
  if (!itemId || !file) return;
  if (file.size <= 0) {
    setUploadStatus(itemId, "fail", "Selected file is 0 bytes", "Choose a non-empty exported/downloaded copy before attaching this evidence.", { fileName: file.name });
    refreshEvidencePanelDocs(itemId);
    return;
  }
  setUploadStatus(itemId, "uploading", file.name, `${formatFileSize(file.size)} - uploading into project storage...`, { fileName: file.name });
  updateUploadStatusElement(itemId);
  try {
    await captureDocument(itemId, file, "uploaded from technical file panel");
    refreshEvidencePanelDocs(itemId);
    renderDashboard();
    // renderDocuments() removed per user request
  } catch (_error) {
    setUploadStatus(itemId, "fail", "Upload failed", _error.message || "Unknown error during upload.");
    updateUploadStatusElement(itemId);
  }
}

async function uploadEvidenceFiles(itemId, files) {
  const selectedFiles = [...files].filter(Boolean);
  if (!itemId || !selectedFiles.length) return;
  const emptyFile = selectedFiles.find(file => file.size <= 0);
  if (emptyFile) {
    setUploadStatus(itemId, "fail", "One selected file is 0 bytes", `${emptyFile.name} is empty. Remove it and upload again.`, { fileName: emptyFile.name });
    refreshEvidencePanelDocs(itemId);
    return;
  }
  const totalSize = selectedFiles.reduce((sum, file) => sum + file.size, 0);
  setUploadStatus(itemId, "uploading", `${selectedFiles.length} file(s) selected`, `${formatFileSize(totalSize)} total - uploading into project storage...`, { fileName: `${selectedFiles.length} files` });
  updateUploadStatusElement(itemId);
  let uploaded = 0;
  for (const file of selectedFiles) {
    await captureDocument(itemId, file, "uploaded from technical file panel");
    uploaded += 1;
    if (uploaded < selectedFiles.length) {
      setUploadStatus(itemId, "uploading", `${uploaded}/${selectedFiles.length} uploaded`, `${file.name} saved. Continuing batch...`, { fileName: file.name });
      updateUploadStatusElement(itemId);
    }
  }
  setUploadStatus(itemId, "success", `${uploaded} file(s) uploaded`, "All selected files were saved into project storage.", { fileName: `${uploaded} files` });
  refreshEvidencePanelDocs(itemId);
  renderDashboard();
  // renderDocuments() removed per user request
}

function refreshEvidencePanelStatus(panel, item) {
  if (!panel || !item) return;
  const statusPill = panel.querySelector(".evidence-head .status-pill");
  if (!statusPill) return;
  statusPill.className = `status-pill ${statusClass(item)}`;
  statusPill.textContent = item.is_not_applicable
    ? "not applicable"
    : item.default_required === false
      ? "optional"
      : `${Math.round(item.completion_score)}%`;
}

function saveEvidenceInputWithoutRebuild(event, delay = 700) {
  const panel = event.target.closest("[data-item-id]");
  if (!panel) return;
  const body = qs(".section6-editor-body");
  const scrollTop = body?.scrollTop || 0;
  const scrollLeft = body?.scrollLeft || 0;
  saveItemInput(panel.dataset.itemId, event.target.dataset.fieldInput, event.target.value);
  const app = currentApplication();
  const item = (app?.required_items || []).find(row => row.id === panel.dataset.itemId);
  if (isSectionSixDeviceItem(item)) scheduleDeviceInfoTextWrite(item.device_list_id, delay);
  recalculateApplication(app);
  refreshEvidencePanelStatus(panel, item);
  persistDemo();
  if (!body) {
    renderDashboard();
    renderApplicationSelector();
  } else {
    requestAnimationFrame(() => {
      body.scrollTop = scrollTop;
      body.scrollLeft = scrollLeft;
    });
  }
}

function wireDeviceAdditionalUploads() {
  qsa("[data-device-additional-upload]").forEach(button => {
    button.addEventListener("click", async event => {
      const panel = event.currentTarget.closest("[data-device-additional]");
      if (!panel) return;
      const deviceListId = panel.dataset.deviceAdditional;
      const title = panel.querySelector("[data-device-additional-title]")?.value.trim() || "Additional device field";
      const text = panel.querySelector("[data-device-additional-text]")?.value.trim() || "";
      const files = [...(panel.querySelector("[data-device-additional-file]")?.files || [])];
      if (!text && !files.length) {
        showAlert("Add text or choose an attachment before saving the additional device field.");
        return;
      }
      event.currentTarget.disabled = true;
      try {
        if (files.length) {
          for (const file of files) {
            const doc = {
              id: `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`,
              application_id: currentApplication()?.id,
              device_list_id: deviceListId,
              device_list_name: panel.dataset.deviceName,
              additional_device: true,
              title,
              field_text: text,
              name: file.name,
              original_filename: file.name,
              item: `${panel.dataset.deviceName} - ${title}`,
              version: `v${additionalDocsForDevice(deviceListId).length + 1}`,
              status: "additional device field captured"
            };
            state.documents.unshift(doc);
            const result = await uploadLocalFile("", file, "additional_device_field", {
              section_code: "6",
              section_name: sectionNameForCode(currentApplication(), "6"),
              field_code: `6-additional-${deviceListId}`,
              field_name: title
            });
            doc.name = result.stored_filename;
            doc.original_filename = result.original_filename || file.name;
            doc.stored_filename = result.stored_filename;
            doc.storage_path = result.storage_path;
            doc.relative_path = result.relative_path;
          }
        } else {
          state.documents.unshift({
            id: `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`,
            application_id: currentApplication()?.id,
            device_list_id: deviceListId,
            device_list_name: panel.dataset.deviceName,
            additional_device: true,
            title,
            field_text: text,
            name: title,
            original_filename: title,
            item: `${panel.dataset.deviceName} - ${title}`,
            version: `v${additionalDocsForDevice(deviceListId).length + 1}`,
            status: "additional device text captured"
          });
        }
        persistDemo();
        renderTechnicalFilePreservingDeviceScroll();
        showAlert("Additional device field saved.");
      } catch (error) {
        persistDemo();
        renderTechnicalFilePreservingDeviceScroll();
        showAlert(`Additional device field upload failed: ${error.message}`);
      } finally {
        event.currentTarget.disabled = false;
      }
    });
  });
}

function wireEvidencePanels() {
  qsa("[data-field-input]").forEach(input => {
    input.addEventListener("input", event => {
      saveEvidenceInputWithoutRebuild(event);
    });
    input.addEventListener("change", event => {
      saveEvidenceInputWithoutRebuild(event, 150);
    });
  });
  qsa("[data-field-file]").forEach(input => {
    input.addEventListener("change", event => {
      const panel = event.target.closest("[data-item-id]");
      const itemId = panel?.dataset.itemId;
      const files = [...event.target.files];
      if (!itemId || !files.length) return;
      uploadEvidenceFiles(itemId, files);
    });
  });
  qsa("[data-upload-zone]").forEach(zone => {
    zone.addEventListener("dragover", event => {
      event.preventDefault();
      zone.classList.add("dragging");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("dragging"));
    zone.addEventListener("drop", event => {
      event.preventDefault();
      zone.classList.remove("dragging");
      const files = [...(event.dataTransfer?.files || [])];
      uploadEvidenceFiles(zone.dataset.uploadItemId, files);
    });
  });
  qsa("[data-retry-upload-for]").forEach(button => {
    button.addEventListener("click", event => {
      const panel = event.currentTarget.closest("[data-item-id]");
      panel?.querySelector("[data-field-file]")?.click();
    });
  });
}

function renderAI() {
  if (!qs("#aiSummary").textContent.trim()) {
    const app = currentApplication();
    if (!app) {
      qs("#aiSummary").textContent = "Create or select an MDMA application to generate dossier intelligence.";
      return;
    }
    qs("#aiSummary").textContent = `OpenRouter regulatory agent is ready for ${app.application_no}. Click Generate Summary or ask a question in the chat to review SFDA MDMA readiness using the selected application context.`;
  }
}

function renderQueries() {
  const appId = currentApplication()?.id;
  qs("#queryList").innerHTML = state.queries.filter(query => !query.application_id || query.application_id === appId).map(query => `
    <article class="query-row">
      <h3>${query.query_no} <span class="status-pill status-required">${query.status}</span></h3>
      <p>${query.query_text}</p>
      <p class="muted">Due ${query.due_date || "not set"}</p>
      ${query.response_text ? `<p>${query.response_text}</p>` : ""}
    </article>
  `).join("") || `<p class="muted">No SFDA queries recorded.</p>`;
}

function renderMaster() {
  const customKnowledge = state.settings.knowledgeItems || [];
  qs("#masterSections").innerHTML = state.sections.map(section => {
    const fields = section.fields || [];
    const sectionKnowledge = customKnowledge.filter(item => (item.sections || []).includes(section.section_code));
    return `
      <article class="master-card kb-section-card">
        <div class="kb-section-card-head">
          <span>${section.section_code}</span>
          <div>
            <h3>${section.section_name}</h3>
            <p>${fields.length} portal field(s), ${sectionKnowledge.length} custom knowledge item(s)</p>
          </div>
        </div>
        <div class="kb-chip-row">${fields.slice(0, 6).map(field => `<span>${typeof field === "string" ? field : `${field.field_code} ${field.field_name}`}</span>`).join("")}</div>
        ${sectionKnowledge.length ? `
          <div class="kb-custom-stack">
            ${sectionKnowledge.map(item => `
              <div class="kb-custom-note">
                <strong>${escapeHtml(item.title || "Untitled knowledge")}</strong>
                <span>${escapeHtml(item.notes || item.device_scope || "")}</span>
              </div>
            `).join("")}
          </div>
        ` : ""}
      </article>
    `;
  }).join("");
  const customKnowledgeCards = customKnowledge.map(item => ({
    title: item.title || "Untitled knowledge",
    device_scope: item.device_scope || "Custom workspace knowledge",
    source_file: item.source_file || "Manual entry",
    source_url: item.pdf_data_url || "",
    regulatory_basis: [item.notes || "No notes added."],
    section_guidance: (item.sections || []).map(sectionCode => {
      const section = masterSections.find(row => row[0] === sectionCode);
      return { field_code: sectionCode, field_name: section?.[1] || "Section", expected: [item.notes || "Custom guidance"] };
    })
  }));
  qs("#specializedKnowledge").innerHTML = [...specializedKnowledgeSources, ...customKnowledgeCards].map(source => `
    <article class="knowledge-source-card kb-source-card">
      <div class="knowledge-source-head">
        <div>
          <h3>${source.title}</h3>
          <p class="muted">${source.device_scope}</p>
        </div>
        ${source.source_url ? `<a class="badge" href="${source.source_url}" target="_blank" rel="noopener">${source.source_file}</a>` : `<span class="badge">${source.source_file}</span>`}
      </div>
      <div class="kb-notes">
        ${source.regulatory_basis.map(note => `<span>${note}</span>`).join("")}
      </div>
      <div class="kb-field-grid">
        ${source.section_guidance.map(item => `
          <div>
            <strong>${item.field_code} ${item.field_name}</strong>
            <p>${item.expected.join("; ")}</p>
          </div>
        `).join("")}
      </div>
    </article>
  `).join("");
}

function wireDocumentActions() {
  if (state.documentDeleteDelegated) return;
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-delete-doc]");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    deleteDocument(button.dataset.deleteDoc);
  });
  state.documentDeleteDelegated = true;
}

function render() {
  renderApplicationSelector();
  renderDashboard();
  renderApplications();
  renderTechnicalFile();
  // renderDocuments() removed per user request
  renderAI();
  renderQueries();
  renderMaster();
  renderSettings();
  wireDocumentActions();
}

async function createApplication(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Generating...";
  }
  const data = new FormData(event.currentTarget);
  const deviceListNames = normalizeDeviceLists(data.get("device_lists"), data.get("product_name"));
  const deviceListStrings = deviceListNames.map(d => d.name);
  const payload = {
    application_no: data.get("application_no"),
    application_name: data.get("application_name"),
    product_name: data.get("product_name"),
    manufacturer_name: data.get("manufacturer_name"),
    sfda_class: data.get("sfda_class"),
    profile: {
      is_sterile: data.has("is_sterile"),
      device_group_type: data.get("device_group_type"),
      has_software: data.has("has_software"),
      is_electrical: data.has("is_electrical"),
      is_implantable: data.has("is_implantable"),
      is_reusable: false,
      has_accessories: data.has("has_accessories"),
      sterilization_outsourced: data.has("is_sterile"),
      clinical_evidence_type: data.get("clinical_evidence_type"),
      device_lists: deviceListStrings
    }
  };
  try {
    const app = await api("/api/applications/create", { method: "POST", body: JSON.stringify(payload), timeoutMs: 15000 });
    state.applications.unshift(app);
    state.selectedApplicationId = app.id;
    form.reset();
    await ensureApplicationFolderStructure(app).catch(() => {
      showAlert("Application created, but the local folder structure could not be created.");
    });
    render();
    switchView("dashboard");
    (app.device_lists || []).forEach(deviceList => scheduleDeviceInfoTextWrite(deviceList.id, 300));
    showAlert("MDMA application generated.");
    hideNewDossierModal();
  } catch (error) {
    showAlert("Application creation failed: " + (error.message || error), "error");
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Generate Technical File";
    }
  }
}

function addDemoApplication(payload) {
  const appId = `local-${Date.now()}`;
  const app = {
    ...payload,
    profile: payload.profile,
    device_lists: payload.device_lists,
    // base_folder_name: payload.base_folder_name, // removed per user request
    id: appId,
    readiness_score: 0,
    required_items: freshRequiredItems(payload.profile, appId),
    sections: buildFreshSections(appId).filter(section => payload.profile.is_sterile || section.section_code !== "12")
  };
  state.applications.unshift(recalculateApplication(app));
  state.selectedApplicationId = app.id;
  ensureSelectedApplication();
}

function addDeviceListToCurrentApplication() {
  const input = qs("#newDeviceListName");
  const name = input.value.trim();
  const app = currentApplication();
  if (!app || !name) {
    showAlert("Enter a device or accessory name first.");
    return;
  }
  app.device_lists = app.device_lists || normalizeDeviceLists(app.profile?.device_lists || [], app.product_name);
  const exists = app.device_lists.some(item => normalizeText(item.name) === normalizeText(name));
  if (exists) {
    showAlert("This device/accessory list already exists.");
    return;
  }
  const deviceList = {
    id: `device-list-${app.device_lists.length + 1}-${compact(name).slice(0, 18) || Date.now()}`,
    name
  };
  app.device_lists.push(deviceList);
  app.profile = app.profile || {};
  app.profile.device_lists = app.device_lists;
  app.required_items = [...(app.required_items || []), ...sectionSixTemplatesForDevice(app.id, deviceList)];
  recalculateApplication(app);
  ensureApplicationFolderStructure(app).catch(() => {
    showAlert("Device added, but its folders could not be created in project storage.");
  });
  scheduleDeviceInfoTextWrite(deviceList.id, 200);
  input.value = "";
  persistDemo();
  render();
  showAlert(`Added ${name} with device-specific Section 6 fields. Common Section 6 evidence stays shared.`);
}

function addRareSectionSixDeviceField(deviceListId, fieldCode) {
  const app = currentApplication();
  if (!app || !sectionSixRareDeviceSpecificFields.has(fieldCode)) return;
  const deviceList = (app.device_lists || []).find(item => item.id === deviceListId);
  if (!deviceList) return;
  const exists = (app.required_items || []).some(item => item.device_list_id === deviceListId && item.field_code === fieldCode);
  if (exists) {
    showAlert(`${fieldCode} already exists as a device-specific exception for ${deviceList.name}.`);
    return;
  }
  const item = sectionSixRareTemplateForDevice(app.id, deviceList, fieldCode);
  if (!item) return;
  app.required_items.push(item);
  recalculateApplication(app);
  ensureApplicationFolderStructure(app).catch(() => {
    showAlert("Rare Section 6 exception added, but its folder could not be created in project storage.");
  });
  scheduleDeviceInfoTextWrite(deviceList.id, 200);
  persistDemo();
  render();
  showAlert(`Added device-specific ${fieldCode} exception for ${deviceList.name}.`);
}

async function deleteSectionSixDevice(deviceListId) {
  const app = currentApplication();
  if (!app || !deviceListId) return;
  const deviceList = (app.device_lists || []).find(item => item.id === deviceListId);
  const deviceName = deviceList?.name || "this device/accessory";
  const deviceItems = (app.required_items || []).filter(item => item.device_list_id === deviceListId);
  if (!deviceItems.length) return;
  const confirmed = await confirmAction({
    title: "Delete device list?",
    message: `Delete ${deviceName}? This removes its Section 6 device-specific fields, uploaded labels, and physical files saved against those fields. Common Section 6 evidence will remain.`,
    confirmText: "Delete Device",
    tone: "danger"
  });
  if (!confirmed) return;

  const itemIds = new Set(deviceItems.map(item => item.id));
  const docsToDelete = state.documents.filter(doc => doc.application_id === app.id && itemIds.has(doc.required_item_id));
  const deleteResults = await Promise.allSettled(docsToDelete.map(doc => deleteStoredFile(doc)));
  const exportInfo = app.device_info_files?.[deviceListId];
  const exportDeleteResult = exportInfo?.relative_path ? await Promise.allSettled([deleteStoredFile(exportInfo)]) : [];
  const folderDeleteResult = await Promise.allSettled([deleteSectionSixDeviceFolder(app, deviceName)]);
  const failedDeletes = [...deleteResults, ...exportDeleteResult, ...folderDeleteResult].filter(result => result.status === "rejected").length;

  const inputs = itemInputs();
  itemIds.forEach(itemId => delete inputs[itemId]);
  persistItemInputs(inputs);

  if (app.device_info_files) {
    delete app.device_info_files[deviceListId];
  }
  app.device_lists = (app.device_lists || []).filter(item => item.id !== deviceListId);
  app.profile = app.profile || {};
  app.profile.device_lists = app.device_lists;
  app.required_items = (app.required_items || []).filter(item => item.device_list_id !== deviceListId);
  state.documents = state.documents.filter(doc => !(doc.application_id === app.id && itemIds.has(doc.required_item_id)));
  if (state.activeSectionSixDeviceId === deviceListId) state.activeSectionSixDeviceId = null;
  recalculateApplication(app);
  ensureApplicationFolderStructure(app).catch(() => {
    showAlert("Device removed, but the folder structure refresh could not complete.");
  });
  persistDemo();
  render();
  showAlert(failedDeletes ? `Deleted ${deviceName} from the interface. Some storage cleanup could not be completed.` : `Deleted ${deviceName} and its complete device storage folder.`);
}

async function captureDocument(itemId, file, status) {
  const app = currentApplication();
  const item = (app?.required_items || []).find(row => row.id === itemId);
  setUploadStatus(itemId, "uploading", file.name, "Copying the file into project storage...", { fileName: file.name });
  const doc = {
    id: `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    application_id: app?.id,
    required_item_id: itemId,
    name: file.name,
    original_filename: file.name,
    item: item ? `${item.field_code} ${item.field_name}` : "Unknown field",
    version: `v${documentsForItem(itemId).length + 1}`,
    status: "uploading"
  };
  state.documents.unshift(doc);
  persistDemo();
  try {
    const result = await storePhysicalFile(itemId, file, "required_item");
    doc.status = state.apiConnected ? "queued for AI analysis - saved to project storage" : status;
    doc.storage_path = result.storage_path;
    doc.relative_path = result.relative_path;
    doc.stored_filename = result.stored_filename;
    if (item && !item.is_not_applicable) {
      item.completion_score = 100;
      item.latest_analysis_status = "document_uploaded";
      recalculateApplication(app);
    }
    if (isSectionSixDeviceItem(item)) scheduleDeviceInfoTextWrite(item.device_list_id, 150);
    setUploadStatus(itemId, "success", result.stored_filename, "File(s) successfully uploaded.", { fileName: result.stored_filename });
    persistDemo();
    return result;
  } catch (error) {
    doc.status = "upload failed";
    const errorText = error?.message || String(error) || "The file was not saved into project storage.";
    setUploadStatus(itemId, "fail", file.name, `File(s) failed to upload. ${errorText.slice(0, 180)}`, { fileName: file.name });
    persistDemo();
    throw error;
  }
}

function handleQuery(event) {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  state.queries.unshift({
    id: `query-${Date.now()}`,
    application_id: currentApplication()?.id,
    query_no: data.get("query_no"),
    query_text: data.get("query_text"),
    response_text: data.get("response_text"),
    status: "open",
    due_date: data.get("due_date")
  });
  event.currentTarget.reset();
  persistDemo();
  render();
}

function applicationAIContext() {
  const app = currentApplication();
  if (!app) return null;
  const appDocs = state.documents.filter(doc => doc.application_id === app.id);
  const queries = state.queries.filter(query => !query.application_id || query.application_id === app.id);
  return {
    application_no: app.application_no,
    application_name: app.application_name,
    product_name: app.product_name,
    manufacturer_name: app.manufacturer_name,
    sfda_class: app.sfda_class,
    readiness_score: Number(app.readiness_score || 0),
    profile: app.profile || {},
    sections: (app.sections || []).map(section => ({
      section_code: section.section_code,
      section_name: section.section_name,
      completion_score: Number(section.completion_score || 0)
    })),
    required_items: (app.required_items || []).map(item => ({
      field_code: item.field_code,
      field_name: item.field_name,
      section_code: item.field_code?.split(".")[0],
      device_list_name: item.device_list_name || null,
      completion_score: Number(item.completion_score || 0),
      requirement_status: item.requirement_status || "",
      latest_analysis_status: item.latest_analysis_status || "",
      default_required: item.default_required !== false,
      is_not_applicable: Boolean(item.is_not_applicable),
      documents: appDocs
        .filter(doc => doc.required_item_id === item.id)
        .map(documentDisplayName)
    })),
    queries: queries.map(query => ({
      query_no: query.query_no || "",
      query_text: query.query_text || "",
      response_text: query.response_text || "",
      status: query.status || "",
      due_date: query.due_date || ""
    }))
  };
}

function renderAgentAnswer(data) {
  const actions = (data.recommended_actions || data.priority_gaps || [])
    .map(item => `- ${item}`)
    .join("\n");
  const risks = (data.risk_flags || [])
    .map(item => `- ${item}`)
    .join("\n");
  return [
    `[${data.provider || "AI agent"}]`,
    data.answer || data.summary || "",
    actions ? `\nRecommended actions:\n${actions}` : "",
    risks ? `\nRisk flags:\n${risks}` : ""
  ].filter(Boolean).join("\n");
}

async function callRegulatoryAgent(message) {
  const context = applicationAIContext();
  if (!context) throw new Error("Create or select an application first.");
  const response = await fetch("/api/ai/regulatory-agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, context })
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

async function callApplicationSummary() {
  const context = applicationAIContext();
  if (!context) throw new Error("Create or select an application first.");
  const response = await fetch("/api/ai/local-application-summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ context })
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

async function handleChat(event) {
  event.preventDefault();
  const input = qs("#chatMessage");
  if (!input.value.trim()) return;
  const log = qs("#chatLog");
  const message = input.value.trim();
  log.insertAdjacentHTML("beforeend", `<div class="chat-msg user">${escapeHtml(message)}</div>`);
  input.value = "";
  const pendingId = `agent-${Date.now()}`;
  log.insertAdjacentHTML("beforeend", `<div id="${pendingId}" class="chat-msg">OpenRouter regulatory agent is reviewing the selected MDMA application...</div>`);
  log.scrollTop = log.scrollHeight;
  try {
    const data = await callRegulatoryAgent(message);
    qs(`#${pendingId}`).textContent = renderAgentAnswer(data);
  } catch (error) {
    qs(`#${pendingId}`).textContent = `AI agent failed: ${error.message}`;
  }
  log.scrollTop = log.scrollHeight;
}

function wireEvents() {
  qsa(".sidebar-item").forEach(button => button.addEventListener("click", () => switchView(button.dataset.view)));
  const sidebar = qs("#mainSidebar");
  const mainLayout = qs("#mainLayout");
  qs("#sidebarToggle").addEventListener("click", () => {
    sidebar.classList.toggle("collapsed");
    mainLayout.classList.toggle("sidebar-collapsed");
  });
  qs("#loginForm").addEventListener("submit", login);
  qs("#logoutBtn").addEventListener("click", logout);
  // refreshBtn removed per user request
  qs("#applicationSelector").addEventListener("change", async event => {
    state.selectedApplicationId = event.target.value;
    await scanActiveApplicationFolder();
    render();
  });
  qs("#newApplicationBtn").addEventListener("click", () => showNewDossierModal());
  qs("#searchInput").addEventListener("input", renderApplications);
  qs("#filterIncompleteBtn").addEventListener("click", () => {
    state.incompleteOnly = !state.incompleteOnly;
    qs("#filterIncompleteBtn").textContent = state.incompleteOnly ? "Show All" : "Incomplete Only";
    renderTechnicalFile();
  });
  qs("#collapseSectionsBtn").addEventListener("click", () => setAllTechnicalSectionsCollapsed(true));
  qs("#expandSectionsBtn").addEventListener("click", () => setAllTechnicalSectionsCollapsed(false));
  qs("#addDeviceListBtn").addEventListener("click", addDeviceListToCurrentApplication);
  qs("#applicationForm").addEventListener("submit", createApplication);
  const profileSummary = qs("#applicationProfileSummary");
  if (profileSummary) {
    profileSummary.addEventListener("click", event => {
      const editButton = event.target.closest("[data-edit-profile]");
      const cancelButton = event.target.closest("[data-cancel-profile]");
      const openButton = event.target.closest("[data-open-folder]");
      if (editButton) {
        startEditApplicationProfile(editButton.dataset.editProfile);
      }
      if (cancelButton) {
        cancelEditApplicationProfile();
      }
      if (openButton) {
        openApplicationFolder(openButton.dataset.openFolder);
      }
    });
    profileSummary.addEventListener("submit", event => {
      const form = event.target.closest ? event.target.closest("form#applicationProfileForm") : null;
      if (form) {
        const wrappedEvent = {
          currentTarget: form,
          target: form,
          preventDefault: () => event.preventDefault(),
          stopPropagation: () => event.stopPropagation()
        };
        saveApplicationProfileEdit(wrappedEvent);
      }
    });
  }
  // upload/analyze/attach listeners removed per user request (documents page removed)
  qs("#queryForm").addEventListener("submit", handleQuery);
  qs("#chatForm").addEventListener("submit", handleChat);
  qs("#generateSummaryBtn").addEventListener("click", async event => {
    event.currentTarget.disabled = true;
    qs("#aiSummary").textContent = "OpenRouter regulatory agent is generating the application readiness summary...";
    try {
      const data = await callApplicationSummary();
      qs("#aiSummary").textContent = renderAgentAnswer(data);
    } catch (error) {
      qs("#aiSummary").textContent = `AI summary failed: ${error.message}`;
    } finally {
      event.currentTarget.disabled = false;
    }
  });

  qsa(".settings-tab").forEach(tab => tab.addEventListener("click", () => {
    state.activeSettingsTab = tab.dataset.settingsTab;
    renderSettings();
  }));
  qs("#settingsFieldsGrid").addEventListener("input", handleSettingsFieldChange);
  qs("#settingsFieldsGrid").addEventListener("change", handleSettingsFieldChange);
  qs("#addUserBtn").addEventListener("click", addSettingsUser);
  qs("#settingsUsersList").addEventListener("input", trackUserChange);
  qs("#settingsUsersList").addEventListener("change", trackUserChange);
  qs("#settingsUsersList").addEventListener("click", event => {
    if (event.target.classList.contains("settings-user-remove")) {
      removeSettingsUser(event.target.dataset.userId);
    }
    if (event.target.classList.contains("settings-user-save")) {
      saveSettingsUser(event.target.dataset.userId);
    }
  });
  qs("#brandingLogo").addEventListener("change", handleBrandingFileChange);
  qs("#brandingFavicon").addEventListener("change", handleBrandingFileChange);
  qs("#scanFoldersBtn").addEventListener("click", discoverFolders);
  qs("#browseImportBtn").addEventListener("click", browseAndImportFolder);
  // Subcontractor modal events
  qs("#subcontractorModalClose").addEventListener("click", hideSubcontractorModal);
  qs("#subcontractorCancelBtn").addEventListener("click", hideSubcontractorModal);
  qs("#subcontractorForm").addEventListener("submit", addSubcontractor);
  qs("#subcontractorModal").addEventListener("click", event => {
    if (event.target === qs("#subcontractorModal")) hideSubcontractorModal();
  });
  // New dossier modal events
  qs("#newDossierModalClose").addEventListener("click", hideNewDossierModal);
  qs("#newDossierCancelBtn").addEventListener("click", hideNewDossierModal);
  qs("#newDossierForm").addEventListener("submit", createApplication);
  qs("#newDossierModal").addEventListener("click", event => {
    if (event.target === qs("#newDossierModal")) hideNewDossierModal();
  });
  qs("#newDossierImportBtn").addEventListener("click", importFolderFromNewDossierModal);
}
async function scanActiveApplicationFolder() {
  const app = currentApplication();
  if (!app || !app.id || !app.application_no) {
    console.warn("sync: no active app");
    return;
  }
  const isLocalOnly = String(app.id).startsWith("local-");
  if (state.apiConnected && !isLocalOnly) {
    return await syncDossierFolder(app);
  }
  return await legacyScanFolder(app);
}

async function syncDossierFolder(app) {
  let data;
  try {
    data = await api("/api/local-files/sync-files", {
      method: "POST",
      body: JSON.stringify({
        application_id: app.id,
        application_no: app.application_no,
      }),
    });
  } catch (e) {
    showAlert("Sync failed: " + e.message, "error");
    return null;
  }
  app.last_sync_at = data.scanned_at;
  if (data.total_on_disk === 0) {
    showAlert("No files found in dossier folder. Add files directly to the section folders and scan again.", "info");
    return data;
  }
  const newCount = data.new_documents || 0;
  const existingCount = data.existing_documents || 0;
  const deletedCount = data.missing_documents || 0;
  let msg = "Dossier sync complete.";
  const parts = [];
  if (newCount > 0) parts.push(newCount + " new file(s) attached");
  if (existingCount > 0) parts.push(existingCount + " already synced");
  if (deletedCount > 0) parts.push(deletedCount + " missing file(s) cleaned");
  if (parts.length) msg += " " + parts.join(", ") + ".";
  if (data.errors && data.errors.length > 0) {
    msg += " " + data.errors.length + " error(s) (unmatched files).";
  }
  if (newCount > 0 || deletedCount > 0) {
    const type = deletedCount > 0 && newCount === 0 ? "warning" : "success";
    showAlert(msg, type);
  } else {
    showAlert(msg, "info");
  }
  for (const doc of (data.documents || [])) {
    if (!state.documents.find(d => d.id === doc.id)) {
      const matchedItem = app.required_items?.find(i => i.id === doc.required_item_id);
      state.documents.push({
        id: doc.id,
        application_id: app.id,
        required_item_id: doc.required_item_id,
        section_code: matchedItem?.field_code?.split(".")[0] || doc.section_code || "",
        field_code: matchedItem?.field_code || doc.field_code || "",
        name: doc.original_filename,
        original_filename: doc.original_filename,
        stored_filename: doc.stored_filename,
        storage_path: doc.path,
        relative_path: doc.relative_path || "",
        additional: !doc.required_item_id,
        status: "synced",
        version: "v" + doc.version_no,
        sync_state: "synced",
      });
    }
  }
  const normalizeName = (n) => String(n || "").toLowerCase().replace(/[\s_-]+/g, "");
  const unmatched = data.unmatched || [];
  for (const file of unmatched) {
    const relPath = file.relative_path || "";
    if (state.documents.find(d => d.application_id === app.id && d.relative_path === relPath)) continue;
    const fileDevice = file.device_list_name;
    const normFileDevice = normalizeName(fileDevice);
    let matchedItem = app.required_items?.find(i => {
      if (i.field_code !== file.field_code) return false;
      if (fileDevice && i.device_list_name) return normalizeName(i.device_list_name) === normFileDevice;
      if (fileDevice && !i.device_list_name) return false;
      return true;
    });
    if (!matchedItem && fileDevice) {
      matchedItem = app.required_items?.find(i => i.field_code === file.field_code && !i.device_list_name);
    }
    const id = matchedItem?.id || "unmatched-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    state.documents.push({
      id,
      application_id: app.id,
      required_item_id: matchedItem?.id || null,
      section_code: matchedItem?.field_code?.split(".")[0] || file.section_code || "",
      field_code: matchedItem?.field_code || file.field_code || "",
      name: file.original_filename,
      original_filename: file.original_filename,
      stored_filename: file.original_filename,
      storage_path: file.path,
      relative_path: relPath,
      additional: !matchedItem,
      status: "scanned",
      version: "v1",
      sync_state: "new",
    });
  }
  if (data.documents?.length > 0 || unmatched.length > 0) {
    ensureDocumentIds();
    persistDemo();
  }
  app.last_sync_result = {
    new_documents: newCount,
    existing_documents: existingCount,
    missing_documents: deletedCount,
    errors: (data.errors || []).length,
    unmatched: unmatched.length,
  };
  recalculateApplication(app);
  render();
  return data;
}

async function legacyScanFolder(app) {
  let data;
  try {
    data = await api("/api/local-files/scan-application", {
      method: "POST",
      body: JSON.stringify({ application_id: app.id, application_no: app.application_no }),
    });
  } catch (e) {
    console.warn("legacy scan failed", e);
    return;
  }
  if (!data.files || data.files.length === 0) {
    console.log("scan: no files found for", app.application_no);
    return;
  }
  const normalizeName = (n) => String(n || "").toLowerCase().replace(/[\s_-]+/g, "");
  let added = 0;
  const existingPaths = new Set(state.documents.map(d => d.relative_path));
  for (const file of data.files) {
    if (existingPaths.has(file.relative_path)) continue;
    const fileDevice = file.device_list_name;
    const normFileDevice = normalizeName(fileDevice);
    let item = app.required_items?.find(i => {
      if (i.field_code !== file.field_code) return false;
      if (fileDevice && i.device_list_name) return normalizeName(i.device_list_name) === normFileDevice;
      if (fileDevice && !i.device_list_name) return false;
      return true;
    });
    if (!item && fileDevice) {
      item = app.required_items?.find(i => i.field_code === file.field_code && !i.device_list_name);
    }
    const id = "scan-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    state.documents.push({
      id,
      application_id: app.id,
      required_item_id: item?.id || null,
      section_code: file.section_code,
      section_name: "",
      field_code: file.field_code,
      device_list_name: item?.device_list_name || file.device_list_name || null,
      device_list_id: item?.device_list_id || null,
      name: file.file_name,
      original_filename: file.file_name,
      stored_filename: file.file_name,
      storage_path: file.storage_path,
      relative_path: file.relative_path,
      additional: !item,
      status: "uploaded",
      version: "v1",
      sync_state: "new",
    });
    existingPaths.add(file.relative_path);
    added++;
  }
  if (added > 0) {
    ensureDocumentIds();
    persistDemo();
    recalculateApplication(app);
    render();
    showAlert("Folder scan complete: " + added + " new file(s) detected. Check Technical File view.", "success");
  } else {
    console.log("scan: no new files to add");
  }
}

function afterSyncRecalculate() {
  const app = currentApplication();
  if (!app) return;
  if (!app.required_items) return;
  for (const item of app.required_items) {
    const itemDocs = state.documents.filter(
      doc => doc.application_id === app.id && doc.required_item_id === item.id && !doc.additional
    );
    const hasDocument = itemDocs.length > 0;
    if (item.requires_attachment !== false) {
      item.completion_score = hasDocument ? 100 : 0;
    }
  }
  const sections = app.sections || [];
  for (const section of sections) {
    const sectionItems = (app.required_items || []).filter(
      item => (item.field_code === section.section_code || item.field_code.startsWith(section.section_code + "."))
      && item.is_not_applicable !== true
    );
    if (sectionItems.length > 0) {
      const total = sectionItems.reduce((sum, item) => sum + (item.completion_score || 0), 0);
      section.completion_score = total / sectionItems.length;
    }
  }
  persistDemo();
}
async function discoverFolders() {
  const btn = qs("#scanFoldersBtn");
  const resultsDiv = qs("#importScanResults");
  btn.disabled = true;
  btn.textContent = "Scanning...";
  resultsDiv.innerHTML = `<p class="muted">Scanning storage folder...</p>`;
  try {
    const data = await api("/api/local-files/discover-folders");
    if (!data.folders || data.folders.length === 0) {
      resultsDiv.innerHTML = `<p class="muted">No folders found in storage path. Create a dossier first using the form.</p>`;
      return;
    }
    resultsDiv.innerHTML = `
      <div style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">
        <strong>${data.folders.length} folder${data.folders.length !== 1 ? "s" : ""} found</strong>
        <button id="importAllFoldersBtn" class="primary" type="button">Import All</button>
      </div>
      ${data.folders.map((f, i) => `
        <div class="storage-scan-app">
          <label style="display:flex;align-items:flex-start;gap:8px;cursor:pointer">
            <input type="checkbox" class="folder-import-cb" data-folder="${f.folder_name}" checked>
            <div>
              <strong>${escapeHtml(f.folder_name)}</strong>
              <span class="muted">App No: ${escapeHtml(f.suggested_app_no)}</span>
            </div>
          </label>
        </div>
      `).join("")}
    `;
    qs("#importAllFoldersBtn").addEventListener("click", async () => {
      qsa(".folder-import-cb").forEach(cb => cb.checked = true);
      await importSelectedFolders();
    });
    qsa(".folder-import-cb").forEach(cb => cb.addEventListener("change", () => {
      const anyChecked = qsa(".folder-import-cb:checked").length > 0;
      const importBtn = qs("#importSelectedFoldersBtn");
      if (importBtn) importBtn.style.display = anyChecked ? "" : "none";
    }));
    const actionBar = document.createElement("div");
    actionBar.style.marginTop = "12px";
    actionBar.innerHTML = `<button id="importSelectedFoldersBtn" class="primary" type="button">Import Selected (${data.folders.length})</button>`;
    resultsDiv.appendChild(actionBar);
    qs("#importSelectedFoldersBtn").addEventListener("click", importSelectedFolders);
  } catch (e) {
    resultsDiv.innerHTML = `<p class="muted" style="color:var(--danger)">Scan failed: ${escapeHtml(e.message)}</p>`;
  } finally {
    btn.disabled = false;
    btn.textContent = "Scan for Folders";
  }
}

async function browseAndImportFolder() {
  const btn = qs("#browseImportBtn");
  btn.disabled = true;
  btn.textContent = "Selecting folder...";
  try {
    const result = await api("/api/local-files/browse-server", {
      method: "POST",
      timeoutMs: 120000,
    });
    showAlert(`Imported "${result.folder_name}" as a new dossier.`, "success");
    await refreshFromApi();
    const importedApp = state.applications.find(a => a.id === result.id);
    if (importedApp) {
      await ensureApplicationFolderStructure(importedApp).catch(() => {});
    }
    render();
  } catch (e) {
    if (e.message && e.message.includes("No folder selected")) return;
    showAlert("Import failed: " + (e.message || e), "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Browse & Import";
  }
}

async function importSelectedFolders() {
  const checked = qsa(".folder-import-cb:checked");
  if (checked.length === 0) return;
  const resultsDiv = qs("#importScanResults");
  resultsDiv.innerHTML = `<p class="muted">Importing ${checked.length} folder${checked.length !== 1 ? "s" : ""}...</p>`;
  let imported = 0;
  let failed = 0;
  for (const cb of checked) {
    const folder = cb.dataset.folder;
    try {
      await api("/api/local-files/import-folder", {
        method: "POST",
        body: JSON.stringify({ folder_name: folder }),
      });
      imported++;
    } catch (e) {
      failed++;
      console.warn("Import failed for", folder, e.message);
    }
  }
  resultsDiv.innerHTML = `
    <p>Imported: <strong>${imported}</strong> dossier${imported !== 1 ? "s" : ""}${failed ? `, <span style="color:var(--danger)">${failed} failed</span>` : ""}</p>
  `;
  if (imported > 0) {
    await refreshFromApi();
    const importedApps = state.applications.slice(0, imported);
    await Promise.allSettled(importedApps.map(app => ensureApplicationFolderStructure(app)));
    render();
    showAlert(`Imported ${imported} folder${imported !== 1 ? "s" : ""} as dossiers.`);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  state.settings = loadSettingsState();
  persistSettingsState();
  wireEvents();
  if (state.authenticated && state.token) {
    try {
      const result = await api("/api/auth/me");
      state.currentUser = result.user;
      localStorage.setItem("sfda_current_user", JSON.stringify(result.user));
      showAppShell();
      updateSidebarProfile(state.currentUser);
      await refreshFromApi();
      await loadUsersFromApi();
    } catch (_e) {
      state.authenticated = false;
      state.token = null;
      state.currentUser = null;
      localStorage.removeItem("sfda_token");
      localStorage.removeItem("sfda_authenticated");
      localStorage.removeItem("sfda_current_user");
      showLogin();
    }
  } else {
    showLogin();
  }
  render();
  ensureAllApplicationFolderStructures();
});
