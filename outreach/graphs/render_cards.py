#!/usr/bin/env python3
"""Print Game of Graphs cards for connected simple graphs with a cycle.

The typographic layout follows the original Game of Trees cards; the
Game of Graphs branding is supplied by the vector assets/logo.pdf file.

Four portrait cards (90 x 133.5 mm) sit inside 15 mm outer A4 margins.
Back-side columns are mirrored for duplex printing on the long edge.
Every solution is rendered; groups larger than two have continuation cards.
Spare positions on the last sheet contain copies of the instruction card.

Requires: reportlab and PyMuPDF. The original vector logo is assets/logo.pdf.
Bundled fonts/DejaVuSans*.ttf take precedence over system fonts. Example::

    render_deck('graphs.json', 'karty.pdf')
    render_deck('graphs.json', 'cards_en.pdf', language='en')

Polish remains the default. Use --lang en for the complete English edition;
the graph data, card numbers, solutions and duplex placement do not change.
"""

from __future__ import annotations

import argparse
import io
import json
import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Mapping, Sequence

try:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.pdfgen import canvas
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.platypus import Paragraph
except ImportError as exc:
    raise SystemExit('Brak reportlab. Zainstaluj: python -m pip install reportlab') from exc

try:
    import fitz
except ImportError as exc:
    raise SystemExit('Brak PyMuPDF. Zainstaluj: python -m pip install PyMuPDF') from exc


PAGE_W, PAGE_H = A4
MARGIN = 15 * mm
CARD_W = (PAGE_W - 2 * MARGIN) / 2
CARD_H = (PAGE_H - 2 * MARGIN) / 2
CONTENT_W = CARD_W - 44
INK = colors.HexColor('#17362B')
TEAL = colors.HexColor('#17362B')
GREEN = colors.HexColor('#33AD75')
MUTED = colors.HexColor('#52685B')
LINE = colors.HexColor('#D5E4DA')
PALE = colors.HexColor('#EFF7F1')
WHITE = colors.white
FONT = 'GraphCardsSans'
BOLD = 'GraphCardsSans-Bold'
MAX_SIGNATURE_ROWS = 14

TEXT = {
    'pl': {
        'build_graph': 'Ułóż graf',
        'use_sticks': 'Użyj {count} {noun}',
        'trail_length': 'Długość szlaku',
        'length': 'Długość',
        'count': 'Liczba',
        'longer_trails': 'Dłuższych szlaków: 0',
        'no_long_trails': 'Szlaków długości co najmniej 2: <b>0</b>.',
        'how_to_play': 'Jak grać?',
        'counting_trails': 'Jak liczyć szlaki?',
        'steps': [
            '<b>1. Przygotuj patyczki i wierzchołki.</b> Ich liczby znajdziesz na karcie.',
            '<b>2. Ułóż graf z co najmniej jednym cyklem.</b> Połącz wszystkie punkty. '
            'Każdą parę różnych punktów łącz najwyżej raz.',
            '<b>3. Policz szlaki i cykle.</b> Wszystkie liczby mają zgadzać się z kartą.',
            '<b>4. Sprawdź odwrotną stronę.</b> Pokazuje wszystkie różne rozwiązania. Ułożenie może być inne.',
        ],
        'rules': [
            'Długość szlaku to liczba użytych patyczków.',
            'Krawędzi nie powtarzamy. Wierzchołek można odwiedzić ponownie.',
            'Początek i koniec są różne. Trasę i jej odwrócenie liczymy raz.',
            'Cykle proste liczymy osobno: bez powtórzeń wierzchołków poza startem.',
        ],
        'counting_example': 'Przykład liczenia',
        'example_hint': (
            '<b>Ważne</b><br/>'
            'Szlak może powtarzać wierzchołki, lecz nie krawędzie. '
            'Końce muszą być różne.<br/><br/>'
            'A-B-C i C-B-A liczymy raz.<br/><br/>'
            'Cykl A-B-C-A liczymy raz, niezależnie od startu i kierunku.'
        ),
        'example_summary': '5 wierzchołków / 1 cykl prosty',
        'example_signature': 'Sygnatura: 5, 6, 4, 4, 2',
        'example_length': 'Długość {length}',
        'example_count': '{count} szlaki',
    },
    'en': {
        'build_graph': 'Build a graph',
        'use_sticks': 'Use {count} {noun}',
        'trail_length': 'Trail length',
        'length': 'Length',
        'count': 'Count',
        'longer_trails': 'Longer trails: 0',
        'no_long_trails': 'Trails of length at least 2: <b>0</b>.',
        'how_to_play': 'How to play',
        'counting_trails': 'How to count trails',
        'steps': [
            '<b>1. Prepare sticks and vertices.</b> Use the numbers shown on the card.',
            '<b>2. Build a graph with a cycle.</b> Connect all vertices. '
            'Join each pair of distinct vertices at most once.',
            '<b>3. Count trails and cycles.</b> Match every number on the card.',
            '<b>4. Check the back.</b> It shows all distinct solutions. Your drawing may look different.',
        ],
        'rules': [
            "A trail's length is the number of sticks used.",
            'No edge is repeated. A vertex may be visited again.',
            'The two ends are different. Count a trail and its reverse once.',
            'Count simple cycles separately: no repeated vertex apart from returning to the start.',
        ],
        'counting_example': 'Counting example',
        'example_hint': (
            '<b>Remember</b><br/>'
            'Trails may repeat vertices, but not edges. Their ends must differ.<br/><br/>'
            'Count A-B-C and C-B-A once.<br/><br/>'
            'Count the cycle A-B-C-A once, regardless of starting point or direction.'
        ),
        'example_summary': '5 vertices / 1 simple cycle',
        'example_signature': 'Signature: 5, 6, 4, 4, 2',
        'example_length': 'Length {length}',
        'example_count': '{count} trails',
    },
}


class RenderError(ValueError):
    """The complete content cannot fit legibly in the chosen card format."""


@dataclass(frozen=True)
class PhysicalCard:
    card: Mapping[str, Any]
    number: int
    part: int
    parts: int
    first_solution: int
    solutions: Sequence[Mapping[str, Any]]


def _register_fonts(font_dir: str | Path | None = None) -> None:
    directories = []
    if font_dir is not None:
        directories.append(Path(font_dir))
    directories.extend([
        Path(__file__).resolve().parent / 'fonts',
        Path('/usr/share/fonts/truetype/dejavu'),
        Path('/usr/local/share/fonts'),
        Path('/Library/Fonts'),
        Path('/System/Library/Fonts/Supplemental'),
        Path('C:/Windows/Fonts'),
    ])
    names = [('DejaVuSans.ttf', 'DejaVuSans-Bold.ttf'),
             ('Arial.ttf', 'Arial Bold.ttf'), ('arial.ttf', 'arialbd.ttf')]
    for directory in directories:
        for regular, bold in names:
            rp, bp = directory / regular, directory / bold
            if rp.is_file() and bp.is_file():
                pdfmetrics.registerFont(TTFont(FONT, str(rp)))
                pdfmetrics.registerFont(TTFont(BOLD, str(bp)))
                pdfmetrics.registerFontFamily(FONT, normal=FONT, bold=BOLD,
                                               italic=FONT, boldItalic=BOLD)
                return
    raise FileNotFoundError(
        'Nie znaleziono fontu z polskimi znakami. Umieść DejaVuSans.ttf i '
        'DejaVuSans-Bold.ttf w katalogu fonts obok render_cards.py albo '
        'podaj --font-dir.'
    )


def _integer(value: Any, label: str, minimum: int = 0) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < minimum:
        raise ValueError(f'{label}: wymagana liczba całkowita >= {minimum}.')
    return value


def validate_for_rendering(deck: Mapping[str, Any]) -> None:
    """Check structure and graph geometry; do not claim to verify completeness."""
    if not isinstance(deck, Mapping):
        raise ValueError('JSON musi zawierać obiekt.')
    if deck.get('format') != 'game-of-graphs' or deck.get('schema_version') != 1:
        raise ValueError('Nieobsługiwany format lub wersja JSON.')
    rules=deck.get('rules')
    if not isinstance(rules,Mapping) or rules.get('requires_cycle') is not True:
        raise ValueError('JSON musi deklarować rules.requires_cycle: true. '
                         'Gra w grafy obejmuje wyłącznie grafy z co najmniej jednym cyklem.')
    cards = deck.get('cards')
    if not isinstance(cards, list) or not cards:
        raise ValueError('Talia musi zawierać co najmniej jedną kartę.')
    seen = set()
    for index, card in enumerate(cards, 1):
        if not isinstance(card, Mapping):
            raise ValueError(f'Karta {index} nie jest obiektem.')
        card_id = card.get('id')
        if not isinstance(card_id, str) or not card_id.strip() or card_id in seen:
            raise ValueError(f'Karta {index}: pusty lub powtórzony identyfikator.')
        seen.add(card_id)
        n = _integer(card.get('vertex_count'), f'{card_id}: vertex_count', 1)
        m = _integer(card.get('edge_count'), f'{card_id}: edge_count')
        if n<3:
            raise ValueError(f'{card_id}: graf prosty z cyklem wymaga co najmniej '
                             '3 wierzchołków. Drzewa nie należą do tej talii.')
        if m<n:
            raise ValueError(f'{card_id}: graf z cyklem wymaga m >= n. '
                             'Drzewa nie należą do tej talii.')
        if m > n * (n - 1) // 2:
            raise ValueError(f'{card_id}: zbyt wiele krawędzi dla grafu prostego.')
        counts = card.get('trail_counts')
        if not isinstance(counts, list) or len(counts) != m:
            raise ValueError(f'{card_id}: trail_counts musi mieć długość m.')
        for count in counts:
            _integer(count, f'{card_id}: trail_counts')
        if m and counts[0] != m:
            raise ValueError(f'{card_id}: liczba szlaków długości 1 musi wynosić m.')
        cycle_count=_integer(card.get('simple_cycle_count'), f'{card_id}: simple_cycle_count')
        if cycle_count<1:
            raise ValueError(f'{card_id}: wymagany jest co najmniej jeden cykl prosty. '
                             'Drzewa nie należą do tej talii.')
        solutions = card.get('solutions')
        if not isinstance(solutions, list) or not solutions:
            raise ValueError(f'{card_id}: brak rozwiązań.')
        if 'solution_count' in card and card['solution_count'] != len(solutions):
            raise ValueError(f'{card_id}: solution_count nie zgadza się z listą.')
        for si, solution in enumerate(solutions, 1):
            if not isinstance(solution, Mapping):
                raise ValueError(f'{card_id}, rozwiązanie {si}: wymagany obiekt.')
            edges = solution.get('edges')
            if not isinstance(edges, list) or len(edges) != m:
                raise ValueError(f'{card_id}, rozwiązanie {si}: zła liczba krawędzi.')
            unique = set()
            neighbors = [set() for _ in range(n)]
            for edge in edges:
                if not isinstance(edge, (list, tuple)) or len(edge) != 2:
                    raise ValueError(f'{card_id}, rozwiązanie {si}: błędna krawędź.')
                a, b = edge
                _integer(a, 'Indeks wierzchołka'); _integer(b, 'Indeks wierzchołka')
                if a >= n or b >= n or a == b:
                    raise ValueError(f'{card_id}, rozwiązanie {si}: indeks lub pętla.')
                pair = tuple(sorted((a, b)))
                if pair in unique:
                    raise ValueError(f'{card_id}, rozwiązanie {si}: krawędź wielokrotna.')
                unique.add(pair)
                neighbors[a].add(b); neighbors[b].add(a)
            reached = {0}
            queue = [0]
            while queue:
                for v in neighbors[queue.pop()]:
                    if v not in reached:
                        reached.add(v); queue.append(v)
            if len(reached) != n:
                raise ValueError(f'{card_id}, rozwiązanie {si}: graf jest niespójny.')
            positions = solution.get('positions')
            if positions is not None:
                if not isinstance(positions, list) or len(positions) != n:
                    raise ValueError(f'{card_id}, rozwiązanie {si}: błędne positions.')
                for pos in positions:
                    if not isinstance(pos, (list, tuple)) or len(pos) != 2:
                        raise ValueError(f'{card_id}: punkt musi mieć współrzędne x,y.')
                    if any(isinstance(v, bool) or not isinstance(v, (int, float))
                           or not math.isfinite(v) or not 0 <= v <= 1 for v in pos):
                        raise ValueError(f'{card_id}: współrzędne poza [0,1].')


def _physical_cards(deck: Mapping[str, Any], maximum: int | None) -> list[PhysicalCard]:
    result = []
    per_side = 2 if maximum is None else maximum
    for number, card in enumerate(deck['cards'], 1):
        all_solutions = card['solutions']
        parts = math.ceil(len(all_solutions) / per_side)
        for part in range(parts):
            start = part * per_side
            result.append(PhysicalCard(card, number, part+1, parts, start,
                                       all_solutions[start:start+per_side]))
    return result


def _plural(n: int, one: str, few: str, many: str) -> str:
    if n == 1:
        return one
    if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14:
        return few
    return many


def _visible_counts(card: Mapping[str, Any]) -> list[int]:
    counts = list(card['trail_counts'][1:])  # Length one is the stick budget.
    while counts and counts[-1] == 0:
        counts.pop()
    if len(counts) > MAX_SIGNATURE_ROWS:
        raise RenderError(
            f"Karta {card['id']}: {len(counts)} długości wymaga więcej miejsca. "
            f"Układ wzorcowy mieści najwyżej {MAX_SIGNATURE_ROWS} wierszy "
            "w dwóch kolumnach (długości od 2). Nie pominięto żadnej wartości. "
            "Wybierz mniejszy graf albo przygotuj większy format karty."
        )
    return counts


class CardPainter:
    """Draw one portrait card in top-down coordinates, matching the reference."""

    def __init__(self, pdf: canvas.Canvas, language: str = 'pl'):
        if language not in TEXT:
            raise ValueError('language musi mieć wartość pl lub en.')
        self.c = pdf
        self.language = language
        self.labels = TEXT[language]

    def noun(self, n: int, polish: tuple[str, str, str],
             english: tuple[str, str]) -> str:
        return _plural(n, *polish) if self.language == 'pl' else english[int(n != 1)]

    def text(self, value, x, y, size=9, bold=False, color=INK,
             align='left', max_width=None, min_size=7):
        value = str(value)
        font = BOLD if bold else FONT
        if max_width is not None:
            while size > min_size and pdfmetrics.stringWidth(value, font, size) > max_width:
                size -= .2
            if pdfmetrics.stringWidth(value, font, size) > max_width+.1:
                raise RenderError('Tekst nie mieści się czytelnie na karcie: '+value[:90])
        self.c.setFont(font,size); self.c.setFillColor(color)
        method = {'left':self.c.drawString,'center':self.c.drawCentredString,
                  'right':self.c.drawRightString}[align]
        method(x,CARD_H-y,value)

    def line(self,x1,y1,x2,y2,width=1,color=INK):
        self.c.setStrokeColor(color); self.c.setLineWidth(width)
        self.c.setLineCap(1)
        self.c.line(x1,CARD_H-y1,x2,CARD_H-y2)

    def dot(self,x,y,radius=6.8,filled=True):
        self.c.setFillColor(GREEN if filled else INK)
        self.c.setStrokeColor(INK)
        self.c.setLineWidth(1.7 if radius>=6 else 1.1)
        self.c.circle(x,CARD_H-y,radius,fill=1,stroke=int(filled))

    def paragraph(self,value,x,y,width,size=9,leading=11.6,bold=False):
        para=Paragraph(value,ParagraphStyle('card',fontName=BOLD if bold else FONT,
                        fontSize=size,leading=leading,textColor=INK))
        _,height=para.wrap(width,1000)
        para.drawOn(self.c,x,CARD_H-y-height)
        return y+height

    def footer(self,physical: PhysicalCard | None):
        y=CARD_H-12
        self.text('© Paweł Dłotko',CARD_W/2,y,6.8,color=MUTED,align='center')
        if physical is not None:
            number=f'{physical.number:02d}'
            if physical.parts>1:
                number+=f' ({physical.part}/{physical.parts})'
            self.text(number,CARD_W-20,y,6.4,color=MUTED,align='right')

    def budget(self,m: int):
        x,y,w,h=20,CARD_H-49,CARD_W-40,27
        self.c.setFillColor(PALE)
        self.c.roundRect(x,CARD_H-y-h,w,h,7,fill=1,stroke=0)
        noun=('patyczka' if m==1 else 'patyczków') if self.language=='pl' else ('stick' if m==1 else 'sticks')
        self.text(self.labels['use_sticks'].format(count=m,noun=noun),CARD_W/2,y+19,17.1,True,
                  align='center',max_width=w-12,min_size=13)

    def front(self,physical: PhysicalCard):
        card=physical.card
        self.text(self.labels['build_graph'],22,103,16.5,True)
        n,c=card['vertex_count'],card['simple_cycle_count']
        nv=self.noun(n,('wierzchołek','wierzchołki','wierzchołków'),('vertex','vertices'))
        cv=self.noun(c,('cykl prosty','cykle proste','cykli prostych'),('simple cycle','simple cycles'))
        self.text(f'{n} {nv} / {c} {cv}',23,121,8.5,color=MUTED,
                  max_width=CONTENT_W,min_size=8.1)
        counts=_visible_counts(card)
        if counts and len(counts)<=7:
            pitch=min(43,144/len(counts))
            start=156+(144-len(counts)*pitch)/2
            self.text(self.labels['trail_length'],24,start-13,9.1,color=MUTED)
            self.text(self.labels['count'],CARD_W-23,start-13,9.1,color=MUTED,align='right')
            self.line(23,start-7,CARD_W-23,start-7,.55,LINE)
            for i,count in enumerate(counts):
                k=i+2
                y=start+i*pitch
                noun=self.noun(k,('krawędź','krawędzie','krawędzi'),('edge','edges'))
                label_size=8.2 if pitch>=28 else 7.6
                self.text(f'{k} {noun}',25,y+7.5,label_size,color=MUTED)
                edge_length=min(19,(CARD_W-112)/k)
                gy=y+(19 if pitch>=28 else 16.4)
                radius=min(3.05,max(2.15,edge_length*.18))
                for j in range(k):
                    self.line(28+j*edge_length,gy,28+(j+1)*edge_length,gy,1.8)
                for j in range(k+1):
                    self.dot(28+j*edge_length,gy,radius,False)
                count_size=25.2 if pitch>=33 else 22 if pitch>=27 else 19
                self.text(count,CARD_W-25,y+(22 if pitch>=28 else 19),count_size,
                          True,align='right',max_width=65,min_size=15)
            zero_y=min(start+len(counts)*pitch+16,CARD_H-59)
            self.text(self.labels['longer_trails'],24,zero_y,9.1,color=MUTED)
        elif counts:
            # Keep long but supported signatures legible in two narrow columns.
            # Every length is displayed, including internal zero values.
            left_rows=math.ceil(len(counts)/2)
            pitch=min(43,144/left_rows)
            start=156+(144-left_rows*pitch)/2
            gap=12
            col_w=(CARD_W-48-gap)/2
            for col in range(2):
                x0=24+col*(col_w+gap)
                subset=counts[col*left_rows:(col+1)*left_rows]
                self.text(self.labels['length'],x0,start-13,7.8,color=MUTED)
                self.text(self.labels['count'],x0+col_w,start-13,7.8,color=MUTED,align='right')
                self.line(x0,start-7,x0+col_w,start-7,.55,LINE)
                for row,count in enumerate(subset):
                    k=col*left_rows+row+2
                    y=start+row*pitch
                    noun=self.noun(k,('krawędź','krawędzie','krawędzi'),('edge','edges'))
                    self.text(f'{k} {noun}',x0+1,y+7.5,7.5,color=MUTED)
                    gy=y+(19 if pitch>=28 else 16.4)
                    edge_length=(col_w-49)/k
                    radius=min(2.2,max(.85,edge_length*.23))
                    for j in range(k):
                        self.line(x0+3+j*edge_length,gy,x0+3+(j+1)*edge_length,gy,.95)
                    for j in range(k+1):
                        self.dot(x0+3+j*edge_length,gy,radius,False)
                    self.text(count,x0+col_w-1,y+(22 if pitch>=28 else 19),
                              20 if pitch>=28 else 18,True,align='right',
                              max_width=42,min_size=16)
            zero_y=min(start+left_rows*pitch+16,CARD_H-59)
            self.text(self.labels['longer_trails'],24,zero_y,9.1,color=MUTED)
        else:
            self.paragraph(self.labels['no_long_trails'],
                           24,201,CARD_W-48,9.5,13)
        self.budget(card['edge_count'])
        self.footer(physical)

    def graph(self,solution,n,box,radius=6.8):
        x0,y0,x1,y1=box
        pos=solution.get('positions')
        if pos is None:
            pos=[(.5,.5)] if n==1 else [
                (.5+.45*math.cos(-math.pi/2+2*math.pi*i/n),
                 .5+.45*math.sin(-math.pi/2+2*math.pi*i/n)) for i in range(n)]
        min_x,max_x=min(p[0] for p in pos),max(p[0] for p in pos)
        min_y,max_y=min(p[1] for p in pos),max(p[1] for p in pos)
        rx,ry=max_x-min_x,max_y-min_y
        margin=radius+1.9
        aw,ah=x1-x0-2*margin,y1-y0-2*margin
        if min(aw,ah)<25:
            raise RenderError('Zbyt mało miejsca na czytelny rysunek grafu.')
        scale=min(aw/rx if rx>1e-10 else math.inf,
                  ah/ry if ry>1e-10 else math.inf)
        if not math.isfinite(scale):scale=1
        mx,my=(min_x+max_x)/2,(min_y+max_y)/2
        points=[((px-mx)*scale+(x0+x1)/2,(py-my)*scale+(y0+y1)/2) for px,py in pos]
        for a,b in solution['edges']:
            self.line(*points[a],*points[b],2.4)
        for p in points:self.dot(*p,radius)

    def back(self,physical: PhysicalCard):
        count=len(physical.solutions)
        if count==1:
            self.graph(physical.solutions[0],physical.card['vertex_count'],
                       (26,36,CARD_W-26,CARD_H-38))
            if len(physical.card['solutions'])>1:
                self.text(f'{physical.first_solution+1}/{len(physical.card["solutions"])}',
                          CARD_W-23,24,7.3,color=MUTED,align='right')
        else:
            for i,solution in enumerate(physical.solutions):
                top=25+i*(CARD_H-50)/count
                bottom=25+(i+1)*(CARD_H-50)/count-13
                self.text(f'{physical.first_solution+i+1}/{len(physical.card["solutions"])}',
                          CARD_W-23,top,7.3,color=MUTED,align='right')
                self.graph(solution,physical.card['vertex_count'],
                           (26,top+9,CARD_W-26,bottom),6.8)
        self.footer(physical)

    def instruction_front(self):
        self.text(self.labels['how_to_play'],22,103,16.5,True)
        y=118
        for step in self.labels['steps']:
            y=self.paragraph(step,22,y,CONTENT_W,8.8,11.3)+5
        y+=5
        self.text(self.labels['counting_trails'],22,y,10.8,True)
        y+=9
        for rule in self.labels['rules']:
            y=self.paragraph('• '+rule,22,y,CONTENT_W,8.1,10.4)+2.5
        if y>CARD_H-27:
            raise RenderError(f'Instrukcja nie mieści się na karcie (koniec przy {y:.1f} pt).')
        self.line(22,CARD_H-24,CARD_W-22,CARD_H-24,.55,LINE)
        self.footer(None)

    def instruction_back(self):
        self.text(self.labels['counting_example'],22,103,16.1,True)
        points={'A':(28,137),'B':(28,177),'C':(63,157),'D':(63,187),'E':(63,217)}
        for a,b in [('A','B'),('A','C'),('B','C'),('C','D'),('D','E')]:
            self.line(*points[a],*points[b],2.2)
        offsets={'A':(-14,1),'B':(-14,4),'C':(10,2),'D':(10,3),'E':(10,4)}
        for v,p in points.items():
            self.dot(*p,5.1)
            dx,dy=offsets[v]
            self.text(v,p[0]+dx,p[1]+dy,9.0,True)
        hint=self.labels['example_hint']
        end=self.paragraph(hint,103,117,CARD_W-125,8.1,10.3)
        if end>224:
            raise RenderError('Wyjaśnienie przykładu nachodzi na wykaz szlaków.')
        self.text(self.labels['example_summary'],22,233,8.1,color=MUTED)
        self.text(self.labels['example_signature'],22,246,9.0,True)
        left=['A-B-C-D-E','B-A-C-D-E','C-A-B-C-D','C-B-A-C-D']
        right=['C-A-B-C-D-E','C-B-A-C-D-E']
        for x,length,count,paths in [(22,4,4,left),(137,5,2,right)]:
            self.text(self.labels['example_length'].format(length=length),x,262,9.7,True)
            self.text(self.labels['example_count'].format(count=count),x,274,8.3,color=MUTED)
            for i,path in enumerate(paths):
                self.text(path,x,284+10.5*i,8.4,max_width=CARD_W-x-20,min_size=8.1)
        self.text(self.labels['longer_trails'],22,326,7.7,color=MUTED)
        self.budget(5)
        self.footer(None)


def _slot_rect(slot: int):
    col,row=slot%2,slot//2
    x=MARGIN+col*CARD_W
    y=MARGIN+row*CARD_H
    return fitz.Rect(x,y,x+CARD_W,y+CARD_H)


def _guides(page):
    # Continuous cut frame at the outside of the 15 mm margins, plus both
    # internal cuts. The frame is deliberately darker than decorative rules.
    shade=(102/255,119/255,111/255)
    shape=page.new_shape()
    shape.draw_rect(fitz.Rect(MARGIN,MARGIN,PAGE_W-MARGIN,PAGE_H-MARGIN))
    shape.draw_line((PAGE_W/2,MARGIN),(PAGE_W/2,PAGE_H-MARGIN))
    shape.draw_line((MARGIN,PAGE_H/2),(PAGE_W-MARGIN,PAGE_H/2))
    shape.finish(color=shade,width=.5,closePath=False)
    shape.commit()


def render_deck(deck: Mapping[str, Any] | str | Path,
                output: str | Path,
                mode: str = 'duplex',
                max_solutions_per_side: int | None = None,
                font_dir: str | Path | None = None,
                language: str = 'pl') -> dict[str, Any]:
    """Render complete cards in the Game of Trees 2x2 layout.

    Defaults: 90 x 133.5 mm cards, 15 mm outer A4 margins, at most two
    vertically stacked solutions per back. Extra solutions get continuation
    cards. Empty positions in the final group of four hold instruction cards.
    For duplex printing, backs are mirrored left-right: [2,1,4,3].
    language='pl' preserves the original Polish layout; 'en' translates all
    card text without changing tasks, counts, graph drawings or placements.
    """
    if language not in TEXT:
        raise ValueError('language musi mieć wartość pl lub en.')
    if isinstance(deck,(str,Path)):
        with Path(deck).open(encoding='utf-8-sig') as source:
            deck=json.load(source)
    validate_for_rendering(deck)
    if mode not in {'duplex','fronts','backs'}:
        raise ValueError('mode musi mieć wartość duplex, fronts lub backs.')
    if max_solutions_per_side is not None:
        _integer(max_solutions_per_side,'max_solutions_per_side',1)
        if max_solutions_per_side>2:
            raise RenderError('W układzie wzorcowym wybierz 1 lub 2 rozwiązania na odwrocie. '
                              'Większe zbiory zostaną podzielone na kontynuacje.')
    _register_fonts(font_dir)
    for card in deck['cards']:
        _visible_counts(card)
    logo_path=Path(__file__).resolve().parent/'assets'/'logo.pdf'
    if not logo_path.is_file():
        raise FileNotFoundError('Brak oryginalnego wektorowego logo: '+str(logo_path))
    physical=_physical_cards(deck,max_solutions_per_side)
    instruction_count=(-len(physical))%4
    raw=io.BytesIO()
    pdf=canvas.Canvas(raw,pagesize=(CARD_W,CARD_H),pageCompression=1)
    pdf.setAuthor('Paweł Dłotko')
    painter=CardPainter(pdf,language=language)
    placements=[]
    logos=[]
    for i,card in enumerate(physical):
        placements.append((2*i,2*i+1))
        painter.front(card); logos.append(2*i); pdf.showPage()
        painter.back(card); pdf.showPage()
    if instruction_count:
        instruction_index=2*len(physical)
        painter.instruction_front();logos.append(instruction_index);pdf.showPage()
        painter.instruction_back();logos.append(instruction_index+1);pdf.showPage()
        placements.extend([(instruction_index,instruction_index+1)]*instruction_count)
    pdf.save()
    cards=fitz.open(stream=raw.getvalue(),filetype='pdf')
    logo=fitz.open(logo_path)
    logo_width=112
    logo_height=logo_width*logo[0].rect.height/logo[0].rect.width
    logo_rect=fitz.Rect(CARD_W-18-logo_width,14,CARD_W-18,14+logo_height)
    for index in logos:
        cards[index].show_pdf_page(logo_rect,logo,0)
    whole=fitz.open()
    page_count=0
    for group_start in range(0,len(placements),4):
        group=placements[group_start:group_start+4]
        sides=[0,1] if mode=='duplex' else [int(mode=='backs')]
        for back in sides:
            page=whole.new_page(width=PAGE_W,height=PAGE_H)
            for front_slot,pair in enumerate(group):
                slot=front_slot^1 if back else front_slot
                page.show_pdf_page(_slot_rect(slot),cards,pair[back])
            _guides(page)
            page_count+=1
    metadata={
        'title':str(deck.get('title','Gra w grafy'))+' - karty do gry',
        'author':'Paweł Dłotko',
        'subject':'4 karty na A4, 15 mm marginesu. Druk 100%, pionowo, długi bok. '
                  'Odwroty odbijają kolumny. Wszystkie rozwiązania na odwrocie.',
    }
    if language=='en':
        metadata.update(
            title='Game of Graphs - playing cards',
            subject='4 cards per A4 sheet, 15 mm margins. Print at 100%, portrait, '
                    'flip on the long edge. Back-side columns are mirrored. '
                    'All solutions are shown on the backs.',
        )
    whole.set_metadata(metadata)
    destination=Path(output)
    destination.parent.mkdir(parents=True,exist_ok=True)
    temporary=destination.with_name(destination.name+'.tmp')
    try:
        whole.save(temporary,garbage=4,deflate=True)
        temporary.replace(destination)
    except Exception:
        try:temporary.unlink(missing_ok=True)
        except OSError:pass
        raise
    finally:
        whole.close();cards.close();logo.close()
    return {
        'output':str(destination.resolve()),
        'mode':mode,
        'language':language,
        'layout':'game-of-trees-2x2',
        'logical_card_count':len(deck['cards']),
        'task_card_count':len(physical),
        'continuation_card_count':len(physical)-len(deck['cards']),
        'instruction_card_count':instruction_count,
        'physical_card_count':len(placements),
        'solution_count':sum(len(c['solutions']) for c in deck['cards']),
        'page_count':page_count,
        'duplex_sheet_count':len(placements)//4,
        'page_size_mm':[210,297],
        'card_size_mm':[90,133.5],
        'outer_margin_mm':15,
        'cards_per_page':4,
        'signature_single_column_rows':7,
        'signature_max_visible_rows':14,
        'back_slot_order':[2,1,4,3],
        'duplex_flip':'long_edge',
        'scale_percent':100,
    }


def main(argv: Sequence[str] | None = None) -> int:
    parser=argparse.ArgumentParser(description=__doc__,
                                   formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('json_file',type=Path,help='Plik JSON talii.')
    parser.add_argument('--output','-o',type=Path,default=Path('Gra_w_grafy_karty.pdf'))
    parser.add_argument('--mode',choices=['duplex','fronts','backs'],default='duplex')
    parser.add_argument('--lang',choices=['pl','en'],default='pl',
                        help='Język wszystkich napisów na kartach; domyślnie pl.')
    parser.add_argument('--max-solutions-per-side',type=int,choices=[1,2],default=None,
                        help='Domyślnie 2. Większe zbiory mają oznaczone kontynuacje.')
    parser.add_argument('--font-dir',type=Path,help='Katalog z fontami DejaVuSans regular/bold.')
    args=parser.parse_args(argv)
    try:
        result=render_deck(args.json_file,args.output,args.mode,
                           args.max_solutions_per_side,args.font_dir,language=args.lang)
    except (ValueError,TypeError,KeyError,OSError) as exc:
        parser.exit(2,f'Błąd: {exc}\n')
    print(json.dumps(result,ensure_ascii=False,indent=2))
    return 0


if __name__=='__main__':
    raise SystemExit(main())
