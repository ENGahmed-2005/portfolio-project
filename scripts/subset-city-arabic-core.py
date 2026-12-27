"""Build the scoped common Arabic subset from the repository's OFL Plex font.
Run with Python fontTools + Brotli (e.g. /usr/bin/python3 in the QA environment).
The original fonts remain unchanged for other pages and uncommon characters.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter,Options
ROOT=Path(__file__).resolve().parents[1];FONT=ROOT/'public/fonts'
source=FONT/'plex-arabic-400.woff2';dest=FONT/'amk-city-arabic-core-v198.woff2'
f=TTFont(source);base=f.getBestCmap()
keep=set(range(0x600,0x700))|set(range(0x200c,0x200f))|{0,13,32,160}
# All currently advertised Arabic basic characters and join controls remain;
# layout closure retains contextual forms, mark placement and ligatures.
options=Options();options.flavor='woff2';options.hinting=True;options.layout_features=['*'];options.glyph_names=True
options.name_IDs=['*'];options.name_legacy=True;options.name_languages=['*']
sub=Subsetter(options=options);sub.populate(unicodes=keep);sub.subset(f)
names={1:'AMK City Arabic Core',3:'AMK City Arabic Core Regular V198',4:'AMK City Arabic Core Regular',6:'AMKCityArabicCore-Regular',16:'AMK City Arabic Core',21:'AMK City Arabic Core'}
for record in list(f['name'].names):
 if record.nameID in names:f['name'].setName(names[record.nameID],record.nameID,record.platformID,record.platEncID,record.langID)
f.flavor='woff2';f.save(dest)
result=TTFont(dest);expected={cp:g for cp,g in base.items() if cp in keep};assert result.getBestCmap()==expected
assert all(table in result for table in ['GSUB','GPOS','GDEF','fpgm','prep','cvt '])
orig=TTFont(source)
for glyph in expected.values():assert result['hmtx'].metrics[glyph]==orig['hmtx'].metrics[glyph]
assert dest.stat().st_size<source.stat().st_size*.8
print(f'Arabic core {len(expected)} codepoints, {len(result.getGlyphOrder())} glyphs, {source.stat().st_size} -> {dest.stat().st_size} bytes, original layout/hints/advance preserved.')
