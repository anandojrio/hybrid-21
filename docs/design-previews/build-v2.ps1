$d = 'C:\Hybrid21\docs\design-previews'
$h = Get-Content "$d\styles-v2.src.html" -Raw -Encoding utf8

$days = @(
  @('M','30','str','db',$true), @('T','1','car','bike',$false), @('W','2','off','rest',$false),
  @('T','3','str','db',$false), @('F','4','car','bike',$false), @('S','5','car','bike',$false), @('S','6','off','rest',$false))
function Week($cls) {
  $cells = foreach ($x in $days) { $t = if ($x[4]) { ' today' } else { '' }; "<div class=`"d$t`"><span>$($x[0])</span><b class=`"num`">$($x[1])</b><span class=`"t $($x[2])`"><svg class=`"i`"><use href=`"#$($x[3])`"/></svg></span></div>" }
  "<div class=`"week $cls`">$($cells -join '')</div>"
}
$nav = '<nav class="nav{0}"><span class="on"><svg class="i"><use href="#today"/></svg></span><span><svg class="i"><use href="#plan"/></svg></span><span><svg class="i"><use href="#hist"/></svg></span><span><svg class="i"><use href="#stats"/></svg></span><span><svg class="i"><use href="#lib"/></svg></span></nav>'
$sess = '<div class="sess{0}"><span class="big num">6</span><div class="meta"><b>exercises</b><span>about 60 min at RIR 3–4</span></div></div>'
$ex = '<div><svg class="i"><use href="#db"/></svg><div>Bench press<small>Start near 60% of old loads</small></div><span class="v num">3 × 6–8</span></div><div><svg class="i"><use href="#db"/></svg><div>Low-incline DB press<small>20–30° bench</small></div><span class="v num">3 × 8–12</span></div>'
$lockRow = '<div><svg class="i"><use href="#lock"/></svg>Gym locker<span class="v"><b class="num">117</b></span></div>'

$phones = @(
  @{ c='A'; name='A · Scoreboard'; note='Swiss blocks, 80s stripe, glass only on the nav. League Gothic titles and numbers, Clash for labels.'; pre='';
     hero="<div class=`"date`">Monday 30 Nov · Rebuild week</div><h3>UPPER BODY PUSH</h3><div class=`"stripe`"></div>";
     body=(Week '') + ($sess -f '') + "<div class=`"list`">$ex$lockRow</div>"; nav=($nav -f '') },
  @{ c='B'; name='B · Frost'; note='Light glass over soft palette shapes. Glass on the week strip and nav (controls), solid white content. Clash only.'; pre='<div class="shape s1"></div><div class="shape s2"></div>';
     hero="<div class=`"date`">Monday 30 Nov · Rebuild week</div><h3>Upper body push</h3>";
     body=(Week 'glass') + ($sess -f '') + "<div class=`"list`">$ex$lockRow</div>"; nav=($nav -f ' glass') },
  @{ c='C'; name='C · Varsity'; note='80s leads: Chunk Five title, hard shadows, sportswear bands. Swiss grid and League Gothic numbers keep it readable.'; pre='<div class="bands"></div>';
     hero="<div class=`"date`">Monday 30 Nov · Rebuild week</div><h3>Upper Body Push</h3>";
     body=(Week '') + "<div class=`"card`">$($sess -f '')<div class=`"list`">$ex</div></div><div class=`"locker`"><svg class=`"i`"><use href=`"#lock`"/></svg>Gym locker<b class=`"num`">117</b></div>"; nav=($nav -f '') },
  @{ c='D'; name='D · Swiss + Memphis accents'; note='Strict grid and big Clash type. Memphis geometry only where it carries meaning: today dot, status shapes, the squiggle.'; pre='';
     hero="<div class=`"date`">Monday 30 Nov · Rebuild week</div><h3>Upper body<br>push</h3><svg class=`"squiggle`" width=`"120`" height=`"20`"><use href=`"#sq`"/></svg>";
     body=(Week '') + ($sess -f '') + "<div class=`"list`">$ex</div><span class=`"pill`"><svg class=`"i`"><use href=`"#lock`"/></svg>Locker 117</span>"; nav=($nav -f '') }
)
$html = foreach ($p in $phones) {
  "<figure><figcaption><b>$($p.name)</b><span>$($p.note)</span></figcaption><div class=`"phone $($p.c)`">$($p.pre)<div class=`"screen`"><header class=`"hero`">$($p.hero)</header><div class=`"pad`">$($p.body)</div></div>$($p.nav)</div></figure>"
}
$h = $h.Replace('<!--PHONES-->', ($html -join "`n"))

# Existing emblem, recoloured through CSS variables (--e1 = former green, --e2 = former blue)
$svg = Get-Content 'C:\Hybrid21\src\assets\logo-submark.svg' -Raw
$inner = [regex]::Match($svg, '(?s)<svg[^>]*>(.*)</svg>').Groups[1].Value -replace '<desc>.*?</desc>', '' -replace '<title>.*?</title>', ''
$inner = $inner.Replace('fill="#4026F5"', 'style="fill:var(--e2)"').Replace('fill="#72F77A"', 'style="fill:var(--e1)"')
$h = $h.Replace('<!--EMBLEM-->', "<symbol id=`"emblem`" viewBox=`"150 245 735 415`">$inner</symbol>")

foreach ($f in 'ClashDisplay-Variable','LeagueGothic-Regular','ChunkFive-Regular') {
  $b = [Convert]::ToBase64String([IO.File]::ReadAllBytes("$d\fonts\$f.woff2"))
  $h = $h.Replace("url(fonts/$f.woff2)", "url(data:font/woff2;base64,$b)")
}
[IO.File]::WriteAllText("$d\styles-v2.html", $h, [Text.UTF8Encoding]::new($false))
"ok $((Get-Item "$d\styles-v2.html").Length)"
