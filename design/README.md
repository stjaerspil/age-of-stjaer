# Designudkast (godkendt 30/11-2026)

Martin har godkendt stilen. Udkastet kan ses på canvas-artifactet:
https://claude.ai/artifact/F31n5Jcb2nNasGQ9FEMBrt

- `tegnekode/` tegner al grafik som SVG med Python (kun standardbiblioteket):
  - `art.py`: farver, isometriske hjælpere (`P`, `box`, `gable`, `cyl`, `cone`), bygninger (`b_*`), natur og figurer (`u_*`).
  - `scenes.py`: ternkort, terræn og de store scener. `python3 scenes.py ud/`
  - `sprites.py`: enkelte figurer, bygninger, ikoner og terrænknapper. `python3 sprites.py ud/`
  - `endelig.py`: den endelige grafik til spillet (fase 5 og frem), skrevet ind i indholdets mapper. Se docs/opskrift-nyt-indhold.md.
- `udkast/`: tavlerne (`*.dc.html`) og de færdige SVG'er i `art/`, som udkastet blev vist med.

Faste regler for stilen: flade farver, mørkebrun kontur (`#2b2420`, 2,5 px), ternkort 64 x 32 set skråt oppefra,
figurer står oprejst og vender mod os, blå er egne og rød er fjenden, knapper som portalens (hvide, runde, mindst 64 punkter).
Tegnekoden bygges ikke ind i spillet. `endelig.py` bruger dens hjælpere til at skrive SVG-filer, som spillet bruger.
