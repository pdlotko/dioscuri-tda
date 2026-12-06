#!/usr/bin/env python3
"""Build the bilingual peg-board preparation guide and reference-length table."""
from pathlib import Path
import json
import re
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether

HERE=Path(__file__).resolve().parent
SHARED=HERE.parents[1]/'shared'
MM=72/25.4
for name,file in [('PrepRegular','DejaVuSans.ttf'),('PrepBold','DejaVuSans-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name,str(SHARED/'print_fonts'/file)))
pdfmetrics.registerFontFamily('PrepRegular',normal='PrepRegular',bold='PrepBold',italic='PrepRegular',boldItalic='PrepBold')


def inline(value):
    value=re.sub(r'\[([^\]]+)\]\([^)]*\)',r'\1',value)
    value=value.replace('—','-').replace('–','-').replace('‑','-')
    value=escape(value)
    value=re.sub(r'\*\*(.*?)\*\*',r'<b>\1</b>',value)
    value=re.sub(r'`([^`]+)`',r'\1',value)
    return value


def build():
    data=json.loads((HERE.parent/'print/TSP_print.json').read_text(encoding='utf-8'))
    markdown=(HERE/'PRZYGOTOWANIE_PL_EN.md').read_text(encoding='utf-8')
    blocks=markdown.split('\n---\n')
    styles=getSampleStyleSheet()
    styles.add(ParagraphStyle('PrepBody',fontName='PrepRegular',fontSize=9.6,leading=12.8,spaceAfter=4,textColor=colors.HexColor('#20323E')))
    styles.add(ParagraphStyle('PrepTitle',fontName='PrepBold',fontSize=18,leading=23,spaceAfter=12,textColor=colors.HexColor('#006879'),keepWithNext=True))
    styles.add(ParagraphStyle('PrepHeading',fontName='PrepBold',fontSize=11.2,leading=15,spaceBefore=8,spaceAfter=5,textColor=colors.HexColor('#006879'),keepWithNext=True))
    styles.add(ParagraphStyle('PrepCell',fontName='PrepRegular',fontSize=8.2,leading=10.4))
    story=[]
    def para(s,kind='PrepBody'):return Paragraph(inline(s),styles[kind])
    def table_for(lang):
        heading='6. Długości geometryczne i miejsce na pomiary' if lang=='pl' else '6. Geometric lengths and space for measurements'
        story.append(PageBreak());story.append(para(heading,'PrepTitle'))
        note=('Dla wzornika PDF 320 x 320 mm drukowanego 1:1. Podane wartości są minimami sumy odległości między środkami miast. Nie są gotowymi długościami sznurków. Ostatnią kolumnę uzupełnij po próbach na kołkach.' if lang=='pl' else 'For the 320 x 320 mm PDF template printed at actual size. These values minimize the sum of centre-to-centre distances. They are not finished cord lengths. Complete the last column after trials with the actual pegs.')
        story.append(para(note));story.append(Spacer(1,5*MM))
        headers=['Karta','Start','Meta','Miasta','Geometria [cm]','Sznurek po próbie [cm]'] if lang=='pl' else ['Card','Start','Finish','Cities','Geometry [cm]','Tested cord length [cm]']
        rows=[[para('**'+v+'**','PrepCell') for v in headers]]
        for card in data['cards']:
            cm=f"{card['referenceRouteLengthCm']:.1f}"
            if lang=='pl':cm=cm.replace('.',',')
            values=[card['code'],card['start'],card['end'],str(len(card['cities'])),cm,'']
            rows.append([para(v,'PrepCell') for v in values])
        table=Table(rows,colWidths=[22*MM,30*MM,30*MM,17*MM,28*MM,40*MM],repeatRows=1,hAlign='LEFT')
        table.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#E7F1F2')),('GRID',(0,0),(-1,-1),.35,colors.HexColor('#B9C9CF')),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#F7F9FA')])]))
        story.append(table);story.append(Spacer(1,5*MM))
        text=('Współrzędne środków odczytano z dokładnością szacowaną na około ±0,3 mm. Zaokrąglenie tabeli do 0,1 cm nie oznacza dokładności fizycznego sznurka do 1 mm. Rodzaj kołków, mocowanie, napięcie i zapas sprawdź na gotowej desce.' if lang=='pl' else 'Point centres were recovered with an estimated coordinate uncertainty of about ±0.3 mm. Rounding the table to 0.1 cm does not imply 1 mm accuracy for a physical cord. Check peg geometry, attachments, tension and allowance on the finished board.')
        story.append(para(text))
        story.append(para('Dlaczego nie kopiujemy dawnych długości?' if lang=='pl' else 'Why not copy the old lengths?','PrepHeading'))
        text=('Dawne karty 01-04 podawały 94, 81, 63,5 i 80,5; przy 63,5 brakowało jednostki. Nowe minima wzornika to odpowiednio 89,6, 82,1, 64,5 i 75,3 cm. Te różnice nie wyznaczają jednej skali ani wspólnego zapasu. Dodatkowo stary plik ODG miał sam rysunek mapy około 4% większy niż PDF/SVG, mimo tej samej strony 320 mm. W tej paczce ODG mapy wyrównano do PDF.' if lang=='pl' else 'The old cards 01-04 stated 94, 81, 63.5 and 80.5; the unit was omitted beside 63.5. The template minima are now 89.6, 82.1, 64.5 and 75.3 cm. These differences do not define one scale or a common allowance. The old ODG also had map artwork about 4% larger than the PDF/SVG despite the same 320 mm page. The map ODG in this package has been aligned with the PDF.')
        story.append(para(text))
    for index,block in enumerate(blocks):
        if index:story.append(PageBreak())
        language='pl' if index==0 else 'en'
        paragraph=[]
        def flush():
            if paragraph:story.append(para(' '.join(paragraph)));paragraph.clear()
        for line in block.strip().splitlines():
            line=line.strip()
            if not line:flush();continue
            if line.startswith('# '):flush();story.append(para(line[2:],'PrepTitle'))
            elif line.startswith('## '):flush();story.append(para(line[3:],'PrepHeading'))
            elif line.startswith('### '):flush();story.append(para(line[4:],'PrepHeading'))
            elif re.match(r'^(?:- |\d+\. )',line):flush();story.append(para(line))
            else:paragraph.append(line)
        flush();table_for(language)
    output=HERE/'TSP_przygotowanie_PL_EN.pdf'
    doc=SimpleDocTemplate(str(output),pagesize=(210*MM,297*MM),leftMargin=20*MM,rightMargin=20*MM,topMargin=18*MM,bottomMargin=18*MM,title='TSP - przygotowanie fizycznego demonstratora / physical demonstrator guide',author='Paweł Dłotko')
    def footer(c,doc):
        c.setFont('PrepRegular',7);c.setFillColor(colors.HexColor('#526371'))
        c.drawString(20*MM,10*MM,'Dioscuri TDA  |  by Paweł Dłotko');c.drawRightString(190*MM,10*MM,str(doc.page))
    doc.build(story,onFirstPage=footer,onLaterPages=footer)
    return output


if __name__=='__main__':print(build())
