"""Exact small-graph generator for Game of Graphs (Python 3.10+, stdlib only).

A card groups connected, simple, undirected graphs containing at least one
cycle by vertex/edge counts,
counts of open edge-simple trails of every length, and the number of simple
undirected cycles.  Every isomorphism class in a selected group is retained.
Trees belong to Game of Trees and are excluded from public card generation.
The general enumerate_graphs helper still supports trees, including the
intermediate graphs needed for exhaustive vertex-extension enumeration.

Enumeration is exhaustive, not random.  A non-cut vertex can be deleted from
any connected graph with at least two vertices.  Therefore extending all
connected graphs on k-1 vertices by a new vertex with a nonempty neighbourhood
covers every connected graph on k vertices.  Exact individualization/refinement
canonical forms remove isomorphic copies.  Equitable colours alone are never
used to decide isomorphism.

The pure-Python backend is intended for small educational examples.  Work
limits raise GenerationLimitError; no incomplete deck is returned or saved.
"""

from __future__ import annotations

import argparse
from collections import defaultdict, deque
from copy import deepcopy
from dataclasses import dataclass
from datetime import datetime, timezone
from hashlib import sha256
from itertools import combinations
import json
import math
from pathlib import Path
import random
import sys
import tempfile
import time
from typing import Callable, Iterable

__version__ = "1.1.0"

RULES = {
    "graph_type": "connected_simple_undirected",
    "requires_cycle": True,
    "trail_type": "open_edge_simple",
    "distinct_endpoints": True,
    "reverse_equivalent": True,
    "cycle_type": "simple_undirected",
    "group_by": ["vertex_count", "edge_count", "trail_counts", "simple_cycle_count"],
}
METHOD = "connected_vertex_extension_exact_individualization_refinement"


class GenerationLimitError(RuntimeError):
    """The exhaustive run was stopped; its partial results must not be used."""


@dataclass
class WorkBudget:
    max_candidates: int = 2_000_000
    max_trail_states: int = 2_000_000
    max_canonical_nodes: int = 20_000_000
    max_seconds: float | None = None
    candidates: int = 0
    trail_states: int = 0
    canonical_nodes: int = 0

    def __post_init__(self):
        self.started = time.monotonic()
        for field in ("max_candidates", "max_trail_states", "max_canonical_nodes"):
            if getattr(self, field) < 1:
                raise ValueError(f"{field} must be a positive integer")

    def tick(self, name: str, increment: int = 1):
        value = getattr(self, name) + increment
        setattr(self, name, value)
        limit = getattr(self, "max_" + name)
        if value > limit:
            raise GenerationLimitError(
                f"Work limit {name}={limit:,} reached. No complete result was produced. "
                "Choose a smaller graph or explicitly increase the work limit."
            )
        if self.max_seconds is not None and time.monotonic() - self.started > self.max_seconds:
            raise GenerationLimitError("Time limit reached. No complete result was produced.")


def _integer(value, name, minimum=0):
    if isinstance(value, bool) or not isinstance(value, int) or value < minimum:
        raise ValueError(f"{name} must be an integer >= {minimum}")
    return value


def _parameters(n: int, m: int, max_vertices: int = 12):
    _integer(n, "vertex_count", 1)
    _integer(m, "edge_count", 0)
    if n > max_vertices:
        raise ValueError(
            f"This small-graph backend is limited to {max_vertices} vertices by default. "
            "Larger exhaustive searches require an explicitly raised max_vertices and work budget."
        )
    if not n - 1 <= m <= n * (n - 1) // 2:
        raise ValueError(f"A connected simple graph on {n} vertices needs {n-1} <= edges <= {n*(n-1)//2}.")


def _cyclic_parameters(n: int, m: int, max_vertices: int = 12):
    """Public Game of Graphs cards must contain at least one simple cycle."""
    _integer(n, "vertex_count", 1)
    _integer(m, "edge_count", 0)
    if n < 3 or m < n:
        raise ValueError(
            "Game of Graphs requires at least one cycle: use vertices >= 3 "
            "and edges >= vertices. Trees belong to Game of Trees."
        )
    _parameters(n, m, max_vertices)


def _require_cyclic_cards(deck: dict):
    """Keep the cycle requirement even when optional full IO validation is off."""
    if not isinstance(deck, dict) or not isinstance(deck.get("rules"), dict) or deck["rules"].get("requires_cycle") is not True:
        raise ValueError("Game of Graphs decks must declare rules.requires_cycle=true")
    if not isinstance(deck.get("cards"), list):
        raise ValueError("cards must be a list")
    for card in deck["cards"]:
        if not isinstance(card, dict):
            raise ValueError("Every card must be an object")
        n = _integer(card.get("vertex_count"), "vertex_count", 1)
        m = _integer(card.get("edge_count"), "edge_count", 0)
        _cyclic_parameters(n, m, max_vertices=max(12, n))
        _integer(card.get("simple_cycle_count"), "simple_cycle_count", 1)


def normalized_edges(n: int, edges: Iterable[Iterable[int]]) -> tuple[tuple[int, int], ...]:
    result = []
    for edge in edges:
        edge = tuple(edge)
        if len(edge) != 2:
            raise ValueError("Every edge must have exactly two endpoints")
        a, b = edge
        _integer(a, "endpoint", 0); _integer(b, "endpoint", 0)
        if a >= n or b >= n or a == b:
            raise ValueError("Edge endpoints must be distinct integers from 0 to n-1")
        result.append((min(a, b), max(a, b)))
    if len(set(result)) != len(result):
        raise ValueError("Parallel or duplicate edges are not permitted")
    return tuple(sorted(result))


def adjacency_masks(n: int, edges) -> tuple[int, ...]:
    masks = [0] * n
    for a, b in edges:
        masks[a] |= 1 << b; masks[b] |= 1 << a
    return tuple(masks)


def is_connected(n: int, edges) -> bool:
    masks = adjacency_masks(n, edges)
    seen = 1
    pending = [0]
    while pending:
        u = pending.pop()
        fresh = masks[u] & ~seen
        while fresh:
            bit = fresh & -fresh; fresh ^= bit
            seen |= bit; pending.append(bit.bit_length() - 1)
    return seen == (1 << n) - 1


def canonical_graph(n: int, edges, *, budget: WorkBudget | None = None):
    """Return an exact canonical adjacency integer and relabelled edge tuple.

    Ordered equitable partitions are refined until discrete, branching on each
    member of the first nonsingleton cell.  Only exact twins are skipped: their
    transposition is a known automorphism preserving the current partition.
    """
    adj = adjacency_masks(n, edges)
    degrees = defaultdict(list)
    for v in range(n): degrees[adj[v].bit_count()].append(v)
    initial = tuple(tuple(degrees[d]) for d in sorted(degrees))
    best_code = None
    best_order = None

    def refine(partition):
        while True:
            masks = [sum(1 << v for v in cell) for cell in partition]
            refined = []
            for cell in partition:
                groups = defaultdict(list)
                for v in cell:
                    signature = tuple((adj[v] & mask).bit_count() for mask in masks)
                    groups[signature].append(v)
                refined.extend(tuple(groups[key]) for key in sorted(groups))
            new = tuple(refined)
            if len(new) == len(partition): return new
            partition = new

    def search(partition):
        nonlocal best_code, best_order
        if budget is not None: budget.tick("canonical_nodes")
        partition = refine(partition)
        if len(partition) == n:
            order = tuple(cell[0] for cell in partition)
            code = 0
            for i in range(n):
                for j in range(i + 1, n):
                    code = (code << 1) | ((adj[order[i]] >> order[j]) & 1)
            if best_code is None or code < best_code:
                best_code = code; best_order = order
            return
        index = next(i for i, cell in enumerate(partition) if len(cell) > 1)
        cell = partition[index]
        representatives = []
        for v in cell:
            if any((adj[v] & ~(1 << u)) == (adj[u] & ~(1 << v)) for u in representatives):
                continue
            representatives.append(v)
            rest = tuple(u for u in cell if u != v)
            search(partition[:index] + ((v,), rest) + partition[index + 1:])

    search(initial)
    relabelled = tuple(
        (i, j) for i in range(n) for j in range(i + 1, n)
        if (adj[best_order[i]] >> best_order[j]) & 1
    )
    return best_code, relabelled


def graph_id(n: int, edges) -> str:
    code, _ = canonical_graph(n, edges)
    return "g_" + sha256(f"{n}:{code}".encode()).hexdigest()[:16]


def enumerate_graphs(n: int, m: int, *, budget: WorkBudget | None = None,
                     max_vertices: int = 12, progress: Callable | None = None):
    """Enumerate all isomorphism classes of connected simple graphs with n,m.

    Edges are returned on vertices 0,...,n-1, in deterministic canonical order.
    The result is a complete list, or an exception is raised.
    """
    _parameters(n, m, max_vertices)
    budget = budget or WorkBudget()
    previous = {0: ()}
    for size in range(2, n + 1):
        current = {}
        remaining = n - size
        edge_max = m - remaining
        edge_min = max(size - 1, m - (n * (n - 1) - size * (size - 1)) // 2)
        for prior in previous.values():
            min_degree = max(1, edge_min - len(prior))
            max_degree = min(size - 1, edge_max - len(prior))
            for degree in range(min_degree, max_degree + 1):
                for neighbours in combinations(range(size - 1), degree):
                    budget.tick("candidates")
                    edges = prior + tuple((v, size - 1) for v in neighbours)
                    code, canonical = canonical_graph(size, edges, budget=budget)
                    current.setdefault(code, canonical)
        previous = current
        if progress:
            progress({"stage": "enumeration", "vertices": size, "target_vertices": n,
                      "partial_classes": len(previous), "candidates": budget.candidates})
    return [edges for _, edges in sorted(previous.items()) if len(edges) == m]


def trail_counts(n: int, edges, *, budget: WorkBudget | None = None) -> list[int]:
    """Count open edge-simple trails, identifying each trail with its reversal.

    A dynamic program records (endpoint, used-edge mask) with multiplicity.
    Several different traversal orders reaching the same state remain counted.
    Start=end states contribute zero, but are still extended, because a valid
    open trail may revisit its start before proceeding to a different endpoint.
    """
    budget = budget or WorkBudget()
    edges = tuple(edges)
    m = len(edges)
    adjacent = [[] for _ in range(n)]
    for i, (u, v) in enumerate(edges):
        adjacent[u].append((v, 1 << i)); adjacent[v].append((u, 1 << i))
    directed = [0] * m
    for start in range(n):
        budget.tick("trail_states")
        layer = {(start, 0): 1}
        for length in range(m + 1):
            following = defaultdict(int)
            for (endpoint, used), multiplicity in layer.items():
                if length and endpoint != start: directed[length - 1] += multiplicity
                for v, bit in adjacent[endpoint]:
                    if not used & bit:
                        state = (v, used | bit)
                        if state not in following:
                            # Charge BEFORE allocation: a large next layer must
                            # not consume unbounded memory before its check.
                            budget.tick("trail_states")
                        following[state] += multiplicity
            layer = following
            if not layer: break
    if any(value % 2 for value in directed):
        raise AssertionError("An open undirected trail must have a distinct reverse")
    return [value // 2 for value in directed]


def simple_cycles(n: int, edges) -> list[tuple[int, ...]]:
    """All simple undirected cycles, one representative per rotation/reversal."""
    adj = [[] for _ in range(n)]
    for u, v in edges: adj[u].append(v); adj[v].append(u)
    result = []
    def walk(start, path, used):
        for v in adj[path[-1]]:
            if v == start:
                if len(path) >= 3 and path[1] < path[-1]: result.append(tuple(path))
            elif v > start and not used & (1 << v):
                walk(start, path + [v], used | (1 << v))
    for start in range(n): walk(start, [start], 1 << start)
    return sorted(result)


def _normalise_positions(points):
    axes = list(zip(*points))
    lows = [min(axis) for axis in axes]; highs = [max(axis) for axis in axes]
    result = []
    for point in points:
        result.append([round(.08 + .84 * (point[d] - lows[d]) / (highs[d] - lows[d]), 6)
                       if highs[d] - lows[d] > 1e-10 else .5 for d in (0, 1)])
    return result


def graph_positions(n: int, edges) -> list[list[float]]:
    """Deterministic coordinates; trees/unicyclic graphs have structural layouts."""
    if n == 1: return [[.5, .5]]
    edges = tuple(tuple(edge) for edge in edges)
    adj = [[] for _ in range(n)]
    for a, b in edges: adj[a].append(b); adj[b].append(a)
    if len(edges) == n - 1:
        # A rooted layered tree. Disjoint child intervals prevent crossings.
        def distances(v):
            ds = {v: 0}; queue = deque([v])
            while queue:
                u = queue.popleft()
                for w in adj[u]:
                    if w not in ds: ds[w] = ds[u] + 1; queue.append(w)
            return ds
        root = min(range(n), key=lambda v: (max(distances(v).values()), -len(adj[v]), v))
        points = [None] * n
        leaf_counter = [0]
        def place(v, parent, depth):
            children = [w for w in adj[v] if w != parent]
            if not children:
                x = leaf_counter[0]; leaf_counter[0] += 1
            else:
                xs = [place(w, v, depth + 1) for w in children]
                x = (min(xs) + max(xs)) / 2
            points[v] = (x, depth)
            return x
        place(root, -1, 0)
        return _normalise_positions(points)
    if len(edges) == n:
        # Peeling leaves leaves the unique cycle. Rooted branches occupy
        # disjoint angular sectors outside that cycle.
        degrees = [len(ns) for ns in adj]
        queue = deque(v for v in range(n) if degrees[v] == 1)
        removed = set()
        while queue:
            v = queue.popleft(); removed.add(v)
            for u in adj[v]:
                degrees[u] -= 1
                if degrees[u] == 1: queue.append(u)
        core = set(range(n)) - removed
        start = min(core); cycle = [start]
        previous, current = start, min(w for w in adj[start] if w in core)
        while current != start:
            cycle.append(current)
            previous, current = current, next(w for w in adj[current] if w in core and w != previous)
        points = [None] * n
        def leaves(v, parent):
            children = [w for w in adj[v] if w != parent and w not in core]
            return sum(leaves(w, v) for w in children) if children else 1
        def place_branch(v, parent, depth, lo, hi):
            theta = (lo + hi) / 2; radius = 1 + .85 * depth
            points[v] = (radius * math.cos(theta), radius * math.sin(theta))
            children = [w for w in adj[v] if w != parent and w not in core]
            total = sum(leaves(w, v) for w in children)
            cursor = lo
            for w in children:
                nxt = cursor + (hi - lo) * leaves(w, v) / total
                place_branch(w, v, depth + 1, cursor, nxt); cursor = nxt
        for i, v in enumerate(cycle):
            theta = -math.pi / 2 + i * 2 * math.pi / len(cycle)
            points[v] = (math.cos(theta), math.sin(theta))
            children = [w for w in adj[v] if w not in core]
            total = sum(leaves(w, v) for w in children)
            span = 1.65 * math.pi / len(cycle)
            cursor = theta - span / 2
            for w in children:
                nxt = cursor + span * leaves(w, v) / total
                place_branch(w, v, 1, cursor, nxt); cursor = nxt
        return _normalise_positions(points)
    # K(2,k) has a particularly clear planar straight-line drawing: the two
    # hubs at the sides, all other vertices on the vertical middle line.
    hubs = [v for v in range(n) if len(adj[v]) == n - 2]
    if n >= 5 and len(hubs) == 2:
        middle = [v for v in range(n) if v not in hubs]
        expected = {tuple(sorted((hub, v))) for hub in hubs for v in middle}
        if set(edges) == expected:
            points = [None] * n
            points[hubs[0]] = [.08, .5]
            points[hubs[1]] = [.92, .5]
            for i, v in enumerate(middle):
                points[v] = [.5, .08 + .84 * i / (len(middle) - 1)]
            return points
    # Small multicyclic graphs: deterministic multistart force layout. This is
    # a drawing aid only; no graph property depends on the chosen coordinates.
    rng = random.Random(int(sha256(str(edges).encode()).hexdigest()[:16], 16))
    best = None; best_score = math.inf
    def cross(a, b, d): return (b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])
    for attempt in range(4):
        order = list(range(n))
        if attempt: rng.shuffle(order)
        pts = [(0., 0.)] * n
        for i, v in enumerate(order): pts[v] = (math.cos(2*math.pi*i/n), math.sin(2*math.pi*i/n))
        k = math.sqrt(4/n)
        for iteration in range(180):
            disp = [[0.,0.] for _ in range(n)]
            for u in range(n):
                for v in range(u+1,n):
                    dx=pts[u][0]-pts[v][0]; dy=pts[u][1]-pts[v][1]
                    d2=max(dx*dx+dy*dy,1e-7); f=k*k/d2
                    disp[u][0]+=dx*f; disp[u][1]+=dy*f
                    disp[v][0]-=dx*f; disp[v][1]-=dy*f
            for u,v in edges:
                dx=pts[u][0]-pts[v][0]; dy=pts[u][1]-pts[v][1]
                f=math.sqrt(dx*dx+dy*dy)/k
                disp[u][0]-=dx*f; disp[u][1]-=dy*f
                disp[v][0]+=dx*f; disp[v][1]+=dy*f
            temperature=.16*(1-iteration/180)+.002
            for v in range(n):
                dx,dy=disp[v]; dist=max(math.hypot(dx,dy),1e-12)
                step=min(dist,temperature)/dist
                pts[v]=(pts[v][0]+dx*step,pts[v][1]+dy*step)
        norm=_normalise_positions(pts)
        crossings=0
        for (u,v),(a,b) in combinations(edges,2):
            if len({u,v,a,b})<4: continue
            if cross(norm[u],norm[v],norm[a])*cross(norm[u],norm[v],norm[b]) < -1e-10 and cross(norm[a],norm[b],norm[u])*cross(norm[a],norm[b],norm[v]) < -1e-10:
                crossings += 1
        separation=min(math.dist(norm[a],norm[b]) for a,b in combinations(range(n),2))
        score=100*crossings+1/max(separation,1e-6)
        if score<best_score: best_score=score; best=norm
    return best


def card_key(card) -> tuple:
    return (card["vertex_count"], card["edge_count"], tuple(card["trail_counts"]), card["simple_cycle_count"])


def _card_id(key):
    encoded=json.dumps(key,separators=(",",":"))
    return "GG-"+sha256(encoded.encode()).hexdigest()[:12].upper()


def generate_deck(n: int, m: int, *, title: str | None = None,
                  include_positions: bool = True, max_vertices: int = 12,
                  max_candidates: int = 2_000_000, max_trail_states: int = 2_000_000,
                  max_canonical_nodes: int = 20_000_000, max_seconds: float | None = None,
                  progress: Callable | None = None) -> dict:
    """Generate every cyclic card for n,m and all its nonisomorphic solutions.

    Requires n >= 3 and n <= m <= n*(n-1)/2.  For connected simple graphs,
    m >= n is equivalent to containing at least one cycle.
    """
    _cyclic_parameters(n, m, max_vertices)
    budget=WorkBudget(max_candidates,max_trail_states,max_canonical_nodes,max_seconds)
    graphs=enumerate_graphs(n,m,budget=budget,max_vertices=max_vertices,progress=progress)
    groups={}
    for index, edges in enumerate(graphs):
        counts=trail_counts(n,edges,budget=budget)
        cycle_count=len(simple_cycles(n,edges))
        key=(n,m,tuple(counts),cycle_count)
        if key not in groups:
            groups[key]={"id":_card_id(key),"vertex_count":n,"edge_count":m,
                         "trail_counts":counts,"simple_cycle_count":cycle_count,
                         "cycle_rank":m-n+1,"complete":True,"solutions":[]}
        solution={"id":graph_id(n,edges),"edges":[list(edge) for edge in edges]}
        if include_positions: solution["positions"]=graph_positions(n,edges)
        groups[key]["solutions"].append(solution)
        if progress and ((index+1)%10==0 or index+1==len(graphs)):
            progress({"stage":"signatures","done":index+1,"total":len(graphs),
                      "signature_groups":len(groups),"trail_states":budget.trail_states})
    cards=[]
    for key in sorted(groups):
        card=groups[key]
        card["solutions"].sort(key=lambda graph:graph["id"])
        card["solution_count"]=len(card["solutions"])
        cards.append(card)
    return {"format":"game-of-graphs","schema_version":1,
            "title":title or f"Gra w grafy: {n} wierzchołków, {m} krawędzi",
            "language":"pl","rules":deepcopy(RULES),
            "generator":{"name":"graph_generator.py","version":__version__,
                         "created_at":datetime.now(timezone.utc).isoformat(timespec="seconds")},
            "enumerations":[{"vertex_count":n,"edge_count":m,"complete":True,
                             "nonisomorphic_graph_count":len(graphs),"signature_group_count":len(cards),
                             "method":METHOD}],
            "selection":{"all_signature_groups_included":True},"cards":cards}


def validate_deck(deck: dict, *, deep: bool = False, check_completeness: bool = False) -> dict:
    """Validate data and optionally signatures/completeness.

    deep=True recomputes every supplied solution's invariants and identifies
    duplicate isomorphism classes.  check_completeness=True additionally
    re-enumerates each n,m pair and verifies ALL solutions for each included
    card.  A selected deck may intentionally omit entire signature groups.
    """
    if not isinstance(deck,dict) or deck.get("format")!="game-of-graphs" or deck.get("schema_version")!=1:
        raise ValueError("Unsupported deck format/schema_version")
    if deck.get("rules")!=RULES: raise ValueError("Deck rules do not match this generator")
    _require_cyclic_cards(deck)
    if not isinstance(deck.get("cards"),list): raise ValueError("cards must be a list")
    card_ids=set(); keys=set(); total=0
    enum_pairs={}
    for info in deck.get("enumerations",[]):
        pair=(info.get("vertex_count"),info.get("edge_count"))
        n = _integer(pair[0], "enumeration vertex_count", 1)
        _cyclic_parameters(n, pair[1], max_vertices=max(12, n))
        if info.get("complete") is not True: raise ValueError("Enumeration is not marked complete")
        enum_pairs[pair]=info
    for card in deck["cards"]:
        n=_integer(card.get("vertex_count"),"vertex_count",1)
        m=_integer(card.get("edge_count"),"edge_count",0)
        _cyclic_parameters(n,m,max_vertices=max(12,n))
        counts=card.get("trail_counts")
        if not isinstance(counts,list) or len(counts)!=m: raise ValueError("trail_counts must have one entry per edge length 1,...,m")
        for value in counts: _integer(value,"trail_count",0)
        if m and counts[0]!=m: raise ValueError("The count of length-1 trails must equal the edge count")
        _integer(card.get("simple_cycle_count"),"simple_cycle_count",1)
        key=card_key(card)
        if key in keys: raise ValueError("Duplicate signature cards must be merged")
        keys.add(key)
        if card.get("id")!=_card_id(key): raise ValueError("Card id is not the stable id of its signature")
        if card["id"] in card_ids: raise ValueError("Duplicate card id")
        card_ids.add(card["id"])
        if card.get("complete") is not True: raise ValueError("Card solution list is not marked complete")
        if (n,m) not in enum_pairs: raise ValueError("Missing complete enumeration provenance for card")
        solutions=card.get("solutions")
        if not isinstance(solutions,list) or not solutions: raise ValueError("Each card needs at least one solution")
        if card.get("solution_count",len(solutions))!=len(solutions): raise ValueError("Incorrect solution_count")
        seen=set()
        for solution in solutions:
            edges=normalized_edges(n,solution.get("edges",[]))
            if len(edges)!=m or not is_connected(n,edges): raise ValueError("Solution has incorrect edge count or is disconnected")
            code, _ = canonical_graph(n,edges)
            if code in seen: raise ValueError("Two supplied solutions are isomorphic")
            seen.add(code)
            if solution.get("id")!=graph_id(n,edges): raise ValueError("Incorrect stable graph id")
            if "positions" in solution:
                positions=solution["positions"]
                if not isinstance(positions,list) or len(positions)!=n: raise ValueError("Incorrect positions length")
                for point in positions:
                    if not isinstance(point,list) or len(point)!=2 or any(isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or not 0<=v<=1 for v in point):
                        raise ValueError("Positions must be finite coordinate pairs in [0,1]")
            if deep:
                if trail_counts(n,edges)!=counts or len(simple_cycles(n,edges))!=card["simple_cycle_count"]:
                    raise ValueError("A supplied solution does not have the requested signature")
            total+=1
    if check_completeness:
        expected={}
        for n,m in sorted({(card["vertex_count"],card["edge_count"]) for card in deck["cards"]}):
            expected.update({card_key(c):c for c in generate_deck(n,m,include_positions=False)["cards"]})
        for card in deck["cards"]:
            correct=expected.get(card_key(card))
            if correct is None or {s["id"] for s in correct["solutions"]}!={s["id"] for s in card["solutions"]}:
                raise ValueError("An included card is missing solutions or has incorrect extra solutions")
    return {"valid":True,"cards":len(deck["cards"]),"solutions":total,
            "signatures_recomputed":deep,"completeness_reenumerated":check_completeness}


def merge_decks(existing: dict, new: dict, *, title: str | None = None) -> dict:
    """Append new signature groups, merge duplicates, retain all graph classes."""
    validate_deck(existing); validate_deck(new)
    result=deepcopy(existing)
    index={card_key(card):card for card in result["cards"]}
    for incoming in new["cards"]:
        key=card_key(incoming)
        if key not in index:
            card=deepcopy(incoming); result["cards"].append(card); index[key]=card
        else:
            card=index[key]
            by_id={s["id"]:s for s in card["solutions"]}
            by_id.update({s["id"]:deepcopy(s) for s in incoming["solutions"]})
            card["solutions"]=sorted(by_id.values(),key=lambda s:s["id"])
            card["solution_count"]=len(card["solutions"])
    enum_index={(e["vertex_count"],e["edge_count"]):e for e in result.get("enumerations",[])}
    for info in new.get("enumerations",[]):
        pair=(info["vertex_count"],info["edge_count"])
        if pair in enum_index:
            for field in ("nonisomorphic_graph_count","signature_group_count"):
                if enum_index[pair].get(field)!=info.get(field): raise ValueError("Conflicting complete enumeration provenance")
        enum_index[pair]=deepcopy(info)
    result["enumerations"]=[enum_index[pair] for pair in sorted(enum_index)]
    result["selection"]={"all_signature_groups_included": all(
        sum(card["vertex_count"]==n and card["edge_count"]==m for card in result["cards"])==info["signature_group_count"]
        for (n,m),info in enum_index.items())}
    if title is not None: result["title"]=title
    result.setdefault("generator",{})["updated_at"]=datetime.now(timezone.utc).isoformat(timespec="seconds")
    validate_deck(result)
    return result


def save_deck(deck: dict, path, *, validate: bool = True):
    """Validate and atomically write UTF-8 JSON, preserving the old file on error."""
    _require_cyclic_cards(deck)
    if validate: validate_deck(deck)
    path=Path(path); path.parent.mkdir(parents=True,exist_ok=True)
    text=json.dumps(deck,ensure_ascii=False,indent=2)+"\n"
    with tempfile.NamedTemporaryFile("w",encoding="utf-8",dir=path.parent,prefix="."+path.name+".",suffix=".tmp",delete=False) as handle:
        handle.write(text); temporary=Path(handle.name)
    try: temporary.replace(path)
    finally: temporary.unlink(missing_ok=True)
    return path


def load_deck(path, *, validate: bool = True):
    deck=json.loads(Path(path).read_text(encoding="utf-8"))
    _require_cyclic_cards(deck)
    if validate: validate_deck(deck)
    return deck


def _main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    sub=parser.add_subparsers(dest="command",required=True)
    generate=sub.add_parser("generate",help="Generate all cards for vertex and edge counts")
    generate.add_argument("--vertices","-n",type=int,required=True)
    generate.add_argument("--edges","-m",type=int,required=True)
    generate.add_argument("--output","-o",required=True)
    generate.add_argument("--append",action="store_true",help="Merge into the existing output JSON")
    generate.add_argument("--max-candidates",type=int,default=2_000_000)
    generate.add_argument("--max-trail-states",type=int,default=2_000_000)
    generate.add_argument("--max-canonical-nodes",type=int,default=20_000_000)
    generate.add_argument("--max-vertices",type=int,default=12)
    generate.add_argument("--max-seconds",type=float)
    generate.add_argument("--no-positions",action="store_true")
    check=sub.add_parser("validate",help="Validate a JSON deck")
    check.add_argument("file"); check.add_argument("--deep",action="store_true")
    check.add_argument("--complete",action="store_true",help="Re-enumerate to verify all solutions for every included card")
    args=parser.parse_args(argv)
    try:
        if args.command=="validate":
            deck=load_deck(args.file)
            print(json.dumps(validate_deck(deck,deep=args.deep,check_completeness=args.complete),ensure_ascii=False,indent=2))
        else:
            def progress(event):
                if event["stage"]=="enumeration":
                    print(f"Enumeration {event['vertices']}/{event['target_vertices']}: {event['partial_classes']} intermediate classes",file=sys.stderr)
                else:
                    print(f"Signatures {event['done']}/{event['total']}: {event['signature_groups']} cards",file=sys.stderr)
            new=generate_deck(args.vertices,args.edges,include_positions=not args.no_positions,
                              max_vertices=args.max_vertices,max_candidates=args.max_candidates,
                              max_trail_states=args.max_trail_states,max_canonical_nodes=args.max_canonical_nodes,
                              max_seconds=args.max_seconds,progress=progress)
            output=Path(args.output)
            deck=merge_decks(load_deck(output),new) if args.append and output.exists() else new
            save_deck(deck,output)
            print(f"Saved {len(deck['cards'])} cards and {sum(len(c['solutions']) for c in deck['cards'])} solutions: {output}")
    except (ValueError,GenerationLimitError,OSError) as exc:
        parser.exit(2,f"Error: {exc}\nNo partial new deck has been saved.\n")


if __name__=="__main__": _main()
