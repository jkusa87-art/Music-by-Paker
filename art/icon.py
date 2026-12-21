"""Ikona i animacja Muzyka by Paker (płyta winylowa i nuta, przezroczyste tło). python3 art/icon.py"""
import cairocffi as cairo, math, os, io
from PIL import Image
OUT = os.path.dirname(os.path.abspath(__file__)); S = 512; O = (0.94, 0.54, 0.14)
def bicep(c, x, y, s):
    c.save(); c.translate(x, y); c.scale(s, s)
    def p():
        c.move_to(28, 30); c.curve_to(10, 34, -14, 34, -24, 26); c.curve_to(-36, 16, -40, -8, -34, -22); c.curve_to(-32, -32, -24, -38, -16, -36)
        c.curve_to(-6, -34, -4, -26, -10, -22); c.curve_to(-16, -18, -18, -10, -16, -2); c.curve_to(-8, -18, 18, -22, 30, -6); c.curve_to(38, 4, 38, 22, 28, 30); c.close_path()
    c.set_line_join(cairo.LINE_JOIN_ROUND)
    for w, a in ((12, .15), (7, .3), (4.5, 1)): c.set_source_rgba(.1, .07, .03, a); c.set_line_width(w); p(); c.stroke()
    c.restore()
def note(c, x, y, s):
    c.save(); c.translate(x, y); c.scale(s, s)
    def shape():
        for ex, ey in ((-52, 78), (58, 56)):
            c.save(); c.translate(ex, ey); c.rotate(-.35); c.scale(1.25, 1); c.new_sub_path(); c.arc(0, 0, 27, 0, 2*math.pi); c.restore()
        c.new_sub_path(); c.move_to(-34, 76); c.line_to(-34, -70); c.line_to(90, -96); c.line_to(90, 54); c.line_to(72, 54); c.line_to(72, -42); c.line_to(-16, -23); c.line_to(-16, 76); c.close_path()
    c.set_line_join(cairo.LINE_JOIN_ROUND)
    shape(); c.set_source_rgba(0, 0, 0, .55); c.set_line_width(20); c.stroke()
    shape(); g = cairo.LinearGradient(0, -100, 0, 110); g.add_color_stop_rgb(0, 1, .74, .36); g.add_color_stop_rgb(1, .90, .42, .06); c.set_source(g); c.fill()
    c.restore()
def frame(t=None):
    ph = 0 if t is None else t; sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); c = cairo.Context(sf); cx, cy, R = 236, 268, 212
    c.arc(cx, cy+8, R, 0, 2*math.pi); c.set_source_rgba(0, 0, 0, .3); c.fill()
    c.arc(cx, cy, R, 0, 2*math.pi); g = cairo.RadialGradient(cx, cy, 40, cx, cy, R); g.add_color_stop_rgb(0, .20, .21, .25); g.add_color_stop_rgb(1, .08, .09, .12); c.set_source(g); c.fill()
    c.arc(cx, cy, R-3, 0, 2*math.pi); c.set_source_rgba(.62, .66, .74, .75); c.set_line_width(5); c.stroke()
    for r in range(92, 204, 14): c.arc(cx, cy, r, 0, 2*math.pi); c.set_source_rgba(1, 1, 1, .09); c.set_line_width(2); c.stroke()
    a = -.9 + 2*math.pi*ph                                       # odblaski obracają się z płytą
    for b in (a, a+math.pi):
        for k in range(7):
            c.move_to(cx, cy); c.arc(cx, cy, R-8, b-.05*(k+1), b+.05*(k+1)); c.close_path(); c.set_source_rgba(1, 1, 1, .035); c.fill()
    c.arc(cx, cy, 74, 0, 2*math.pi); g = cairo.LinearGradient(cx, cy-74, cx, cy+74); g.add_color_stop_rgb(0, 1, .70, .32); g.add_color_stop_rgb(1, *O); c.set_source(g); c.fill()
    c.save(); c.translate(cx, cy); c.rotate(2*math.pi*ph); bicep(c, 0, 0, 1.2); c.restore()
    note(c, 388, 142 + (0 if t is None else 10*math.sin(4*math.pi*ph)), 1.12)
    return sf
def pil(s): b = io.BytesIO(); s.write_to_png(b); b.seek(0); return Image.open(b).convert('RGBA')
icon = pil(frame()); icon.save(OUT+'/icon.png'); N = 24
fr = [pil(frame(i/N)).resize((256, 256), Image.LANCZOS) for i in range(N)]
fr[0].save(OUT+'/icon-anim.webp', save_all=True, append_images=fr[1:], duration=70, loop=0, quality=88, method=4)
icon.save(OUT+'/icon.ico', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
I = os.path.join(OUT, '..', 'desktop', 'installer')
def panel(im): bg = Image.new('RGBA', (328, 628), (15, 20, 32, 255)); bg.alpha_composite(im.resize((280, 280), Image.LANCZOS), (24, 150)); return bg.convert('RGB')
panel(icon).save(I+'/welcome.bmp')
for i in range(4): panel(pil(frame(i*4/N))).save(I+f'/welcome-{i+1}.bmp')
hb = Image.new('RGBA', (150, 57), (255,)*4); hb.alpha_composite(icon.resize((52, 52), Image.LANCZOS), (94, 2)); hb.convert('RGB').save(I+'/header.bmp')
