#!/usr/bin/env python3
"""Render numbered TSP/MST duplex cards as native ODG and PDF, in PL and EN.

Run from the repository root:
    python outreach/tools/render_tabletop_cards.py --game tsp
    python outreach/tools/render_tabletop_cards.py --game mst
Requirements: reportlab. Bundled DejaVu fonts retain their accompanying licence.
All geometry is in millimetres, measured from the top left of an A4 page.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import re
import sys

from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

ROOT = Path(__file__).resolve().parents[2]
SHARED = ROOT / 'outreach' / 'shared'
sys.path.insert(0, str(SHARED))
from odg_writer import write_odg

FONT = 'DejaVu Sans'
for name, filename in [('PrintRegular', 'DejaVuSans.ttf'), ('PrintBold', 'DejaVuSans-Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(SHARED / 'print_fonts' / filename)))

MM = 72 / 25.4
INK = '#182B38'
MUTED = '#526371'
LINE = '#C5CED3'
TEAL = '#006879'
BLUE = '#283F78'
PAPER = '#F2F6F7'
WHITE = '#FFFFFF'
PAGE_W, PAGE_H = 210, 297
CARD_W, CARD_H = 180, 133.5


def rect(p, x, y, w, h, fill=None, stroke=None, width=.25):
    p.append(dict(type='rect', x=x, y=y, w=w, h=h, fill=fill, stroke=stroke, width=width))


def line(p, x1, y1, x2, y2, stroke=INK, width=.3):
    p.append(dict(type='line', x1=x1, y1=y1, x2=x2, y2=y2, stroke=stroke, width=width))


def ellipse(p, x, y, w, h, fill=WHITE, stroke=INK, width=.3):
    p.append(dict(type='ellipse', x=x, y=y, w=w, h=h, fill=fill, stroke=stroke, width=width))


def text(p, x, y, w, value, size=10, color=INK, bold=False, align='left', h=None):
    value = str(value)
    if h is None:
        h = max(4, size / MM * 1.35) * max(1, len(value.splitlines()))
    p.append(dict(type='text', x=x, y=y, w=w, h=h, text=value, font_size=size,
                  color=color, bold=bold, align=align, font=FONT))


def text_width(value, size=10, bold=False):
    return pdfmetrics.stringWidth(str(value), 'PrintBold' if bold else 'PrintRegular', size) / MM


def wrap(value, width, size=10, bold=False):
    lines, current = [], ''
    for word in str(value).split():
        candidate = (current + ' ' + word).strip()
        if current and text_width(candidate, size, bold) > width:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    return lines


def paragraph(p, x, y, w, value, size=10, color=INK, bold=False, leading=None):
    leading = leading or size / MM * 1.35
    for item in wrap(value, w, size, bold):
        text(p, x, y, w, item, size, color, bold, h=leading)
        y += leading
    return y


def header(p, x, y, card, game, lang, back):
    accent = TEAL if game == 'tsp' else BLUE
    rect(p, x, y, CARD_W, CARD_H, WHITE, '#687780', .25)
    rect(p, x+.2, y+.2, CARD_W-.4, 17.8, PAPER)
    rect(p, x+.2, y+.2, 2.2, 17.8, accent)
    title = ('TSP  /  PODRÓŻ PO MIASTACH' if lang == 'pl' else 'TSP  /  VISIT THE CITIES') if game == 'tsp' else ('MST  /  NAJTAŃSZA SIEĆ' if lang == 'pl' else 'MST  /  MINIMUM-COST NETWORK')
    text(p, x+8, y+3, 125, title, 10.3, accent, True)
    sub = ('TRASA PRZYKŁADOWA' if lang == 'pl' else 'EXAMPLE ROUTE') if game == 'tsp' and back else ('ODPOWIEDŹ' if lang == 'pl' else 'ANSWER') if back else ('ZADANIE' if lang == 'pl' else 'CHALLENGE')
    text(p, x+8, y+10, 125, sub, 8, MUTED)
    text(p, x+132, y+4, 40, card['code'], 17, accent, True, 'right', 10)
    line(p, x+8, y+124, x+172, y+124, LINE, .2)
    footer = 'Dioscuri TDA  |  by Paweł Dłotko'
    text(p, x+8, y+126, 128, footer, 7, MUTED)
    text(p, x+140, y+126, 32, lang.upper(), 7, MUTED, align='right')


def tsp_front(p, x, y, card, lang):
    header(p, x, y, card, 'tsp', lang, False)
    text(p, x+8, y+23, 72, 'START', 8, MUTED, True)
    text(p, x+8, y+28, 72, card['start'], 16, TEAL, True)
    text(p, x+8, y+42, 72, 'META' if lang == 'pl' else 'FINISH', 8, MUTED, True)
    text(p, x+8, y+47, 72, card['end'], 16, TEAL, True)
    closed = card['start'] == card['end']
    kind = ('Trasa zamknięta - wróć do startu.' if closed else 'Trasa otwarta - zakończ na mecie.') if lang == 'pl' else ('Closed route - return to the start.' if closed else 'Open route - stop at the finish.')
    paragraph(p, x+8, y+61, 72, kind, 8.5, MUTED)
    rect(p, x+8, y+77, 73, 21, PAPER, LINE, .25)
    text(p, x+12, y+80, 65, 'Długość sznurka' if lang == 'pl' else 'Cord length', 9, INK, True)
    value = card.get('cordLengthCm')
    if value is None:
        line(p, x+12, y+94, x+62, y+94, MUTED, .25)
    else:
        label = f'{value:g}' if isinstance(value, (int, float)) else str(value)
        text(p, x+12, y+86.5, 50, label.replace('.', ',') if lang == 'pl' else label, 15, TEAL, True)
    text(p, x+65, y+88, 12, 'cm', 11, MUTED)
    line(p, x+87, y+23, x+87, y+98, LINE, .2)
    heading = f"ODWIEDŹ MIASTA ({len(card['cities'])})" if lang == 'pl' else f"VISIT THE CITIES ({len(card['cities'])})"
    text(p, x+94, y+23, 78, heading, 9.5, INK, True)
    for i, city in enumerate(card['cities']):
        text(p, x+94, y+31+i*4.25, 78, city, 10.4, INK, city in {card['start'], card['end']}, h=4.25)
    rules = ('Odwiedź każde wskazane miasto raz. W trasie zamkniętej wróć na końcu do startu. Połącz punkty sznurkiem i spróbuj zmieścić się w przygotowanej długości.' if lang == 'pl' else 'Visit each listed city once. For a closed route, return to the start at the end. Connect the points with the cord and try to stay within its prepared length.')
    paragraph(p, x+8, y+105, 164, rules, 9.2, INK, leading=4.4)


def outline_points(outline):
    # The canonical TSP catalogue uses only absolute M/L/Z commands.
    if re.search(r'[A-KN-Yac-z]', outline):
        raise ValueError('The printable map needs an M/L/Z polyline outline.')
    values = [float(v) for v in re.findall(r'[-+]?(?:\d*\.\d+|\d+)', outline)]
    if len(values) % 2:
        raise ValueError('Unpaired outline coordinate.')
    return list(zip(values[::2], values[1::2]))


def tsp_back(p, x, y, card, data, lang):
    header(p, x, y, card, 'tsp', lang, True)
    cities = {c['name']: c for c in data['geometry']['cities']}
    outline = outline_points(data['geometry']['outline'])
    minx, maxx = min(a for a, _ in outline), max(a for a, _ in outline)
    miny, maxy = min(b for _, b in outline), max(b for _, b in outline)
    scale = min(79/(maxx-minx), 74/(maxy-miny))
    ox = x+8+(79-(maxx-minx)*scale)/2
    oy = y+26+(74-(maxy-miny)*scale)/2
    def pos(a, b): return (ox+(a-minx)*scale, oy+(b-miny)*scale)
    p.append(dict(type='polyline', points=[pos(a, b) for a, b in outline], stroke=LINE, width=.3, fill=PAPER, closed=True))
    route = card['referenceRoute']
    for a, b in zip(route, route[1:]):
        ax, ay = pos(cities[a]['x'], cities[a]['y'])
        bx, by = pos(cities[b]['x'], cities[b]['y'])
        line(p, ax, ay, bx, by, TEAL, .65)
    for city in cities.values():
        if city['name'] not in card['cities']:
            cx, cy = pos(city['x'], city['y'])
            ellipse(p, cx-.7, cy-.7, 1.4, 1.4, '#B9C4CA', None)
    visited = set()
    for i, name in enumerate(route):
        if name in visited: continue
        visited.add(name)
        cx, cy = pos(cities[name]['x'], cities[name]['y'])
        ellipse(p, cx-2.1, cy-2.1, 4.2, 4.2, TEAL if i == 0 else WHITE, TEAL, .35)
        text(p, cx-2, cy-1.6, 4, str(i), 6.7, WHITE if i == 0 else TEAL, True, 'center', 4)
    text(p, x+8, y+101, 79, 'Schemat połączeń' if lang == 'pl' else 'Route diagram', 8, MUTED, align='center')
    text(p, x+96, y+23, 76, 'KOLEJNOŚĆ ODWIEDZANIA' if lang == 'pl' else 'VISIT ORDER', 9, INK, True)
    for i, city in enumerate(route):
        text(p, x+96, y+30+i*4.25, 8, str(i), 8.7, TEAL, True, 'right', 4.25)
        text(p, x+107, y+30+i*4.25, 65, city, 9.6, INK, i in {0, len(route)-1}, h=4.25)
    if data.get('referenceRouteModel') == 'print-template-320mm-centres':
        cm=f"{card['referenceRouteLengthCm']:.1f}"
        note=(f'Dla wzornika 320 x 320 mm: ok. {cm.replace(".", ",")} cm między środkami punktów. Długość sznurka ustal po próbie na kołkach, z wybranym mocowaniem i zapasem.' if lang=='pl' else f'For the 320 x 320 mm template: approx. {cm} cm between point centres. Set the cord length after testing on the pegs, with the chosen attachments and allowance.')
    else:
        note = ('Trasa obliczona dla schematu z gry. Długość sznurka i zapas ustalamy po pomiarze na fizycznej planszy. Inne położenia miast mogą zmienić najlepszą kolejność.' if lang == 'pl' else 'Route computed for the game diagram. Set cord length and slack by measuring the physical board. Different city positions may change the best visit order.')
    paragraph(p, x+8, y+110, 164, note, 8.2, MUTED, leading=3.9)


def boxes_intersect(a, b, pad=0):
    return not (a[0]+a[2]+pad <= b[0] or b[0]+b[2]+pad <= a[0] or a[1]+a[3]+pad <= b[1] or b[1]+b[3]+pad <= a[1])


def mst_graph(p, x, y, w, h, card, back):
    nodes = card['nodes']
    minx, maxx = min(n['x'] for n in nodes), max(n['x'] for n in nodes)
    miny, maxy = min(n['y'] for n in nodes), max(n['y'] for n in nodes)
    scale = min((w-10)/(maxx-minx or 1), (h-10)/(maxy-miny or 1))
    ox, oy = x+(w-(maxx-minx)*scale)/2, y+(h-(maxy-miny)*scale)/2
    xy = {n['id']:(ox+(n['x']-minx)*scale, oy+(n['y']-miny)*scale) for n in nodes}
    selected = set(card['solutionEdgeIndices']) if back else set()
    # Preserve the graph and its relative geometry; bold edges encode the answer.
    order = [i for i in range(len(card['edges'])) if i not in selected] + sorted(selected)
    for i in order:
        edge = card['edges'][i]
        ax, ay = xy[edge['u']]; bx, by = xy[edge['v']]
        line(p, ax, ay, bx, by, BLUE if i in selected else ('#AAB5BD' if back else '#657783'), .95 if i in selected else .28)
    occupied = [(a-3.7, b-3.7, 7.4, 7.4) for a, b in xy.values()]
    labels = []
    for i, edge in enumerate(card['edges']):
        ax, ay = xy[edge['u']]; bx, by = xy[edge['v']]
        dx, dy = bx-ax, by-ay
        d = math.hypot(dx, dy) or 1
        nx, ny = -dy/d, dx/d
        label = f"{edge['w']:g}"
        lw, lh = max(5.2, text_width(label, 9.1, True)+2), 4.7
        candidates = []
        for t in [.5,.42,.58,.34,.66,.25,.75]:
            for offset in [0,2.4,-2.4,4,-4]:
                cx, cy = ax+t*dx+offset*nx, ay+t*dy+offset*ny
                box=(cx-lw/2,cy-lh/2,lw,lh)
                penalty = sum(10000 for b in occupied if boxes_intersect(box,b,.6))
                penalty += sum(10000 for b in labels if boxes_intersect(box,b,.5))
                if box[0]<x or box[1]<y or box[0]+lw>x+w or box[1]+lh>y+h:penalty+=100000
                # Avoid covering other edges where possible.
                for j, other in enumerate(card['edges']):
                    if j == i: continue
                    a2,b2=xy[other['u']],xy[other['v']]
                    vx,vy=b2[0]-a2[0],b2[1]-a2[1]
                    tt=max(0,min(1,((cx-a2[0])*vx+(cy-a2[1])*vy)/(vx*vx+vy*vy or 1)))
                    distance=math.hypot(cx-(a2[0]+tt*vx),cy-(a2[1]+tt*vy))
                    if distance < 2.5:penalty += 10*(2.5-distance)
                penalty += abs(t-.5)*8+abs(offset)*.8
                candidates.append((penalty,box))
        _,box=min(candidates,key=lambda item:item[0]);labels.append(box)
        fill='#EDF0FA' if i in selected else WHITE
        rect(p,*box,fill,None)
        text(p,box[0],box[1]+.2,box[2],label,9.1,BLUE if i in selected else INK,True,'center',box[3])
    for node in nodes:
        cx,cy=xy[node['id']]
        ellipse(p,cx-3,cy-3,6,6,WHITE,INK,.4)
        text(p,cx-2.9,cy-2.05,5.8,node['id'],9.1,INK,True,'center',5)


def mst_face(p,x,y,card,lang,back):
    header(p,x,y,card,'mst',lang,back)
    if back:
        title=('Minimalny koszt: ' if lang=='pl' else 'Minimum cost: ')+f"{card['minimumCost']:g}"
        text(p,x+8,y+21,164,title,14,BLUE,True)
        mst_graph(p,x+8,y+32,164,68,card,True)
        items=[f"{card['edges'][i]['u']}-{card['edges'][i]['v']}: {card['edges'][i]['w']:g}" for i in card['solutionEdgeIndices']]
        paragraph(p,x+8,y+102,164,('Krawędzie: ' if lang=='pl' else 'Edges: ')+'; '.join(items)+'.',8.4,INK,leading=4)
        label=('Jedyne minimum. Grube linie wskazują wybrane krawędzie.' if card['unique'] else 'Jedno z kilku minimów. Inne drzewo o tym samym koszcie też jest poprawne.') if lang=='pl' else ('Unique minimum. Bold lines show the selected edges.' if card['unique'] else 'One of several minima. Another tree with the same minimum cost is also correct.')
        paragraph(p,x+8,y+116,164,label,7.7,MUTED,leading=3.6)
    else:
        rule='Połącz wszystkie punkty bez cyklu, jak najtaniej.' if lang=='pl' else 'Connect all vertices without a cycle, at minimum cost.'
        text(p,x+8,y+21,164,rule,10.5,INK,True)
        text(p,x+8,y+28,164,'Liczby przy krawędziach oznaczają koszty.' if lang=='pl' else 'The numbers beside the edges are their costs.',8.8,MUTED)
        mst_graph(p,x+8,y+35,164,70,card,False)
        n=len(card['nodes'])
        text(p,x+8,y+108,164,(f'Połącz {n} punktów za pomocą {n-1} krawędzi.' if lang=='pl' else f'Connect all {n} vertices using {n-1} edges.'),9.2,INK)
        text(p,x+8,y+115,164,'Mój koszt: ____________________' if lang=='pl' else 'My total cost: ____________________',10,BLUE,True)


def make_pages(data,game,lang):
    cards=data['cards'];pages=[]
    for i in range(0,len(cards),2):
        for back in [False,True]:
            page=[]
            for slot,card in enumerate(cards[i:i+2]):
                x,y=15,15+slot*CARD_H
                if game=='tsp':
                    if back:tsp_back(page,x,y,card,data,lang)
                    else:tsp_front(page,x,y,card,lang)
                else:mst_face(page,x,y,card,lang,back)
            if len(cards[i:i+2]) == 1:
                # The last unused position remains blank on both sides.
                rect(page,15,15+CARD_H,CARD_W,CARD_H,WHITE,'#687780',.25)
            # Continuous outer borders and shared cutting line are explicit geometry.
            pages.append(page)
    return pages


def write_pdf(path,pages,title,lang):
    c=canvas.Canvas(str(path),pagesize=(PAGE_W*MM,PAGE_H*MM),pageCompression=1,invariant=1)
    c.setTitle(title);c.setAuthor('Paweł Dłotko');c.setSubject('Numbered duplex tabletop cards / Karty dwustronne')
    for page in pages:
        for item in page:
            kind=item['type'];c.saveState()
            fill=item.get('fill');stroke=item.get('stroke')
            if fill:c.setFillColor(HexColor(fill))
            if stroke:c.setStrokeColor(HexColor(stroke))
            c.setLineWidth(item.get('width',.25)*MM)
            if kind in {'rect','ellipse'}:
                x,y,w,h=[item[k]*MM for k in ['x','y','w','h']];y=PAGE_H*MM-y-h
                if kind=='rect':c.rect(x,y,w,h,fill=int(bool(fill)),stroke=int(bool(stroke)))
                else:c.ellipse(x,y,x+w,y+h,fill=int(bool(fill)),stroke=int(bool(stroke)))
            elif kind=='line':c.line(item['x1']*MM,(PAGE_H-item['y1'])*MM,item['x2']*MM,(PAGE_H-item['y2'])*MM)
            elif kind=='polyline':
                pathobj=c.beginPath();points=item['points'];pathobj.moveTo(points[0][0]*MM,(PAGE_H-points[0][1])*MM)
                for xx,yy in points[1:]:pathobj.lineTo(xx*MM,(PAGE_H-yy)*MM)
                if item.get('closed'):pathobj.close()
                c.drawPath(pathobj,fill=int(bool(fill)),stroke=int(bool(stroke)))
            elif kind=='text':
                fn='PrintBold' if item.get('bold') else 'PrintRegular';size=item['font_size'];c.setFont(fn,size);c.setFillColor(HexColor(item['color']))
                asc=pdfmetrics.getAscent(fn)/1000*size
                for n,value in enumerate(item['text'].splitlines()):
                    bx=item['x']*MM;by=(PAGE_H-item['y'])*MM-asc-n*size*1.35
                    if item.get('align')=='center':c.drawCentredString(bx+item['w']*MM/2,by,value)
                    elif item.get('align')=='right':c.drawRightString(bx+item['w']*MM,by,value)
                    else:c.drawString(bx,by,value)
            else:raise ValueError(kind)
            c.restoreState()
        c.showPage()
    c.save()


def render(game,language='all',scene_dir=None):
    module=ROOT/'outreach'/game
    dataset=module/'print'/f'{game.upper()}_print.json'
    data=json.loads(dataset.read_text(encoding='utf-8'))
    outputs=[]
    for lang in (['pl','en'] if language=='all' else [language]):
        pages=make_pages(data,game,lang)
        name=f'{game.upper()}_{len(data["cards"])}_kart_{lang.upper()}'
        pdf=module/'pdf'/f'{name}_A4_duplex.pdf'
        odg=module/'editable'/f'{name}.odg'
        pdf.parent.mkdir(exist_ok=True);odg.parent.mkdir(exist_ok=True)
        title=f'{game.upper()} - {len(data["cards"])} cards - {lang.upper()}'
        write_pdf(pdf,pages,title,lang)
        write_odg(odg,pages,width_mm=PAGE_W,height_mm=PAGE_H,title=title,language=lang)
        if scene_dir:
            path=Path(scene_dir);path.mkdir(parents=True,exist_ok=True)
            (path/f'{name}.json').write_text(json.dumps(pages,ensure_ascii=False),encoding='utf-8')
        outputs += [str(pdf),str(odg)]
    return outputs


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--game',choices=['tsp','mst','all'],default='all')
    parser.add_argument('--language',choices=['pl','en','all'],default='all')
    parser.add_argument('--scene-dir',type=Path,help='Optional intermediate vector scenes for review.')
    args=parser.parse_args()
    games = ['tsp','mst'] if args.game=='all' else [args.game]
    if args.game == 'all':
        games = [game for game in games if (ROOT/'outreach'/game/'print'/f'{game.upper()}_print.json').is_file()]
        if not games:
            parser.error('No TSP or MST print data is installed in this package.')
    for game in games:
        for path in render(game,args.language,args.scene_dir):print(path)


if __name__=='__main__':main()
