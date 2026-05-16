from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_password_hash
from app.models import MasterRequirementRule, MasterSection, MasterSectionField, User


SECTION_DATA = [
    ("2", "Overview", "High-level MDMA dossier overview and submission context."),
    ("3", "Administrative Information", "Administrative applicant, manufacturer, representative and regulatory details."),
    ("4", "Design/Manufacturing Facilities and Critical Subcontractors", "Facility and critical subcontractor evidence."),
    ("5", "Device Type", "Device type, category and classification context."),
    ("6", "Devices and Accessories Information", "Device identity, labeling, variants, accessories and package information."),
    ("7", "Design and Manufacturing Information", "Technical design, manufacturing, traceability and specification evidence."),
    ("8", "Quality Management System", "QMS certificates, audits and subcontractor quality controls."),
    ("9", "Essential Principles Checklist", "Essential principles checklist and evidence mapping."),
    ("10", "Benefit-risk Analysis and Risk Management", "Risk management, benefit-risk and usability evidence."),
    ("11", "Applicable Standards/National Regulations", "Standards and Saudi national regulatory compliance evidence."),
    ("12", "Sterilization Validation", "Sterile packaging, sterilization validation and outsourced sterilization evidence."),
    ("13", "Product Verification and Validation", "Testing, biocompatibility, software, stability, performance and clinical evidence."),
    ("14", "Vigilance and Post Market Surveillance", "PMS, vigilance, PSUR and post-market evidence."),
    ("15", "Declaration of Conformity / Other Supporting Documents", "Declarations and additional supporting documents."),
]


FIELD_DATA = [
    ("2", "2.1", "Country and Approval Evidence", "Whether the applied device and accessories have valid approval from another country or jurisdiction.", [], True),
    ("5", "5.1", "MD / IVD Type", "Device type selection as medical device (MD) or in vitro diagnostic (IVD).", [], True),
    ("5", "5.2", "Classification", "SFDA device classification A, B, C or D; for procedure packs, use the highest class component.", [], True),
    ("6", "6.1.1", "Device Brand Name", "Official device brand or trade name.", [], True),
    ("6", "6.1.2", "Device Brief Description", "Concise device description aligned to intended use.", [], True),
    ("6", "6.1.3", "Difference Between Variants", "Variant differences and family grouping justification.", ["variant matrix", "grouping rationale"], True),
    ("6", "6.1.4", "Classification Rationale", "SFDA/GHTF classification rationale and rule mapping.", [], False),
    ("6", "6.1.5", "Intended Purpose", "Intended purpose, indications, users and use environment.", [], False),
    ("6", "6.1.6", "Device Description", "Full device description including components and accessories.", [], False),
    ("6", "6.1.7", "Device Models and Models Attachment", "Device model list and model attachment evidence.", ["model list", "models attachment"], False),
    ("6", "6.1.8", "Device ID", "Device identifiers included in the submission scope.", [], False),
    ("6", "6.1.9", "Device ID Attachment", "Attachment supporting device identifiers.", ["device ID attachment"], False),
    ("6", "6.1.10", "GMDN Code", "GMDN preferred term and code.", [], False),
    ("6", "6.1.11", "Reusable / Single Use", "Reusable or single-use status with number of uses where reusable.", [], False),
    ("6", "6.1.12", "Sterile / Non-Sterile", "Sterility status declared for the device.", [], False),
    ("6", "6.1.13", "Labels", "Device labels and package labeling evidence.", ["label artwork"], False),
    ("6", "6.1.14", "IFU", "Instructions for use and user-facing safety information.", ["IFU"], False),
    ("6", "6.1.15", "Marketing Material / Catalog", "Marketing material, brochure or product catalog.", ["marketing material", "catalog"], False),
    ("7", "7.1", "Full Design and Manufacturing Processes", "Complete design and manufacturing process description.", ["design dossier", "manufacturing process"], False),
    ("7", "7.2", "Applied Parts", "Applied part details where relevant to the device design.", ["technical specification"], False),
    ("7", "7.3", "Technical Specification", "Technical specifications and product configuration details.", ["technical specification"], False),
    ("7", "7.4", "Full Device Description", "Detailed device description with principles of operation.", ["technical file"], False),
    ("7", "7.5", "User Product Software Hardware Requirements", "User, software and hardware operating requirements.", ["software document", "IFU"], False),
    ("7", "7.6", "Design Traceability", "Design inputs, outputs, verification and validation traceability.", ["traceability matrix"], False),
    ("7", "7.7", "Design Stages Flow", "Design stages, reviews and development lifecycle flow.", ["design plan", "flow chart"], False),
    ("7", "7.8", "Manufacturing Processes", "Manufacturing process flow and controls.", ["process flow", "work instruction"], False),
    ("7", "7.9", "Manufacturing Structure", "Manufacturing organization and site responsibility structure.", ["organization chart", "site list"], False),
    ("8", "8.1", "Manufacturer QMS Evidence", "Manufacturer QMS certification and scope evidence.", ["ISO 13485 certificate"], True),
    ("8", "8.2", "Recent Audit Report", "Recent audit report or audit summary evidence.", ["audit report"], True),
    ("8", "8.3", "Subcontractor QMS Evidence", "Critical subcontractor QMS evidence and controls.", ["subcontractor certificate"], False),
    ("9", "9.1", "Essential Principles Checklist", "Checklist mapping essential principles to evidence.", ["essential principles checklist"], True),
    ("10", "10.1", "Benefit Risk Analysis and Complete Risk Management File", "ISO 14971 risk management file and benefit-risk conclusion.", ["risk management file"], True),
    ("10", "10.2", "Usability Validation", "Usability engineering validation evidence.", ["usability report"], False),
    ("11", "11.1", "Applicable Standards List", "List of applied standards and editions.", ["standards list"], True),
    ("11", "11.2", "Equivalent Compliance Justification", "Justification for equivalent or alternative compliance routes.", ["justification"], True),
    ("12", "12.1.1", "Sterile Packaging Qualification", "Sterile barrier packaging validation and qualification.", ["packaging validation"], False),
    ("12", "12.2", "Sterilization Validation", "Sterilization validation and routine control evidence.", ["sterilization validation"], False),
    ("13", "13.1", "Test Results", "Verification and validation test results.", ["test report"], True),
    ("13", "13.2", "Biocompatibility", "Biological evaluation and biocompatibility evidence.", ["biocompatibility report"], True),
    ("13", "13.3", "Software Verification and Validation", "Software lifecycle, V&V and cybersecurity evidence.", ["software validation"], False),
    ("13", "13.4", "Shelf Life Stability", "Shelf-life, stability and transport evidence.", ["stability report"], True),
    ("13", "13.5", "Performance and Safety", "Performance and safety evidence.", ["performance report", "safety report"], True),
    ("13", "13.6", "Clinical Evaluation", "Clinical evaluation report and evidence appraisal.", ["CER"], True),
    ("13", "13.7", "Clinical Investigation", "Clinical investigation evidence if performed.", ["clinical investigation report"], False),
    ("13", "13.8", "PMCF", "Post-market clinical follow-up plan or report.", ["PMCF plan", "PMCF report"], True),
    ("13", "13.9", "Additional Information", "Additional verification and validation information.", ["supporting document"], False),
    ("14", "14.1", "Post Market Surveillance Plan", "PMS plan aligned to device risk and lifecycle obligations.", ["PMS plan"], False),
    ("14", "14.2", "PSUR and PMS Report", "PSUR or PMS report evidence where applicable.", ["PSUR", "PMS report"], False),
    ("15", "15.1", "Declaration of Conformity", "Signed declaration of conformity.", ["declaration of conformity"], False),
    ("15", "15.2", "Other Supporting Documents", "Other supporting declarations, certificates or evidence.", ["supporting document"], False),
]


RULE_DATA = [
    ("Sterile packaging required", "12.1.1", {"is_sterile": True}, "activate", "Sterile devices require sterile packaging qualification.", 10),
    ("Sterilization validation required", "12.2", {"is_sterile": True}, "activate", "Sterile devices require sterilization validation.", 10),
    ("Sterile packaging not applicable", "12.1.1", {"is_sterile": False}, "not_applicable", "Device is declared non-sterile.", 20),
    ("Sterilization validation not applicable", "12.2", {"is_sterile": False}, "not_applicable", "Device is declared non-sterile.", 20),
    ("Software validation required", "13.3", {"has_software": True}, "activate", "Software-containing devices require software verification and validation.", 10),
    ("Family variant differences required", "6.1.3", {"device_group_type": "family"}, "activate", "Family applications require variant difference justification.", 10),
    ("PMCF required", "13.8", {"clinical_evidence_type": "pmcf"}, "activate", "PMCF evidence type requires PMCF evidence.", 10),
]


def build_prompt(field_code: str, field_name: str, description: str) -> str:
    return (
        "You are an expert Saudi FDA medical device regulatory reviewer assessing an MDMA technical file field. "
        f"Review field {field_code} - {field_name}. Field intent: {description}. "
        "Assess dossier completeness, missing compliance evidence, weak evidence, detected standards, and probable acceptability. "
        "Return strict JSON only with keys completeness_status, missing_points, weak_evidence, detected_standards, confidence_score."
    )


async def seed_initial_data(db: AsyncSession, admin_email: str, admin_password: str) -> None:
    existing_admin = await db.scalar(select(User).where(User.email == admin_email))
    if not existing_admin:
        from app.core.config import settings
        db.add(User(
            username=getattr(settings, "admin_username", "admin"),
            email=admin_email,
            full_name="SFDA Platform Administrator",
            hashed_password=get_password_hash(admin_password),
            is_active=True,
            is_admin=True,
        ))

    section_map: dict[str, MasterSection] = {}
    for order, (code, name, description) in enumerate(SECTION_DATA, start=1):
        section = await db.scalar(select(MasterSection).where(MasterSection.section_code == code))
        if not section:
            section = MasterSection(section_code=code, section_name=name, description=description, sort_order=order)
            db.add(section)
            await db.flush()
        section_map[code] = section

    for order, (section_code, field_code, name, description, doc_types, default_required) in enumerate(FIELD_DATA, start=1):
        field = await db.scalar(select(MasterSectionField).where(MasterSectionField.field_code == field_code))
        if not field:
            db.add(MasterSectionField(
                section_id=section_map[section_code].id,
                field_code=field_code,
                field_name=name,
                description=description,
                expected_doc_types=doc_types,
                ai_prompt=build_prompt(field_code, name, description),
                sort_order=order,
                default_required=default_required,
            ))

    for rule_name, target, condition, action, reason, priority in RULE_DATA:
        rule = await db.scalar(select(MasterRequirementRule).where(MasterRequirementRule.rule_name == rule_name))
        if not rule:
            db.add(MasterRequirementRule(
                rule_name=rule_name,
                target_field_code=target,
                condition=condition,
                action=action,
                reason=reason,
                priority=priority,
            ))

    await db.commit()
