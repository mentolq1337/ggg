"""Generates Jan_Kowalski_CV.docx and Jan_Kowalski_CV.pdf.

Edit the PERSONAL block (and anything else you like), then run:
    python3 build_cv.py
"""
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from reportlab.lib.colors import HexColor, black
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

PERSONAL = {
    "name": "Jan Kowalski",
    "location": "Oslo, Norway",
    "phone": "+47 000 00 000",
    "email": "jan.kowalski@email.com",
    "linkedin": "linkedin.com/in/jankowalski",
    "github": "github.com/jankowalski",
    "university": "OsloMet",
    "degree": "BSc Computer Science",
    "graduation": "June 2027",
    "norwegian_level": "A2 (learning)",
}

P = PERSONAL
GITHUB_REPO = f"{P['github']}/task-api"

PROFILE = (
    f"Bachelor's student in Computer Science at {P['university']}, graduating {P['graduation']}. "
    "I build backend services in Python and web interfaces in JavaScript, and I care about tested, "
    "documented, containerized code. Seeking a summer internship or part-time junior developer role "
    "in Norway, where I can learn code review and agile teamwork in a product team."
)

SKILLS = [
    ("Languages", "Python, JavaScript, SQL, Java (coursework)"),
    ("Backend & data", "FastAPI, SQLAlchemy, REST APIs, JWT authentication, SQLite, PostgreSQL basics"),
    ("Tools", "Git, GitHub Actions, Docker, Linux, pytest, VS Code"),
]

PROJECTS = [
    {
        "title": "Task API",
        "stack": "Python, FastAPI, SQLAlchemy, JWT, Docker, pytest",
        "link": GITHUB_REPO,
        "bullets": [
            "Built a REST API with user registration, JWT authentication and per-user task CRUD; "
            "documented endpoints with OpenAPI.",
            "Wrote integration tests with pytest and set up GitHub Actions CI to run them on every push.",
            "Containerized the service with Docker Compose for one-command local setup.",
        ],
    },
]

EXPERIENCE = [
    {
        "title": "[Your job title, e.g. Retail Assistant / IT Support Assistant]",
        "org": "[Employer, City]",
        "dates": "[Mon YYYY] – [Mon YYYY / present]",
        "bullets": [
            "[One concrete thing you did, e.g. served 50+ customers per shift; fixed user accounts and PCs.]",
            "[Optional: reliability, teamwork, or responsibility you took on.]",
        ],
    },
]

EDUCATION = {
    "degree": P["degree"],
    "org": P["university"],
    "dates": f"expected {P['graduation']}",
    "extra": "Relevant coursework: algorithms, databases, software engineering, web development",
}

LANGUAGES = [
    "English — fluent",
    f"Norwegian — {P['norwegian_level']}",
    "Polish — native",
]

CONTACT_LINE = f"{P['location']}  ·  {P['phone']}  ·  {P['email']}"
LINKS_LINE = f"{P['linkedin']}  ·  {P['github']}"

OUT = Path(__file__).parent
FILE_STEM = P["name"].replace(" ", "_") + "_CV"


def _docx_rule(paragraph) -> None:
    p_pr = paragraph._p.get_or_add_pPr()
    borders = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "808080")
    borders.append(bottom)
    p_pr.append(borders)


def build_docx() -> Path:
    doc = Document()
    section = doc.sections[0]
    section.page_width, section.page_height = Cm(21), Cm(29.7)
    section.left_margin = section.right_margin = Cm(2)
    section.top_margin = section.bottom_margin = Cm(1.6)

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")
    normal.font.size = Pt(10.5)
    normal.paragraph_format.space_after = Pt(0)
    normal.paragraph_format.space_before = Pt(0)

    def para(text="", bold=False, size=None, color=None, align=None, before=0, after=0, italic=False):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(before)
        p.paragraph_format.space_after = Pt(after)
        if align:
            p.alignment = align
        if text:
            r = p.add_run(text)
            r.bold, r.italic = bold, italic
            if size:
                r.font.size = Pt(size)
            if color:
                r.font.color.rgb = RGBColor(*color)
        return p

    def heading(text):
        p = para(text.upper(), bold=True, size=10.5, color=(0x40, 0x40, 0x40), before=10, after=4)
        _docx_rule(p)

    def row(left, right, left_bold=True):
        p = doc.add_paragraph()
        p.paragraph_format.tab_stops.add_tab_stop(Cm(17), alignment=2)
        r1 = p.add_run(left)
        r1.bold = left_bold
        r2 = p.add_run("\t" + right)
        r2.font.color.rgb = RGBColor(0x50, 0x50, 0x50)
        return p

    def bullets(items):
        for item in items:
            p = doc.add_paragraph(style="List Bullet")
            p.paragraph_format.space_after = Pt(1)
            p.paragraph_format.left_indent = Cm(0.6)
            p.add_run(item)

    para(P["name"], bold=True, size=22, after=2)
    para(CONTACT_LINE, size=10, color=(0x50, 0x50, 0x50))
    para(LINKS_LINE, size=10, color=(0x1A, 0x55, 0xA8))

    heading("Profile")
    para(PROFILE)

    heading("Technical skills")
    for label, value in SKILLS:
        p = doc.add_paragraph()
        p.add_run(f"{label}: ").bold = True
        p.add_run(value)

    heading("Projects")
    for proj in PROJECTS:
        row(proj["title"], proj["link"])
        para(proj["stack"], italic=True, color=(0x50, 0x50, 0x50), after=2)
        bullets(proj["bullets"])

    heading("Experience")
    for job in EXPERIENCE:
        row(job["title"], job["dates"])
        para(job["org"], color=(0x50, 0x50, 0x50), after=2)
        bullets(job["bullets"])

    heading("Education")
    row(EDUCATION["degree"], EDUCATION["dates"])
    para(EDUCATION["org"], color=(0x50, 0x50, 0x50))
    para(EDUCATION["extra"])

    heading("Languages")
    para("   ·   ".join(LANGUAGES))

    path = OUT / f"{FILE_STEM}.docx"
    doc.save(path)
    return path


def build_pdf() -> Path:
    path = OUT / f"{FILE_STEM}.pdf"
    doc = SimpleDocTemplate(
        str(path), pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm, topMargin=1.6 * cm, bottomMargin=1.6 * cm,
        title=f"{P['name']} - CV", author=P["name"],
    )
    grey = HexColor("#505050")
    base = ParagraphStyle("base", fontName="Helvetica", fontSize=10, leading=13.5)
    name_s = ParagraphStyle("name", parent=base, fontName="Helvetica-Bold", fontSize=22, leading=26)
    small = ParagraphStyle("small", parent=base, textColor=grey)
    link_s = ParagraphStyle("link", parent=base, textColor=HexColor("#1A55A8"))
    head_s = ParagraphStyle("head", parent=base, fontName="Helvetica-Bold", textColor=HexColor("#404040"), spaceBefore=9)
    bold = ParagraphStyle("bold", parent=base, fontName="Helvetica-Bold")
    right = ParagraphStyle("right", parent=small, alignment=2)
    bullet_s = ParagraphStyle("bullet", parent=base, leftIndent=12, bulletIndent=2, spaceAfter=1)
    ital = ParagraphStyle("ital", parent=small, fontName="Helvetica-Oblique", spaceAfter=2)

    story = []

    def heading(text):
        story.append(Paragraph(text.upper(), head_s))
        story.append(HRFlowable(width="100%", thickness=0.6, color=HexColor("#808080"), spaceBefore=1, spaceAfter=4))

    def row(left, right_text):
        t = Table([[Paragraph(left, bold), Paragraph(right_text, right)]], colWidths=[10 * cm, 7 * cm], hAlign="LEFT")
        t.setStyle(TableStyle([("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                               ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
        story.append(t)

    def bullets(items):
        for item in items:
            story.append(Paragraph(item, bullet_s, bulletText="•"))

    story += [Paragraph(P["name"], name_s), Spacer(1, 2), Paragraph(CONTACT_LINE, small), Paragraph(LINKS_LINE, link_s)]

    heading("Profile")
    story.append(Paragraph(PROFILE, base))

    heading("Technical skills")
    for label, value in SKILLS:
        story.append(Paragraph(f"<b>{label}:</b> {value}", base))

    heading("Projects")
    for proj in PROJECTS:
        row(proj["title"], proj["link"])
        story.append(Paragraph(proj["stack"], ital))
        bullets(proj["bullets"])

    heading("Experience")
    for job in EXPERIENCE:
        row(job["title"], job["dates"])
        story.append(Paragraph(job["org"], ital))
        bullets(job["bullets"])

    heading("Education")
    row(EDUCATION["degree"], EDUCATION["dates"])
    story.append(Paragraph(EDUCATION["org"], small))
    story.append(Paragraph(EDUCATION["extra"], base))

    heading("Languages")
    story.append(Paragraph("&nbsp;&nbsp;·&nbsp;&nbsp;".join(LANGUAGES), base))

    doc.build(story)
    return path


if __name__ == "__main__":
    print(build_docx())
    print(build_pdf())
