#!/usr/bin/env python3
"""Rebuild the one-page English tabletop guide using the bundled fonts and logo.

Run from any directory: python build_tabletop_guide_en.py
Requirements are the same as render_cards.py: reportlab and PyMuPDF.
"""
from __future__ import annotations

import io
from pathlib import Path

import fitz
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

HERE = Path(__file__).resolve().parent
OUTPUT = HERE / 'pdf/Game_of_Graphs_tabletop_guide_EN.pdf'
INK = colors.HexColor('#17362B')
MUTED = colors.HexColor('#52685B')
LINE = colors.HexColor('#CCD9CF')


def build(output: Path = OUTPUT) -> Path:
    pdfmetrics.registerFont(TTFont('GraphGuide', str(HERE / 'fonts/DejaVuSans.ttf')))
    pdfmetrics.registerFont(TTFont('GraphGuideBold', str(HERE / 'fonts/DejaVuSans-Bold.ttf')))
    pdfmetrics.registerFontFamily('GraphGuide', normal='GraphGuide', bold='GraphGuideBold',
                                 italic='GraphGuide', boldItalic='GraphGuideBold')
    w, h = A4
    margin = 15 * mm
    width = w - 2 * margin
    stream = io.BytesIO()
    c = canvas.Canvas(stream, pagesize=A4, pageCompression=1, invariant=1)
    c.setTitle('Game of Graphs - How to play at a table')
    c.setAuthor('Paweł Dłotko')
    c.setSubject('English rules, equipment and printing instructions for the 60-card deck')

    def paragraph(text, top, size=10, leading=14, bold=False, color=INK):
        style = ParagraphStyle('guide', fontName='GraphGuideBold' if bold else 'GraphGuide',
                               fontSize=size, leading=leading, textColor=color)
        p = Paragraph(text, style)
        _, height = p.wrap(width, h)
        p.drawOn(c, margin, h-top-height)
        return top+height

    # The original vector logo is placed into the reserved header after rendering.
    c.setFillColor(INK)
    c.setFont('GraphGuideBold', 14)
    c.drawString(111*mm, h-24*mm, 'PLAY AT A TABLE')
    c.setFont('GraphGuide', 9.5)
    c.setFillColor(MUTED)
    c.drawString(111*mm, h-31*mm, 'English instructions')
    c.drawString(111*mm, h-37*mm, '60 cards / 61 solutions')
    c.setStrokeColor(LINE)
    c.setLineWidth(.7)
    c.line(margin, h-49*mm, w-margin, h-49*mm)

    top = 55*mm
    top = paragraph('Build a connected graph that matches every number on your card.',
                    top, size=11, leading=15, bold=True) + 10
    sections = [
        ('1. Prepare',
         'For each team: a challenge card, up to <b>nine vertex markers</b> and '
         '<b>nine sticks or pieces of string</b>, plus paper for counting. '
         'Edges may have different physical lengths.'),
        ('2. Build your graph',
         'Use exactly the stated numbers of vertices and edges. Make one connected, '
         'undirected graph with at least one cycle. Join distinct vertices, with at most '
         'one edge per pair. Crossing edge pieces does not create a vertex.'),
        ('3. Count open trails',
         'A trail never repeats an edge; <b>vertices may be revisited</b>. '
         'The two endpoints must be different. Its length is the number of edges used. '
         'Count a trail and its reverse once; count different trails between the same '
         'endpoints separately. The card starts at length 2: the number of length-1 '
         'trails is simply the number of edges.'),
        ('4. Count simple cycles',
         'A simple cycle returns to its first vertex and repeats no other vertex. '
         'Count it once, regardless of starting point or direction. '
         'Count these cycles separately from the open trails.'),
        ('5. Check the answer',
         'Compare all your counts with the card. Turn it over to see the included '
         'non-isomorphic solutions. Moving vertices without changing their connections '
         'does not produce a new solution. The Polish and English decks have the same '
         'tasks, numbers and answers.'),
    ]
    for heading, body in sections:
        top = paragraph(heading, top, size=10.4, leading=14, bold=True) + 3
        top = paragraph(body, top, size=9.6, leading=13.4) + 9

    top += 2
    c.setStrokeColor(LINE)
    c.line(margin, h-top, w-margin, h-top)
    top += 9
    top = paragraph('Print and cut', top, size=10.4, leading=14, bold=True) + 3
    top = paragraph('The deck has <b>30 A4 pages on 15 double-sided sheets</b>. '
                    'Select <b>portrait, 100% / actual size, long-edge flip</b>. '
                    'Test pages 1-2 first and match the card numbers on both sides. '
                    'Cut along the frame and dividing lines: four 90 × 133.5 mm cards '
                    'per sheet, with 15 mm outer margins.', top, size=9.6, leading=13.4)
    if top > h-30*mm:
        raise ValueError(f'Guide text reaches too far down the page: {top/mm:.1f} mm')
    c.setFont('GraphGuide', 8)
    c.setFillColor(MUTED)
    c.drawString(margin, 18*mm, 'Cards and materials: dioscuri-tda.org/Game_of_Graphs.html#tabletop')
    c.linkURL('https://dioscuri-tda.org/Game_of_Graphs.html#tabletop',
              (margin, 16*mm, w-margin, 22*mm), relative=0)
    c.drawString(margin, 12*mm, '© Paweł Dłotko')
    c.drawRightString(w-margin, 12*mm, 'Game of Graphs / EN')
    c.showPage()
    c.save()

    doc = fitz.open(stream=stream.getvalue(), filetype='pdf')
    with fitz.open(HERE / 'assets/logo.pdf') as logo:
        doc[0].show_pdf_page(fitz.Rect(15*mm, 12*mm, 90*mm, 45*mm), logo, 0)
    output.parent.mkdir(parents=True, exist_ok=True)
    doc.save(output, garbage=4, deflate=True)
    doc.close()
    return output


if __name__ == '__main__':
    print(build())
