import json
_t=json.load(open('/tmp/lg5/traced.json')); P=_t['P']; VW,VH=_t['W'],_t['H']
CU="#C47E4A"; CH="#3A3A3A"
def mark(u, w, cu=CU, ch=CH, bg=None, focus=None, label=None):
    def op(part): return '' if focus is None or focus==part else ' opacity="0.16"'
    h=int(w*VH/VW)
    aria=f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    face='' if focus!='face' else f'<ellipse cx="412" cy="452" rx="120" ry="70" fill="none" stroke="{cu}" stroke-width="12" stroke-dasharray="26 22"></ellipse>'
    return (f'<svg {aria} viewBox="0 0 {VW} {VH}" width="{w}" height="{h}">'
      f'<path d="{P["turban"]}" fill="{cu}" fill-rule="evenodd"{op("turban")}></path>'
      f'<path d="{P["shawl"]}" fill="{cu}" fill-rule="evenodd"{op("shawl")}></path>'
      f'<path d="{P["bisht"]}" fill="{ch}" fill-rule="evenodd"{op("bisht")}></path>'
      f'<path d="{P["cane"]}" fill="{ch}" fill-rule="evenodd"{op("cane")}></path>{face}</svg>')
