"""Render the demo's private attachments in one batch. Requires ReportLab."""
import base64
import io
import json
import sys

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas


def render(record):
    stream = io.BytesIO()
    page = Canvas(stream, pagesize=A4)
    page.setTitle("DEMO | " + record["title"] + " | " + record["tag"])

    def text(x, y, message, size=12, bold=False, color="#142e40"):
        page.setFillColor(HexColor(color))
        page.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        page.drawString(x, y, message)

    def rule(y):
        page.setStrokeColor(HexColor("#ccd9df"))
        page.line(44, y, 551, y)

    page.setFillColor(HexColor("#142e40"))
    page.rect(0, 730, 596, 112, fill=1, stroke=0)
    text(44, 791, "PRECISION   /   RESEARCH LABORATORIES", 11, True, "#87e1cc")
    text(44, 753, record["title"], 26, True, "#ffffff")
    text(44, 696, "FICTIONAL SAMPLE     /     FOR SOFTWARE DEMONSTRATION ONLY", 11, True, "#a13e19")
    rule(678)
    text(44, 641, record["name"], 20, True)
    text(44, 619, record["location"], 12)
    fields = [
        ("Asset tag", record["tag"]), ("Model", record["model"]),
        ("Serial number", record["serial"]), ("Reference", record["reference"]),
        ("Record date", record["date"]), ("Provider", record["provider"]),
    ] + record["extra"]
    for i, (label, value) in enumerate(fields):
        y = 570 - i * 40
        text(44, y, label, 11, False, "#486273")
        text(213, y, value, 12, True)
        rule(y - 12)
    text(44, 216, "RECORD NOTES", 10, True, "#167369")
    for i, line in enumerate(simpleSplit(record["note"], "Helvetica", 12, 505)):
        text(44, 190 - 18 * i, line)
    rule(92)
    text(44, 68, "DEMO ONLY   /   No accreditation, proof of calibration or payment is implied.", 11, True)
    text(44, 48, "Chandigarh, India     /     AssetLane sample workspace", 10, False, "#486273")
    page.save()
    return base64.b64encode(stream.getvalue()).decode()


json.dump([render(record) for record in json.load(sys.stdin)], sys.stdout)
