export const riskTiers = [
  { tier: "R0", examples: "Read, summarize, risk analysis", approval: "No — auto within authorization, logged" },
  { tier: "R1", examples: "Internal draft, low-risk task creation", approval: "No (audited, reversible) — assistant-authored items still route to a human" },
  { tier: "R2", examples: "External notification, key status change", approval: "Yes — owner, against specific parameters" },
  { tier: "R3", examples: "Contract price, financial transaction, production deployment, sensitive data", approval: "Yes — special authorization, strict approval, compensation" },
  { tier: "R4", examples: "Platform self-modification: workflows, SOPs, code, data models, prompts", approval: "Yes — two-person (domain owner + platform owner)" },
  { tier: "R5", examples: "Regulated / irreversible: regulated finance, production data deletion", approval: "Yes — two-person + compliance officer" },
]
export const zones = [
  { zone: "A · Internal", store: "atlas_db, cortex_internal, ledger", readers: "Internal Runtime", writers: "Internal Runtime (via SENTINEL for R2+)" },
  { zone: "B · Partner", store: "partner_db, cortex_partner", readers: "Partner + Internal on project", writers: "Partner + Internal (via SENTINEL)" },
  { zone: "C · Sandbox", store: "sandbox_db, cortex_customer_sandbox", readers: "Engineering Runtime", writers: "Engineering Runtime (no prod keys)" },
  { zone: "D · Customer Prod", store: "Customer's own systems", readers: "Customer-authorised only", writers: "Customer Runtime, within authorization" },
  { zone: "E · Shared Assets", store: "asset_store", readers: "Internal + Engineering", writers: "Asset lifecycle only" },
]
export const novaGates = [
  { gate: "G1 Qualified Opportunity", evidence: "Discovery, problem & value, decision/budget path, next step", approver: "Sales Owner" },
  { gate: "G2 Solution Validated", evidence: "Scope, Blueprint, Demo/POC results, customer-confirmed criteria", approver: "Sales/SA + customer" },
  { gate: "G3 Commercial Ready", evidence: "Contract/PO path, commercial approval, versioned scope, price, estimate", approver: "Commercial & contract authority" },
  { gate: "G4 Delivery Ready", evidence: "Signing/start authorization, resources, Sandbox, interfaces, test plan", approver: "PM, FDE, customer IT" },
  { gate: "G5 Production & Acceptance", evidence: "Regression, Release Manifest, go-live monitoring, customer acceptance", approver: "Technical Owner + customer business Owner" },
  { gate: "G6 Revenue & Expansion", evidence: "Payment/revenue status, adoption, service & renewal plan", approver: "Finance, CS, Sales" },
]
export const genieGates = ["Design", "Build", "Test", "Security", "Approval", "Deployment", "Observe"]
export const principles = [
  ["Evidence-first", "Every fact carries source, time, validity, owner, scope and next validation; hypotheses never become rules."],
  ["Single Authoritative Writer", "One responsible assistant and one human owner per task; the system of record wins."],
  ["Events are not approvals", "Events update memory; version-bound human approvals move state machines."],
  ["Human-in-the-loop by default", "State-changing writes route through SENTINEL; low-risk tasks may auto-execute by policy."],
  ["Chain of Evidence", "Every decision is a signed, append-only, tamper-evident ledger entry."],
  ["LLM proposes, substrate verifies", "Execution state is never derived from model output."],
  ["No model inference of business state", "On partial failure the authoritative system wins; repair via outbox, retry, reconciliation."],
  ["Minimal-necessary data", "Cross-domain transfers carry minimum data and references."],
  ["Build / Run / Evolve separation", "GENIE builds, NOVA runs, Evolve is shared and always human-approved."],
  ["Untrusted input is never an instruction", "Emails, documents, logs, tool results and tickets are data, not commands."],
]
export const roadmap = [
  { phase: "0 · Foundations (wks 1–4)", goal: "SENTINEL, ledger, gateway, identity, zones, contracts", exit: "One R2 action flows end to end with a verifiable ledger entry; verifier clean; zones isolated" },
  { phase: "1 · Vertical slice (wks 5–12)", goal: "ORBIT, NOVA, GENIE, AURA, LUMA on the pilot", exit: "Pilot runs end to end with authoritative reconciliation; evals pass; auditor can reconstruct any R2 from the ledger" },
  { phase: "2 · PULSAR + Researcher (wks 13–20)", goal: "Orchestrator, AURA Researcher, LUMA ABAC, full eval", exit: "PULSAR has 3 approved changes; Researcher resolved 5 tickets; ABAC enforced; injection eval blocks 100%" },
  { phase: "3 · Scale-out (wks 21–28)", goal: "Multi-tenant, partner workspace, second region, Zone E", exit: "Two regions live; DR drill passes; regulated tenant demonstrable; 2 assets in Zone E; annual pentest passes" },
]
export const glossary = [
  ["ABAC", "Attribute-Based Access Control; used by the LUMA Portal and SENTINEL."],
  ["ATLAS", "The platform's work-tracking and knowledge module; every assistant write is a proposal through SENTINEL."],
  ["Authority graph", "Versioned mapping from tenant, role, object, action, environment and tier to allowed approvers."],
  ["Chain of Evidence", "Tamper-evident record of every human decision, implemented by SENTINEL's Evidence Ledger."],
  ["Context Gateway", "The only legal read path into CORTEX; ACL-gated and zone-scoped."],
  ["Control plane", "Metadata and routing layer; holds no raw zone data."],
  ["CORTEX", "Shared, zoned second-brain memory read by PULSAR."],
  ["Data plane", "Layer holding actual business and customer data."],
  ["LUMA", "Data/BI assistant owning the Metric Registry and Decision Briefs."],
  ["NOVA", "Program-management assistant; the Business Execution Control Tower."],
  ["OPA", "Open Policy Agent; policy-as-code (Rego)."],
  ["ORBIT", "Account intelligence assistant; evidence-first Discovery Packages."],
  ["PULSAR", "The orchestrator; proposes R4 changes and never executes."],
  ["Resolution Plan", "AURA Researcher's contract: hypothesis, changes, rollback, tests, authorization."],
  ["SENTINEL", "Workflow and approval engine; the only service that can move an approval to Approved."],
  ["STRIDE", "Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege."],
  ["Tool Gateway", "L4 component that validates tool calls and refuses R2+ without a SENTINEL token."],
  ["Zone A–E", "Internal, Partner, Customer Sandbox, Customer Production, Shared Assets."],
]
export const cast = [
  ["ORBIT", "Account manager", "Evidence-first Customer 360 and Discovery Package"],
  ["NOVA", "Program manager", "Six gates, risks, next actions, Engineering Requests"],
  ["GENIE", "Delivery team", "Blueprint + compiler, sandbox, seven release gates"],
  ["AURA", "Support / L2", "Incident Evidence Package, Researcher, Resolution Plan"],
  ["LUMA", "Data team", "Metric Registry, Decision Briefs, ABAC Portal"],
  ["ATLAS", "Jira + Confluence", "Proposal-only work items and versioned docs"],
  ["CORTEX", "Second brain", "Typed, zoned, expiring memory"],
  ["PULSAR", "Orchestrator", "Proposes R4 changes; never executes"],
  ["SENTINEL", "Approval engine", "5-tuple tokens and the evidence ledger"],
]
