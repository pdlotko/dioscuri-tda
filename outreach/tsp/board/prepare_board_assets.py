#!/usr/bin/env python3
"""Align the editable source to the reference PDF and make four 1:1 A4 tiles.

Run from any directory. Requires PyMuPDF and ReportLab; ODG work uses stdlib.
The original PDF is the calibration reference and is never rescaled/overwritten.
"""
from pathlib import Path
from io import BytesIO
import json
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile, ZIP_DEFLATED

import fitz
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

HERE=Path(__file__).resolve().parent
SHARED=HERE.parents[1]/'shared'
MM=72/25.4
NS={'svg':'urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0',
    'fo':'urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0',
    'style':'urn:oasis:names:tc:opendocument:xmlns:style:1.0',
    'manifest':'urn:oasis:names:tc:opendocument:xmlns:manifest:1.0'}


def mm(value):
    m=re.fullmatch(r'([-+0-9.]+)(cm|mm|pt|in)',value)
    if not m:raise ValueError('Unsupported dimension: '+value)
    return float(m[1])*{'cm':10,'mm':1,'pt':25.4/72,'in':25.4}[m[2]]


def align_odg(geometry):
    original=geometry['sourceOdgBitmapFrameMm'];target=geometry['referenceBitmapFrameMm']
    scale=target['width']/original['width']
    with ZipFile(HERE/'source/tsp_setup_pl.odg') as source:
        blobs={name:source.read(name) for name in source.namelist() if not name.startswith('Thumbnails/')}
    for name in ['content.xml','styles.xml']:
        root=ET.fromstring(blobs[name])
        for el in root.iter():
            if name=='content.xml':
                for attr in ['x','x1','x2','y','y1','y2','width','height']:
                    key='{'+NS['svg']+'}'+attr
                    if key not in el.attrib:continue
                    value=mm(el.attrib[key])
                    if attr in ['x','x1','x2']:value=target['x']+(value-original['x'])*scale
                    elif attr in ['y','y1','y2']:value=target['y']+(value-original['y'])*scale
                    else:value*=scale
                    el.attrib[key]=f'{value:.8f}mm'
            for key in ['{'+NS['fo']+'}font-size','{'+NS['style']+'}font-size-asian','{'+NS['style']+'}font-size-complex']:
                if key in el.attrib and not el.attrib[key].endswith('%'):
                    el.attrib[key]=f'{mm(el.attrib[key])*scale*MM:.6f}pt'
            if el.text:el.text=el.text.replace('Łódż','Łódź')
            if el.tail:el.tail=el.tail.replace('Łódż','Łódź')
        blobs[name]=ET.tostring(root,encoding='utf-8',xml_declaration=True)
    manifest=ET.fromstring(blobs['META-INF/manifest.xml'])
    for el in list(manifest):
        if el.get('{'+NS['manifest']+'}full-path','').startswith('Thumbnails/'):
            manifest.remove(el)
    blobs['META-INF/manifest.xml']=ET.tostring(manifest,encoding='utf-8',xml_declaration=True)
    output=HERE/'TSP_mapa_Polski_320mm.odg'
    with ZipFile(output,'w',compression=ZIP_DEFLATED) as z:
        z.writestr('mimetype',blobs.pop('mimetype'),compress_type=0)
        for name,value in blobs.items():z.writestr(name,value)
    return output


def make_tiles():
    for name,file in [('BoardRegular','DejaVuSans.ttf'),('BoardBold','DejaVuSans-Bold.ttf')]:
        pdfmetrics.registerFont(TTFont(name,str(SHARED/'print_fonts'/file)))
    source=fitz.open(HERE/'TSP_mapa_Polski_320mm.pdf')
    assert len(source)==1 and abs(source[0].rect.width/MM-320)<.02 and abs(source[0].rect.height/MM-320)<.02
    result=fitz.open()
    labels=[('A1','górny lewy / upper left',0,0),('A2','górny prawy / upper right',155,0),('B1','dolny lewy / lower left',0,155),('B2','dolny prawy / lower right',155,155)]
    for code,label,x,y in labels:
        page=result.new_page(width=210*MM,height=297*MM)
        tile=fitz.Rect(22.5*MM,35*MM,187.5*MM,200*MM)
        clip=fitz.Rect(x*MM,y*MM,(x+165)*MM,(y+165)*MM)
        page.show_pdf_page(tile,source,0,clip=clip,keep_proportion=True)
        buf=BytesIO();c=canvas.Canvas(buf,pagesize=(210*MM,297*MM),invariant=1)
        def txt(xx,yy,s,size=10,bold=False):
            c.setFont('BoardBold' if bold else 'BoardRegular',size);c.drawString(xx*MM,(297-yy)*MM,s)
        txt(20,14,'TSP - wzornik kołków / peg-board template',12,True)
        txt(20,22,f'{code}  |  {label}',10)
        txt(20,29,'Druk 100% / Actual size  |  A4  |  1:1',9,True)
        c.setLineWidth(.2*MM);c.setStrokeColorRGB(.3,.3,.3)
        c.rect(22.5*MM,(297-200)*MM,165*MM,165*MM,fill=0,stroke=1)
        txt(20,211,'Układ / Layout:  A1  A2  (góra/top)  |  B1  B2  (dół/bottom)',8.5)
        txt(20,218,'Zakładka 10 mm: nałóż wspólne fragmenty mapy; bez odstępu.',8.5)
        txt(20,225,'Overlap 10 mm: align matching map details; leave no gap.',8.5)
        txt(20,235,'Po złożeniu / Assembled size: 320 x 320 mm',9,True)
        txt(20,244,'Przytnij marginesy; linie ramki nie wyznaczają kołków.',8.5)
        txt(20,251,'Trim margins; the frame lines are not peg positions.',8.5)
        c.setStrokeColorRGB(0,0,0);c.setLineWidth(.3*MM)
        c.line(20*MM,30*MM,120*MM,30*MM)
        c.line(20*MM,28*MM,20*MM,32*MM);c.line(120*MM,28*MM,120*MM,32*MM)
        txt(20,276,'Kontrola skali / Scale check: 100 mm = 10 cm',9,True)
        c.showPage();c.save();overlay=fitz.open(stream=buf.getvalue(),filetype='pdf')
        page.show_pdf_page(page.rect,overlay,0)
    result.set_metadata({'title':'TSP - mapa Polski 320 mm na 4 arkuszach A4','author':'Paweł Dłotko','subject':'Print actual size; 10 mm overlap; 100 mm calibration bar'})
    output=HERE/'TSP_mapa_Polski_4xA4_1do1.pdf';result.save(output,garbage=4,deflate=True)
    return output


def main():
    geometry=json.loads((HERE/'TSP_mapa_geometria.json').read_text(encoding='utf-8'))
    print(align_odg(geometry));print(make_tiles())


if __name__=='__main__':main()
