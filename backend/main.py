import os
import json
import shutil
import io
import time
import platform
import re
from pathlib import Path
from typing import List, Optional
from urllib.parse import quote

import requests
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, FileResponse, RedirectResponse
from pydantic import BaseModel, Field
from dotenv import load_dotenv

from reportlab.lib.pagesizes import letter
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer,
    ListFlowable, ListItem, Table, TableStyle, Image, KeepTogether
)
from reportlab.lib.units import cm, inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

load_dotenv(encoding="utf-8")

app = FastAPI(
    title="Городской проект - генератор документов",
    description="Преобразование обращений в структурированные проекты с красивым PDF",
    version="34.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TEMPLATES_DIR = Path("templates")
TEMPLATES_DIR.mkdir(exist_ok=True)
UNIVERSAL_TEMPLATE_NAME = "template_universal"

PDF_STYLES_DIR = Path("pdf_styles")
PDF_STYLES_DIR.mkdir(exist_ok=True)

FONT_NAME = "DejaVuSans"
FONT_FILE = "DejaVuSans.ttf"

def ensure_font():
    global FONT_NAME, FONT_FILE
    system_fonts = []
    if platform.system() == "Windows":
        system_fonts = ["C:/Windows/Fonts/arial.ttf"]
    elif platform.system() == "Linux":
        system_fonts = ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    elif platform.system() == "Darwin":
        system_fonts = ["/System/Library/Fonts/Helvetica.ttf"]

    for font_path in system_fonts:
        if os.path.exists(font_path):
            try:
                pdfmetrics.registerFont(TTFont("CustomFont", font_path))
                FONT_NAME = "CustomFont"
                FONT_FILE = font_path
                print(f"[INFO] Font loaded from system: {font_path}")
                return
            except Exception as e:
                print(f"[WARNING] Could not register font {font_path}: {e}")

    if not os.path.exists(FONT_FILE) or os.path.getsize(FONT_FILE) == 0:
        print("[INFO] Downloading DejaVuSans font...")
        urls = [
            "https://github.com/dejavu-fonts/dejavu-fonts/raw/main/ttf/DejaVuSans.ttf",
            "https://raw.githubusercontent.com/ArtifexSoftware/ghostpdl-fonts/master/fonts/DejaVuSans.ttf",
        ]
        for url in urls:
            try:
                r = requests.get(url, timeout=30, verify=True)
                if r.status_code == 200 and r.content and b"<!DOCTYPE" not in r.content[:100]:
                    with open(FONT_FILE, "wb") as f:
                        f.write(r.content)
                    print(f"[INFO] Font downloaded from {url}")
                    break
            except Exception as e:
                print(f"[WARN] Failed to download from {url}: {e}")
        else:
            print("[ERROR] Could not download font.")
            with open(FONT_FILE, "w") as f:
                f.write("")
            return

    if os.path.exists(FONT_FILE) and os.path.getsize(FONT_FILE) > 0:
        try:
            pdfmetrics.registerFont(TTFont(FONT_NAME, FONT_FILE))
            print("[INFO] Font registered.")
        except Exception as e:
            print(f"[WARNING] Font registration failed: {e}")
    else:
        print("[WARNING] Font file missing.")

ensure_font()

def load_pdf_style():
    style_file = PDF_STYLES_DIR / "style.json"
    default_style = {
        "primary_color": "#003366",
        "secondary_color": "#1a5276",
        "header_text": "Мой Калининград завтра",
        "footer_text": "~ документ сгенерирован автоматически ~",
        "logo_path": "logo.png",
        "header_image": "",
        "font_name": "DejaVuSans",
        "title_font_size": 14,
        "heading_font_size": 10,
        "normal_font_size": 8,
    }
    if style_file.exists():
        try:
            with open(style_file, "r", encoding="utf-8") as f:
                style = json.load(f)
                for key, value in default_style.items():
                    if key not in style:
                        style[key] = value
                return style
        except:
            return default_style
    return default_style

PDF_STYLE = load_pdf_style()
print("[INFO] PDF style loaded:", PDF_STYLE)

class FancyDocTemplate(BaseDocTemplate):
    def __init__(self, filename, **kwargs):
        BaseDocTemplate.__init__(self, filename, **kwargs)
        template = PageTemplate(
            id='fancy',
            frames=[Frame(0.8*cm, 0.8*cm, 18*cm, 24*cm, id='body')],
            onPage=self.onPage
        )
        self.addPageTemplates([template])

    def onPage(self, canvas, doc):
        canvas.saveState()
        canvas.setFillColor(colors.HexColor("#D7E5F4"))
        canvas.rect(0, 0, letter[0], letter[1], fill=1, stroke=0)
        canvas.restoreState()

class UserRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    format: str = Field("pdf", description="pdf, pptx, json")

class TemplateInfo(BaseModel):
    name: str
    request_text: str
    has_pdf: bool
    has_pptx: bool
    has_json: bool

def find_best_template(text: str) -> Optional[str]:
    text_lower = text.lower()
    if "школ" in text_lower or "детский сад" in text_lower or "больниц" in text_lower or "поликлиник" in text_lower or "спортплощадк" in text_lower:
        return "template_5"
    if "памятник" in text_lower or "мемориал" in text_lower or "монумент" in text_lower or "бюст" in text_lower:
        return "template_4"
    if "сквер" in text_lower or "парк" in text_lower or "озелен" in text_lower or "дерев" in text_lower or "цвет" in text_lower:
        return "template_3"
    if "освещ" in text_lower or "фонар" in text_lower or "свет" in text_lower or "светильник" in text_lower:
        return "template_1"
    if "дорог" in text_lower or "тротуар" in text_lower or "асфальт" in text_lower or "яма" in text_lower:
        return "template_2"
    return None

def extract_street(text: str) -> Optional[str]:
    patterns = [
        r'(?:на|по|в)\s+(?:улица|улице|проспект|проспекте|переулок|переулке|бульвар|бульваре|шоссе|площадь|площади|аллея|аллее|микрорайон|микрорайоне|поселок|деревня|город)\s+([А-Яа-яA-Za-z\s\-\.]+?)(?:,|\.|$)',
        r'(?:улица|улице|проспект|проспекте|переулок|переулке|бульвар|бульваре|шоссе|площадь|площади|аллея|аллее|микрорайон|микрорайоне|поселок|деревня|город)\s+([А-Яа-яA-Za-z\s\-\.]+?)(?:,|\.|$)',
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            street = match.group(1).strip()
            street = re.sub(r'\s+(?:нужна|нужен|требуется|просим|пожалуйста)$', '', street)
            return street
    return None

def extract_object(text: str, template_name: str) -> Optional[str]:
    obj = None
    if template_name == "template_5":
        patterns = [
            r'(?:школа|школы|школе|школу)\s+(?:№\s*|номер\s*)([0-9]+)',
            r'(?:детский сад|детсада|детсаду)\s+(?:№\s*|номер\s*)([0-9]+)',
            r'(?:больница|поликлиника|больницы|поликлиники)\s+(?:№\s*|номер\s*)([0-9]+)',
            r'(?:спортплощадка|спортзал|спорткомплекс)\s+([0-9]+)',
        ]
        for pat in patterns:
            m = re.search(pat, text, re.IGNORECASE)
            if m:
                obj = m.group(0).strip()
                obj = obj.replace("школу", "школа").replace("школе", "школа")
                obj = re.sub(r'\s+', ' ', obj).strip()
                break
        if not obj:
            m = re.search(r'(?:школа|детский сад|больница|поликлиника|спортплощадка)\s*', text, re.IGNORECASE)
            if m:
                obj = m.group(0).strip()
    elif template_name == "template_4":
        patterns = [
            r'(?:памятник|мемориал|монумент)\s+([А-Яа-я\s\-]+)',
            r'памятник\s+([А-Яа-я\s\-]+?)(?:,|\.|$)',
        ]
        for pat in patterns:
            m = re.search(pat, text, re.IGNORECASE)
            if m:
                obj = m.group(0).strip()
                break
    return obj

def get_template_files(template_name: str):
    template_dir = TEMPLATES_DIR / template_name
    if not template_dir.exists() or not template_dir.is_dir():
        return None
    pdf_files = list(template_dir.glob("*.pdf"))
    pptx_files = list(template_dir.glob("*.pptx"))
    json_files = list(template_dir.glob("*.json"))
    return {
        "dir": template_dir,
        "request": template_dir / "request.txt",
        "pdf": pdf_files[0] if pdf_files else None,
        "pptx": pptx_files[0] if pptx_files else None,
        "json": json_files[0] if json_files else None,
    }

def load_json_from_template(template_name: str) -> Optional[dict]:
    files = get_template_files(template_name)
    if files and files["json"] and files["json"].exists():
        with open(files["json"], "r", encoding="utf-8") as f:
            return json.load(f)
    return None

def replace_placeholders(project_data: dict, street: str, obj: str) -> dict:
    if street is None:
        street = "по вашему адресу"
    if obj is None:
        obj = "объекта"
    if not isinstance(project_data, dict):
        return project_data

    for key, value in project_data.items():
        if isinstance(value, str):
            project_data[key] = value.replace("{street}", street).replace("{object}", obj)
        elif isinstance(value, list):
            new_list = []
            for item in value:
                if isinstance(item, str):
                    new_list.append(item.replace("{street}", street).replace("{object}", obj))
                else:
                    new_list.append(item)
            project_data[key] = new_list
        elif isinstance(value, dict):
            project_data[key] = replace_placeholders(value, street, obj)
    return project_data

def generate_pdf_from_json(project_data: dict, user_text: str) -> io.BytesIO:
    try:
        print("[DEBUG] Final data for PDF:", json.dumps(project_data, ensure_ascii=False, indent=2))

        buffer = io.BytesIO()
        doc = FancyDocTemplate(
            buffer,
            pagesize=letter,
            leftMargin=0.4*cm,      # Уменьшено
            rightMargin=0.4*cm,     # Уменьшено
            topMargin=0.2*cm,       # Уменьшено
            bottomMargin=0.2*cm,    # Уменьшено
        )

        style = load_pdf_style()
        primary_color = colors.HexColor(style.get("primary_color", "#003366"))
        header_text = style.get("header_text", "Мой Калининград завтра")
        footer_text = style.get("footer_text", "~ документ сгенерирован автоматически ~")
        logo_path = PDF_STYLES_DIR / style.get("logo_path", "logo.png")
        font_name = style.get("font_name", FONT_NAME)
        
        # Уменьшаем размеры шрифтов
        title_font_size = style.get("title_font_size", 11)      # Было 14
        heading_font_size = style.get("heading_font_size", 8)   # Было 10
        normal_font_size = style.get("normal_font_size", 6)     # Было 8

        if font_name != FONT_NAME and font_name != "CustomFont":
            font_name = FONT_NAME

        styles = getSampleStyleSheet()

        # Стили с уменьшенными отступами
        normal_style = ParagraphStyle(
            'NormalStyle',
            parent=styles['Normal'],
            fontName=font_name,
            fontSize=normal_font_size,
            leading=normal_font_size+1,      # Уменьшено
            spaceAfter=0.5,                  # Уменьшено
        )
        title_style = ParagraphStyle(
            'TitleStyle',
            parent=styles['Title'],
            fontName=font_name,
            fontSize=title_font_size,
            textColor=primary_color,
            spaceAfter=2,                    # Уменьшено
            alignment=1,
        )
        heading_style = ParagraphStyle(
            'HeadingStyle',
            parent=styles['Heading2'],
            fontName=font_name,
            fontSize=heading_font_size,
            textColor=primary_color,
            spaceAfter=0.5,                  # Уменьшено
            spaceBefore=1,                   # Уменьшено
        )
        header_style = ParagraphStyle(
            'HeaderStyle',
            parent=styles['Normal'],
            fontName=font_name,
            fontSize=10,                     # Уменьшено
            textColor=primary_color,
            alignment=1,
            spaceAfter=0,
        )
        quote_style = ParagraphStyle(
            'QuoteStyle',
            parent=styles['Normal'],
            fontName=font_name,
            fontSize=normal_font_size-1,
            leftIndent=4,                    # Уменьшено
            rightIndent=4,                   # Уменьшено
            spaceAfter=0.5,                  # Уменьшено
        )
        footer_style = ParagraphStyle(
            'FooterStyle',
            parent=styles['Normal'],
            fontName=font_name,
            fontSize=5,                      # Уменьшено
            textColor=colors.gray,
            alignment=1,
            spaceAfter=0,
        )

        logo_image = None
        if logo_path and logo_path.is_file() and logo_path.exists():
            try:
                logo_abs = str(logo_path.resolve())
                logo_image = Image(logo_abs, width=1.5*cm, height=1.5*cm)  # Уменьшено
            except Exception as e:
                print(f"[WARN] Could not load logo: {e}")
                logo_image = None

        story = []

        # Уменьшенная линия
        top_line = Table([['']], colWidths=[17*cm], rowHeights=[0.08*cm])  # Уменьшено
        top_line.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), primary_color),
            ('TOPPADDING', (0,0), (-1,-1), 0),
            ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ]))
        story.append(top_line)
        story.append(Spacer(1, 0.03*cm))  # Уменьшено

        if logo_image:
            header_data = [[logo_image, Paragraph(header_text, header_style)]]
            header_table = Table(header_data, colWidths=[2*cm, 15*cm])  # Уменьшено
            header_table.setStyle(TableStyle([
                ('ALIGN', (0,0), (0,0), 'CENTER'),
                ('ALIGN', (1,0), (1,0), 'CENTER'),
                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                ('BOTTOMPADDING', (0,0), (-1,-1), 0),
                ('TOPPADDING', (0,0), (-1,-1), 0),
            ]))
            story.append(header_table)
        else:
            story.append(Paragraph(header_text, header_style))

        story.append(Spacer(1, 0.03*cm))  # Уменьшено
        story.append(Paragraph(f"Дата: {time.strftime('%d.%m.%Y')}", header_style))
        story.append(Spacer(1, 0.03*cm))  # Уменьшено

        line = Table([['']], colWidths=[17*cm])
        line.setStyle(TableStyle([
            ('LINEABOVE', (0,0), (-1,-1), 0.5, primary_color),
            ('TOPPADDING', (0,0), (-1,-1), 0),
            ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ]))
        story.append(line)
        story.append(Spacer(1, 0.03*cm))  # Уменьшено

        inner_story = []

        title = project_data.get("title", "Без названия")
        inner_story.append(Paragraph(title, title_style))
        inner_story.append(Spacer(1, 0.03*cm))  # Уменьшено

        inner_story.append(Paragraph("Текст обращения", heading_style))
        inner_story.append(Spacer(1, 0.02*cm))  # Уменьшено
        inner_story.append(Paragraph(user_text, quote_style))
        inner_story.append(Spacer(1, 0.03*cm))  # Уменьшено

        inner_story.append(Paragraph("Описание проекта", heading_style))
        inner_story.append(Spacer(1, 0.02*cm))  # Уменьшено
        inner_story.append(Paragraph(project_data.get("description", ""), normal_style))
        inner_story.append(Spacer(1, 0.03*cm))  # Уменьшено

        inner_story.append(Paragraph("Визуализация", heading_style))
        inner_story.append(Spacer(1, 0.02*cm))  # Уменьшено
        inner_story.append(Paragraph(project_data.get("visualization", ""), normal_style))
        inner_story.append(Spacer(1, 0.03*cm))  # Уменьшено

        inner_story.append(Paragraph("Смета расходов (примерная)", heading_style))
        inner_story.append(Spacer(1, 0.02*cm))  # Уменьшено
        budget_text = project_data.get("budget", "")
        items = [i.strip() for i in budget_text.split(',') if i.strip()]
        if items:
            data = [[Paragraph(item, normal_style)] for item in items]
            budget_table = Table(data, colWidths=[15*cm])
            budget_table.setStyle(TableStyle([
                ('GRID', (0,0), (-1,-1), 0.5, colors.grey),
                ('BACKGROUND', (0,0), (-1,-1), colors.whitesmoke),
                ('PADDING', (0,0), (-1,-1), 1),
                ('ROWBACKGROUNDS', (0,0), (-1,-1), [colors.whitesmoke, colors.lightgrey]),
                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ]))
            inner_story.append(budget_table)
        else:
            inner_story.append(Paragraph(budget_text, normal_style))
        inner_story.append(Spacer(1, 0.03*cm))  # Уменьшено

        inner_story.append(Paragraph("Необходимые роли и участники", heading_style))
        inner_story.append(Spacer(1, 0.02*cm))  # Уменьшено
        roles = project_data.get("roles", [])
        if roles:
            bullet_roles = ListFlowable(
                [ListItem(Paragraph(role, normal_style)) for role in roles],
                bulletType='bullet',
                bulletFontSize=6,
            )
            inner_story.append(bullet_roles)
        else:
            inner_story.append(Paragraph("Не указаны", normal_style))
        inner_story.append(Spacer(1, 0.03*cm))  # Уменьшено

        inner_story.append(Paragraph("Рекомендации по продвижению", heading_style))
        inner_story.append(Spacer(1, 0.02*cm))  # Уменьшено
        recs = project_data.get("recommendations", [])
        if recs:
            bullet_recs = ListFlowable(
                [ListItem(Paragraph(rec, normal_style)) for rec in recs],
                bulletType='bullet',
                bulletFontSize=6,
            )
            inner_story.append(bullet_recs)
        else:
            inner_story.append(Paragraph("Не указаны", normal_style))
        inner_story.append(Spacer(1, 0.03*cm))  # Уменьшено

        inner_story.append(Paragraph(footer_text, footer_style))

        # Уменьшаем отступы в таблице контента
        table_data = [[item] for item in inner_story]
        content_table = Table(table_data, colWidths=[17*cm])
        content_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F0F4F8")),
            ('BOX', (0,0), (-1,-1), 0.5, colors.grey),
            ('PADDING', (0,0), (-1,-1), 0.5),  # Уменьшено
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ]))

        story.append(KeepTogether(content_table))

        doc.build(story)
        buffer.seek(0)
        return buffer

    except Exception as e:
        print(f"[ERROR] PDF generation failed: {e}")
        import traceback
        traceback.print_exc()
        error_buffer = io.BytesIO()
        from reportlab.pdfgen import canvas
        c = canvas.Canvas(error_buffer, pagesize=letter)
        c.drawString(100, 750, "Ошибка генерации PDF")
        c.drawString(100, 730, str(e))
        c.save()
        error_buffer.seek(0)
        return error_buffer

# ---------- ОСТАЛЬНЫЕ ЭНДПОИНТЫ ----------
@app.get("/health")
async def health_check():
    return {"status": "ok"}

@app.get("/")
async def redirect_to_docs():
    return RedirectResponse(url="/docs")

@app.get("/templates")
async def list_templates():
    result = []
    for template_dir in TEMPLATES_DIR.iterdir():
        if not template_dir.is_dir():
            continue
        files = get_template_files(template_dir.name)
        if files:
            result.append(TemplateInfo(
                name=template_dir.name,
                request_text=files["request"].read_text(encoding="utf-8").strip() if files["request"].exists() else "",
                has_pdf=files["pdf"] is not None,
                has_pptx=files["pptx"] is not None,
                has_json=files["json"] is not None,
            ))
    return result

@app.post("/templates")
async def create_template(
    name: str = Form(...),
    request_text: Optional[str] = Form(None),
    pdf_file: Optional[UploadFile] = File(None),
    pptx_file: Optional[UploadFile] = File(None),
    json_file: Optional[UploadFile] = File(None),
):
    template_dir = TEMPLATES_DIR / name
    if template_dir.exists():
        raise HTTPException(status_code=400, detail="Шаблон с таким именем уже существует")
    template_dir.mkdir(parents=True)
    if request_text is not None:
        (template_dir / "request.txt").write_text(request_text, encoding="utf-8")

    if pdf_file:
        content = await pdf_file.read()
        (template_dir / "project.pdf").write_bytes(content)
    if pptx_file:
        content = await pptx_file.read()
        (template_dir / "project.pptx").write_bytes(content)
    if json_file:
        content = await json_file.read()
        (template_dir / "project.json").write_bytes(content)

    return {"status": "ok", "name": name}

@app.put("/templates/{name}")
async def update_template(
    name: str,
    request_text: Optional[str] = Form(None),
    pdf_file: Optional[UploadFile] = File(None),
    pptx_file: Optional[UploadFile] = File(None),
    json_file: Optional[UploadFile] = File(None),
):
    files = get_template_files(name)
    if not files:
        raise HTTPException(status_code=404, detail="Шаблон не найден")

    if request_text is not None:
        files["request"].write_text(request_text, encoding="utf-8")
    if pdf_file:
        content = await pdf_file.read()
        (files["dir"] / "project.pdf").write_bytes(content)
    if pptx_file:
        content = await pptx_file.read()
        (files["dir"] / "project.pptx").write_bytes(content)
    if json_file:
        content = await json_file.read()
        (files["dir"] / "project.json").write_bytes(content)

    return {"status": "ok", "name": name}

@app.delete("/templates/{name}")
async def delete_template(name: str):
    template_dir = TEMPLATES_DIR / name
    if not template_dir.exists():
        raise HTTPException(status_code=404, detail="Шаблон не найден")
    shutil.rmtree(template_dir)
    return {"status": "ok", "name": name}

@app.post("/transform")
async def transform_request(user_request: UserRequest):
    text = user_request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Текст запроса не может быть пустым")

    fmt = user_request.format.lower()
    if fmt not in ["pdf", "pptx", "json"]:
        raise HTTPException(status_code=400, detail="Неверный формат. Допустимы: pdf, pptx, json")

    template_name = find_best_template(text)
    print(f"[DEBUG] Chosen template: {template_name}")

    street = extract_street(text)
    obj = extract_object(text, template_name) if template_name else None
    print(f"[DEBUG] Street: {street}, Object: {obj}")

    project_data = None
    if template_name:
        project_data = load_json_from_template(template_name)

    if not project_data:
        universal_json = TEMPLATES_DIR / UNIVERSAL_TEMPLATE_NAME / "project.json"
        if universal_json.exists():
            try:
                with open(universal_json, "r", encoding="utf-8") as f:
                    project_data = json.load(f)
            except:
                project_data = None

    if project_data:
        print("[DEBUG] Before replacement:", json.dumps(project_data, ensure_ascii=False, indent=2))
        project_data = replace_placeholders(project_data, street, obj)
        print("[DEBUG] After replacement:", json.dumps(project_data, ensure_ascii=False, indent=2))

    if fmt == "pdf":
        if project_data:
            pdf_bytes = generate_pdf_from_json(project_data, text)
        else:
            pdf_bytes = generate_pdf_from_text(text)
        if pdf_bytes is None:
            raise HTTPException(status_code=500, detail="Не удалось сгенерировать PDF")
        return StreamingResponse(
            pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=project.pdf"}
        )

    if template_name:
        files = get_template_files(template_name)
        if files:
            if fmt == "pptx" and files["pptx"] and files["pptx"].exists():
                return FileResponse(
                    files["pptx"],
                    media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
                    filename=f"{template_name}.pptx"
                )
            elif fmt == "json" and files["json"] and files["json"].exists():
                return FileResponse(
                    files["json"],
                    media_type="application/json",
                    filename=f"{template_name}.json"
                )

    raise HTTPException(
        status_code=404,
        detail="Для этого запроса нет подходящего шаблона или файла. Попробуйте формат PDF."
    )

def generate_pdf_from_text(text: str) -> io.BytesIO:
    buffer = io.BytesIO()
    doc = FancyDocTemplate(buffer, pagesize=letter, leftMargin=0.6*cm, rightMargin=0.6*cm,
                           topMargin=0.3*cm, bottomMargin=0.3*cm)
    styles = getSampleStyleSheet()
    normal_style = ParagraphStyle('NormalStyle', parent=styles['Normal'], fontName=FONT_NAME, fontSize=8)
    title_style = ParagraphStyle('TitleStyle', parent=styles['Title'], fontName=FONT_NAME, fontSize=14,
                                 textColor=colors.darkblue, alignment=1, spaceAfter=4)
    story = []
    story.append(Paragraph("АДМИНИСТРАЦИЯ ГОРОДА КАЛИНИНГРАДА", normal_style))
    story.append(Spacer(1, 2))
    story.append(Paragraph("Проект по обращению гражданина", title_style))
    story.append(Spacer(1, 2))
    story.append(Paragraph(f"Дата: {time.strftime('%d.%m.%Y')}", normal_style))
    story.append(Spacer(1, 2))
    story.append(Paragraph("Текст обращения:", normal_style))
    story.append(Spacer(1, 1))
    story.append(Paragraph(text, normal_style))
    doc.build(story)
    buffer.seek(0)
    return buffer

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)